import { v } from "convex/values";
import { internalMutation, internalQuery, query, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin } from "./adminAuth";

const hotelEmail = "reservations@swissghahomes.com";
const hotelPhone = "+233 (0) 302 984 829 / +233 (0) 303 400 645";
const hotelWhatsApp = "+233 (0) 509 394 218";

function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0,
  }).format(amount);
}

function escapeHtml(value: string) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function baseEmailHtml(title: string, intro: string, rows: Array<[string, string]>) {
  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 0;color:#6f7873;font-weight:600;">${escapeHtml(label)}</td>
          <td style="padding:8px 0;color:#0f3b2e;font-weight:700;text-align:right;">${escapeHtml(value)}</td>
        </tr>
      `
    )
    .join("");

  return `
    <div style="margin:0;padding:0;background:#f7f8f4;font-family:Arial,sans-serif;color:#1f2522;">
      <div style="max-width:640px;margin:0 auto;padding:28px 16px;">
        <div style="background:#ffffff;border:1px solid #e4e7e2;border-radius:8px;overflow:hidden;">
          <div style="background:#0f3b2e;color:#ffffff;padding:24px;">
            <p style="margin:0 0 8px;color:#c9a24c;font-weight:700;text-transform:uppercase;font-size:12px;">SwissGha Homes</p>
            <h1 style="margin:0;font-size:28px;line-height:1.1;">${escapeHtml(title)}</h1>
            <p style="margin:10px 0 0;color:rgba(255,255,255,0.86);">Your best experience guaranteed.</p>
          </div>
          <div style="padding:24px;">
            <p style="font-size:16px;line-height:1.55;margin:0 0 18px;">${escapeHtml(intro)}</p>
            <table style="width:100%;border-collapse:collapse;border-top:1px solid #e4e7e2;border-bottom:1px solid #e4e7e2;">
              ${rowsHtml}
            </table>
            <p style="font-size:14px;line-height:1.55;color:#6f7873;margin:18px 0 0;">
              Questions? Email ${hotelEmail}, call ${hotelPhone}, or WhatsApp ${hotelWhatsApp}.
            </p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bookingRows(data: EmailBookingData): Array<[string, string]> {
  return [
    ["Booking code", data.booking.bookingCode],
    ["Guest", data.booking.guestName],
    ["Room", data.roomName],
    ["Check-in", data.booking.checkIn],
    ["Check-out", data.booking.checkOut],
    ["Rooms", String(data.booking.numberOfRooms)],
    ["Total", formatMoney(data.booking.totalAmount)],
    ["Deposit", formatMoney(data.booking.depositAmount)],
    ["Balance", formatMoney(data.booking.balanceAmount)],
  ];
}

type EmailBookingData = {
  booking: {
    _id: unknown;
    bookingCode: string;
    guestName: string;
    guestEmail: string;
    roomTypeId: unknown;
    checkIn: string;
    checkOut: string;
    numberOfRooms: number;
    totalAmount: number;
    depositAmount: number;
    balanceAmount: number;
    bookingStatus: string;
    paymentStatus: string;
  };
  roomName: string;
};

async function sendEmail(args: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  // MVP default: Resend. You can switch this block to SendGrid/Mailgun if preferred.
  // Required Convex env vars:
  // EMAIL_PROVIDER=resend
  // EMAIL_API_KEY=your_provider_key
  // EMAIL_FROM="SwissGha Homes <reservations@swissghahomes.com>"
  const provider = process.env.EMAIL_PROVIDER || "resend";
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM || `SwissGha Homes <${hotelEmail}>`;

  if (!apiKey) {
    return {
      ok: false,
      provider,
      status: "skipped",
      errorMessage: "EMAIL_API_KEY is not configured.",
    };
  }

  if (provider !== "resend") {
    return {
      ok: false,
      provider,
      status: "skipped",
      errorMessage: `Provider '${provider}' is not implemented yet.`,
    };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: args.to,
      subject: args.subject,
      html: args.html,
      text: args.text,
    }),
  });

  if (!response.ok) {
    return {
      ok: false,
      provider,
      status: "failed",
      errorMessage: await response.text(),
    };
  }

  return {
    ok: true,
    provider,
    status: "sent",
    errorMessage: "",
  };
}

export const getEmailBookingData = internalQuery({
  args: {
    bookingId: v.id("bookings"),
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId);
    if (!booking) {
      return null;
    }

    const room = await ctx.db.get(booking.roomTypeId);
    return {
      booking,
      roomName: room?.name || "Room",
    };
  },
});

export const recordEmailLog = internalMutation({
  args: {
    bookingId: v.id("bookings"),
    bookingCode: v.string(),
    guestEmail: v.string(),
    emailType: v.string(),
    subject: v.string(),
    provider: v.string(),
    status: v.string(),
    statusField: v.string(),
    errorMessage: v.optional(v.string()),
    scheduledFor: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("emailLogs", {
      bookingId: args.bookingId,
      bookingCode: args.bookingCode,
      guestEmail: args.guestEmail,
      emailType: args.emailType,
      subject: args.subject,
      provider: args.provider,
      status: args.status,
      ...(args.errorMessage ? { errorMessage: args.errorMessage } : {}),
      ...(args.scheduledFor ? { scheduledFor: args.scheduledFor } : {}),
      ...(args.status === "sent" ? { sentAt: now } : {}),
      createdAt: now,
    });

    const patch: {
      bookingEmailStatus?: string;
      depositEmailStatus?: string;
      reminderEmailStatus?: string;
      reminderSentAt?: number;
    } = {};

    if (args.statusField === "bookingEmailStatus") {
      patch.bookingEmailStatus = args.status;
    }

    if (args.statusField === "depositEmailStatus") {
      patch.depositEmailStatus = args.status;
    }

    if (args.statusField === "reminderEmailStatus") {
      patch.reminderEmailStatus = args.status;
    }

    if (args.emailType === "check_in_reminder" && args.status === "sent") {
      patch.reminderSentAt = now;
    }

    await ctx.db.patch(args.bookingId, patch);
  },
});

export const getEmailLogsByBookingCode = query({
  args: {
    bookingCode: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db
      .query("emailLogs")
      .withIndex("by_booking_code", (q) => q.eq("bookingCode", args.bookingCode))
      .collect();
  },
});

export const sendBookingCreatedEmail = internalAction({
  args: {
    bookingId: v.id("bookings"),
  },
  handler: async (ctx, args) => {
    const data = (await ctx.runQuery(internal.emails.getEmailBookingData, args)) as EmailBookingData | null;

    if (!data) return;

    const subject = `SwissGha Homes booking received - ${data.booking.bookingCode}`;
    const result = await sendEmail({
      to: data.booking.guestEmail,
      subject,
      html: baseEmailHtml(
        "Booking received",
        "Thank you for booking with SwissGha Homes. Your reservation has been received. Please complete your deposit to confirm your stay.",
        bookingRows(data)
      ),
      text: `Booking received. Code: ${data.booking.bookingCode}. Check-in: ${data.booking.checkIn}. Check-out: ${data.booking.checkOut}.`,
    });

    await ctx.runMutation(internal.emails.recordEmailLog, {
      bookingId: args.bookingId,
      bookingCode: data.booking.bookingCode,
      guestEmail: data.booking.guestEmail,
      emailType: "booking_received",
      subject,
      provider: result.provider,
      status: result.status,
      statusField: "bookingEmailStatus",
      ...(result.errorMessage ? { errorMessage: result.errorMessage } : {}),
    });
  },
});

export const sendDepositConfirmedEmail = internalAction({
  args: {
    bookingId: v.id("bookings"),
  },
  handler: async (ctx, args) => {
    const data = (await ctx.runQuery(internal.emails.getEmailBookingData, args)) as EmailBookingData | null;

    if (!data) return;

    const subject = `SwissGha Homes booking confirmed - ${data.booking.bookingCode}`;
    const result = await sendEmail({
      to: data.booking.guestEmail,
      subject,
      html: baseEmailHtml(
        "Booking confirmed",
        "Your deposit has been recorded and your SwissGha Homes booking is confirmed. We look forward to welcoming you.",
        bookingRows(data)
      ),
      text: `Booking confirmed. Code: ${data.booking.bookingCode}. Check-in: ${data.booking.checkIn}. Check-out: ${data.booking.checkOut}.`,
    });

    await ctx.runMutation(internal.emails.recordEmailLog, {
      bookingId: args.bookingId,
      bookingCode: data.booking.bookingCode,
      guestEmail: data.booking.guestEmail,
      emailType: "deposit_confirmed",
      subject,
      provider: result.provider,
      status: result.status,
      statusField: "depositEmailStatus",
      ...(result.errorMessage ? { errorMessage: result.errorMessage } : {}),
    });
  },
});

export const sendBookingReminderEmail = internalAction({
  args: {
    bookingId: v.id("bookings"),
  },
  handler: async (ctx, args) => {
    const data = (await ctx.runQuery(internal.emails.getEmailBookingData, args)) as EmailBookingData | null;

    if (!data) return;

    if (data.booking.bookingStatus !== "confirmed") {
      await ctx.runMutation(internal.emails.recordEmailLog, {
        bookingId: args.bookingId,
        bookingCode: data.booking.bookingCode,
        guestEmail: data.booking.guestEmail,
        emailType: "check_in_reminder",
        subject: `Your SwissGha Homes stay starts today - ${data.booking.bookingCode}`,
        provider: process.env.EMAIL_PROVIDER || "resend",
        status: "skipped",
        statusField: "reminderEmailStatus",
        errorMessage: "Reminder skipped because booking is not confirmed.",
      });
      return;
    }

    const subject = `Your SwissGha Homes stay starts today - ${data.booking.bookingCode}`;
    const result = await sendEmail({
      to: data.booking.guestEmail,
      subject,
      html: baseEmailHtml(
        "Your stay starts today",
        "This is a friendly reminder that your SwissGha Homes booking starts today. Please contact us if you need arrival support.",
        bookingRows(data)
      ),
      text: `Reminder: your SwissGha Homes stay starts today. Code: ${data.booking.bookingCode}.`,
    });

    await ctx.runMutation(internal.emails.recordEmailLog, {
      bookingId: args.bookingId,
      bookingCode: data.booking.bookingCode,
      guestEmail: data.booking.guestEmail,
      emailType: "check_in_reminder",
      subject,
      provider: result.provider,
      status: result.status,
      statusField: "reminderEmailStatus",
      ...(result.errorMessage ? { errorMessage: result.errorMessage } : {}),
    });
  },
});
