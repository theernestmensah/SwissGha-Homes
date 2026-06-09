import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";

export const getPaystackReadiness = action({
  args: {},
  handler: async () => {
    return {
      ready: Boolean(process.env.PAYSTACK_SECRET_KEY),
    };
  },
});

export const verifyPaystackPayment = action({
  args: {
    bookingCode: v.string(),
    reference: v.string(),
    expectedAmount: v.number(),
  },
  handler: async (ctx, args) => {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      throw new Error("PAYSTACK_SECRET_KEY is not configured.");
    }

    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(args.reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Paystack verification request failed.");
    }

    const result = await response.json();
    const payment = result?.data;
    const expectedAmountInPesewas = Math.round(args.expectedAmount * 100);

    if (!result?.status || payment?.status !== "success") {
      throw new Error("Paystack payment was not successful.");
    }

    if (payment?.reference !== args.reference) {
      throw new Error("Paystack reference mismatch.");
    }

    if (Number(payment?.amount) < expectedAmountInPesewas) {
      throw new Error("Paystack amount is lower than the required deposit.");
    }

    if (payment?.currency !== "GHS") {
      throw new Error("Paystack currency mismatch.");
    }

    await ctx.runMutation(internal.bookings.internalUpdateBookingStatus, {
      bookingCode: args.bookingCode,
      bookingStatus: "confirmed",
    });
    await ctx.runMutation(internal.bookings.internalUpdatePaymentStatus, {
      bookingCode: args.bookingCode,
      paymentStatus: "deposit_paid",
    });

    return {
      ok: true,
      status: payment.status,
      reference: payment.reference,
      amount: payment.amount,
      currency: payment.currency,
    };
  },
});
