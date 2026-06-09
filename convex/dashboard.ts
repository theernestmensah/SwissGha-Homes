import { query } from "./_generated/server";
import { requireAdmin } from "./adminAuth";

function addDays(dateString: string, days: number) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function overlaps(existingCheckIn: string, existingCheckOut: string, requestedCheckIn: string, requestedCheckOut: string) {
  return existingCheckIn < requestedCheckOut && existingCheckOut > requestedCheckIn;
}

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [bookings, roomTypes, blockedDates] = await Promise.all([
      ctx.db.query("bookings").collect(),
      ctx.db.query("roomTypes").collect(),
      ctx.db.query("blockedDates").collect(),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = addDays(today, 1);
    const activeRooms = roomTypes.filter((room) => room.isActive);
    const confirmedBookings = bookings.filter((booking) => booking.bookingStatus === "confirmed");
    const pendingBookings = bookings.filter((booking) => booking.bookingStatus === "pending");
    const revenueExpected = bookings
      .filter((booking) => booking.bookingStatus !== "cancelled")
      .reduce((total, booking) => total + booking.totalAmount, 0);
    const depositsPaid = bookings
      .filter((booking) => booking.paymentStatus === "deposit_paid" || booking.paymentStatus === "fully_paid")
      .reduce((total, booking) => total + booking.depositAmount, 0);
    const bookedToday = confirmedBookings
      .filter((booking) => overlaps(booking.checkIn, booking.checkOut, today, tomorrow))
      .reduce((total, booking) => total + booking.numberOfRooms, 0);
    const blockedToday = blockedDates.filter((blockedDate) =>
      overlaps(blockedDate.startDate, blockedDate.endDate, today, tomorrow)
    ).length;
    const totalRoomCount = activeRooms.reduce((total, room) => total + room.totalRooms, 0);
    const recentBookings = await Promise.all(
      bookings
        .slice()
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5)
        .map(async (booking) => {
          const room = await ctx.db.get(booking.roomTypeId);
          return {
            ...booking,
            roomName: room?.name || "",
          };
        })
    );

    return {
      totalBookings: bookings.length,
      confirmedBookings: confirmedBookings.length,
      pendingBookings: pendingBookings.length,
      revenueExpected,
      depositsPaid,
      roomsAvailableToday: Math.max(0, totalRoomCount - bookedToday - blockedToday),
      recentBookings,
    };
  },
});
