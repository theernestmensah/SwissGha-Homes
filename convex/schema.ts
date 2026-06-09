import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  roomTypes: defineTable({
    name: v.string(),
    description: v.string(),
    pricePerNight: v.number(),
    maxAdults: v.number(),
    maxChildren: v.number(),
    totalRooms: v.number(),
    imageUrl: v.string(),
    amenities: v.array(v.string()),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_is_active", ["isActive"]),

  bookings: defineTable({
    bookingCode: v.string(),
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
    totalAmount: v.number(),
    depositAmount: v.number(),
    balanceAmount: v.number(),
    bookingStatus: v.string(),
    paymentStatus: v.string(),
    bookingEmailStatus: v.optional(v.string()),
    depositEmailStatus: v.optional(v.string()),
    reminderEmailStatus: v.optional(v.string()),
    reminderScheduledFor: v.optional(v.number()),
    reminderSentAt: v.optional(v.number()),
    specialRequest: v.string(),
    createdAt: v.number(),
  })
    .index("by_booking_code", ["bookingCode"])
    .index("by_room_type", ["roomTypeId"])
    .index("by_status", ["bookingStatus"]),

  blockedDates: defineTable({
    roomTypeId: v.id("roomTypes"),
    startDate: v.string(),
    endDate: v.string(),
    reason: v.string(),
    createdAt: v.number(),
  }).index("by_room_type", ["roomTypeId"]),

  emailLogs: defineTable({
    bookingId: v.optional(v.id("bookings")),
    bookingCode: v.string(),
    guestEmail: v.string(),
    emailType: v.string(),
    subject: v.string(),
    provider: v.string(),
    status: v.string(),
    errorMessage: v.optional(v.string()),
    scheduledFor: v.optional(v.number()),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_booking_code", ["bookingCode"])
    .index("by_status", ["status"]),
});
