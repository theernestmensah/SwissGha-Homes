import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { MutationCtx, QueryCtx, internalMutation, mutation, query } from "./_generated/server";
import { requireAdmin } from "./adminAuth";

const bookingStatusValidator = v.union(
  v.literal("pending"),
  v.literal("confirmed"),
  v.literal("cancelled"),
  v.literal("completed")
);

const paymentStatusValidator = v.union(
  v.literal("unpaid"),
  v.literal("deposit_paid"),
  v.literal("fully_paid")
);

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function calculateNights(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return 0;
  }

  return Math.max(0, Math.round((end - start) / 86400000));
}

function validateStay(checkIn: string, checkOut: string, adults: number, numberOfRooms: number) {
  const numberOfNights = calculateNights(checkIn, checkOut);

  if (checkIn < todayString()) {
    throw new Error("Check-in date cannot be in the past.");
  }

  if (numberOfNights < 1) {
    throw new Error("Check-out must be after check-in.");
  }

  if (adults < 1) {
    throw new Error("At least one adult is required.");
  }

  if (numberOfRooms < 1) {
    throw new Error("At least one room is required.");
  }

  return numberOfNights;
}

function checkInReminderTimestamp(checkIn: string) {
  // Ghana uses UTC, so 08:00Z is 8:00 AM local time.
  const checkInMorning = Date.parse(`${checkIn}T08:00:00Z`);
  const minimumDelay = Date.now() + 5 * 60 * 1000;

  if (Number.isNaN(checkInMorning)) {
    return minimumDelay;
  }

  return Math.max(checkInMorning, minimumDelay);
}

function overlaps(existingCheckIn: string, existingCheckOut: string, requestedCheckIn: string, requestedCheckOut: string) {
  return existingCheckIn < requestedCheckOut && existingCheckOut > requestedCheckIn;
}

async function countConfirmedBookedRooms(
  ctx: QueryCtx | MutationCtx,
  roomTypeId: Id<"roomTypes">,
  checkIn: string,
  checkOut: string
) {
  const bookings = await ctx.db
    .query("bookings")
    .withIndex("by_room_type", (q) => q.eq("roomTypeId", roomTypeId))
    .collect();

  return bookings
    .filter(
      (booking) =>
        booking.bookingStatus === "confirmed" &&
        overlaps(booking.checkIn, booking.checkOut, checkIn, checkOut)
    )
    .reduce((total, booking) => total + booking.numberOfRooms, 0);
}

async function countBlockedRooms(
  ctx: QueryCtx | MutationCtx,
  roomTypeId: Id<"roomTypes">,
  checkIn: string,
  checkOut: string
) {
  const blockedDates = await ctx.db
    .query("blockedDates")
    .withIndex("by_room_type", (q) => q.eq("roomTypeId", roomTypeId))
    .collect();

  return blockedDates.filter((blockedDate) =>
    overlaps(blockedDate.startDate, blockedDate.endDate, checkIn, checkOut)
  ).length;
}

async function generateBookingCode(ctx: MutationCtx) {
  const year = new Date().getFullYear();
  const bookings = await ctx.db.query("bookings").collect();
  const existingCodes = new Set(bookings.map((booking) => booking.bookingCode));
  let sequence = bookings.filter((booking) => booking.bookingCode.startsWith(`SGH-${year}`)).length + 1;
  let bookingCode = `SGH-${year}-${String(sequence).padStart(4, "0")}`;

  while (existingCodes.has(bookingCode)) {
    sequence += 1;
    bookingCode = `SGH-${year}-${String(sequence).padStart(4, "0")}`;
  }

  return bookingCode;
}

export const createBooking = mutation({
  args: {
    guestName: v.string(),
    guestPhone: v.string(),
    guestEmail: v.string(),
    country: v.string(),
    roomTypeId: v.id("roomTypes"),
    checkIn: v.string(),
    checkOut: v.string(),
    adults: v.number(),
    children: v.number(),
    numberOfRooms: v.number(),
    specialRequest: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomTypeId);
    if (!room || !room.isActive) {
      throw new Error("Room type is not available.");
    }

    const numberOfNights = validateStay(args.checkIn, args.checkOut, args.adults, args.numberOfRooms);

    if (room.maxAdults < args.adults || room.maxChildren < args.children) {
      throw new Error("Selected room does not match the guest capacity.");
    }

    const bookedRooms = await countConfirmedBookedRooms(ctx, args.roomTypeId, args.checkIn, args.checkOut);
    const blockedRooms = await countBlockedRooms(ctx, args.roomTypeId, args.checkIn, args.checkOut);
    const availableCount = room.totalRooms - bookedRooms - blockedRooms;

    if (availableCount < args.numberOfRooms) {
      throw new Error("Selected room type is no longer available for those dates.");
    }

    const totalAmount = room.pricePerNight * numberOfNights * args.numberOfRooms;
    const depositAmount = Math.round(totalAmount * 0.3);
    const balanceAmount = totalAmount - depositAmount;
    const bookingCode = await generateBookingCode(ctx);
    const bookingId = await ctx.db.insert("bookings", {
      bookingCode,
      guestName: args.guestName,
      guestPhone: args.guestPhone,
      guestEmail: args.guestEmail,
      country: args.country,
      roomTypeId: args.roomTypeId,
      checkIn: args.checkIn,
      checkOut: args.checkOut,
      adults: args.adults,
      children: args.children,
      numberOfRooms: args.numberOfRooms,
      totalAmount,
      depositAmount,
      balanceAmount,
      bookingStatus: "pending",
      paymentStatus: "unpaid",
      bookingEmailStatus: "scheduled",
      depositEmailStatus: "not_sent",
      reminderEmailStatus: "scheduled",
      reminderScheduledFor: checkInReminderTimestamp(args.checkIn),
      specialRequest: args.specialRequest || "",
      createdAt: Date.now(),
    });
    const booking = await ctx.db.get(bookingId);
    if (!booking) {
      throw new Error("Booking could not be created.");
    }

    await ctx.scheduler.runAfter(0, internal.emails.sendBookingCreatedEmail, { bookingId });
    await ctx.scheduler.runAt(booking.reminderScheduledFor || checkInReminderTimestamp(args.checkIn), internal.emails.sendBookingReminderEmail, {
      bookingId,
    });

    return {
      ...booking,
      roomName: room.name,
    };
  },
});

export const getBookingByCode = query({
  args: {
    bookingCode: v.string(),
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db
      .query("bookings")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .unique();

    if (!booking) {
      return null;
    }

    const room = await ctx.db.get(booking.roomTypeId);
    return {
      ...booking,
      roomName: room?.name || "",
    };
  },
});

export const getAllBookings = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const bookings = await ctx.db.query("bookings").collect();

    return await Promise.all(
      bookings.map(async (booking) => {
        const room = await ctx.db.get(booking.roomTypeId);
        return {
          ...booking,
          roomName: room?.name || "",
        };
      })
    );
  },
});

export const updateBookingStatus = mutation({
  args: {
    bookingCode: v.string(),
    bookingStatus: bookingStatusValidator,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const booking = await ctx.db
      .query("bookings")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .unique();

    if (!booking) {
      throw new Error("Booking was not found.");
    }

    await ctx.db.patch(booking._id, {
      bookingStatus: args.bookingStatus,
    });
    return { ok: true };
  },
});

export const updatePaymentStatus = mutation({
  args: {
    bookingCode: v.string(),
    paymentStatus: paymentStatusValidator,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const booking = await ctx.db
      .query("bookings")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .unique();

    if (!booking) {
      throw new Error("Booking was not found.");
    }

    const patch = {
      paymentStatus: args.paymentStatus,
      balanceAmount: args.paymentStatus === "fully_paid" ? 0 : booking.balanceAmount,
      depositEmailStatus:
        args.paymentStatus === "deposit_paid" || args.paymentStatus === "fully_paid"
          ? "scheduled"
          : booking.depositEmailStatus,
    };

    await ctx.db.patch(booking._id, patch);

    if (args.paymentStatus === "deposit_paid" || args.paymentStatus === "fully_paid") {
      await ctx.scheduler.runAfter(0, internal.emails.sendDepositConfirmedEmail, {
        bookingId: booking._id,
      });
    }

    return { ok: true };
  },
});

export const internalUpdateBookingStatus = internalMutation({
  args: {
    bookingCode: v.string(),
    bookingStatus: bookingStatusValidator,
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db
      .query("bookings")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .unique();

    if (!booking) {
      throw new Error("Booking was not found.");
    }

    await ctx.db.patch(booking._id, {
      bookingStatus: args.bookingStatus,
    });
    return { ok: true };
  },
});

export const internalUpdatePaymentStatus = internalMutation({
  args: {
    bookingCode: v.string(),
    paymentStatus: paymentStatusValidator,
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db
      .query("bookings")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .unique();

    if (!booking) {
      throw new Error("Booking was not found.");
    }

    const patch = {
      paymentStatus: args.paymentStatus,
      balanceAmount: args.paymentStatus === "fully_paid" ? 0 : booking.balanceAmount,
      depositEmailStatus:
        args.paymentStatus === "deposit_paid" || args.paymentStatus === "fully_paid"
          ? "scheduled"
          : booking.depositEmailStatus,
    };

    await ctx.db.patch(booking._id, patch);

    if (args.paymentStatus === "deposit_paid" || args.paymentStatus === "fully_paid") {
      await ctx.scheduler.runAfter(0, internal.emails.sendDepositConfirmedEmail, {
        bookingId: booking._id,
      });
    }

    return { ok: true };
  },
});

export const getAvailableRooms = query({
  args: {
    checkIn: v.string(),
    checkOut: v.string(),
    adults: v.number(),
    children: v.number(),
    numberOfRooms: v.number(),
  },
  handler: async (ctx, args) => {
    const numberOfNights = validateStay(args.checkIn, args.checkOut, args.adults, args.numberOfRooms);
    const rooms = await ctx.db
      .query("roomTypes")
      .withIndex("by_is_active", (q) => q.eq("isActive", true))
      .collect();

    const availableRooms = await Promise.all(
      rooms
        .filter((room) => room.maxAdults >= args.adults && room.maxChildren >= args.children)
        .map(async (room) => {
          const bookedRooms = await countConfirmedBookedRooms(ctx, room._id, args.checkIn, args.checkOut);
          const blockedRooms = await countBlockedRooms(ctx, room._id, args.checkIn, args.checkOut);
          const availableCount = Math.max(0, room.totalRooms - bookedRooms - blockedRooms);
          const totalAmount = room.pricePerNight * numberOfNights * args.numberOfRooms;
          const depositAmount = Math.round(totalAmount * 0.3);
          const balanceAmount = totalAmount - depositAmount;

          return {
            ...room,
            availableCount,
            availabilityStatus:
              availableCount <= 0
                ? "Fully booked"
                : availableCount <= 2 || availableCount < args.numberOfRooms
                  ? "Few rooms left"
                  : "Available",
            numberOfNights,
            totalAmount,
            depositAmount,
            balanceAmount,
          };
        })
    );

    return availableRooms.filter((room) => room.availableCount >= args.numberOfRooms);
  },
});
