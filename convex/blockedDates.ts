import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./adminAuth";

export const createBlockedDate = mutation({
  args: {
    roomTypeId: v.id("roomTypes"),
    startDate: v.string(),
    endDate: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (args.startDate >= args.endDate) {
      throw new Error("End date must be after start date.");
    }

    return await ctx.db.insert("blockedDates", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const getBlockedDates = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const blockedDates = await ctx.db.query("blockedDates").collect();

    return await Promise.all(
      blockedDates.map(async (blockedDate) => {
        const room = await ctx.db.get(blockedDate.roomTypeId);
        return {
          ...blockedDate,
          roomName: room?.name || "",
        };
      })
    );
  },
});

export const removeBlockedDate = mutation({
  args: {
    blockedDateId: v.id("blockedDates"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.blockedDateId);
    return { ok: true };
  },
});
