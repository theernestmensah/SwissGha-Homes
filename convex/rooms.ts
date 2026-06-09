import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./adminAuth";

export const getActiveRooms = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("roomTypes")
      .withIndex("by_is_active", (q) => q.eq("isActive", true))
      .collect();
  },
});

export const getRoomById = query({
  args: {
    roomTypeId: v.id("roomTypes"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.roomTypeId);
  },
});

export const createRoomType = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    pricePerNight: v.number(),
    maxAdults: v.number(),
    maxChildren: v.number(),
    totalRooms: v.number(),
    imageUrl: v.string(),
    amenities: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("roomTypes", {
      ...args,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const updateRoomType = mutation({
  args: {
    roomTypeId: v.id("roomTypes"),
    name: v.string(),
    description: v.string(),
    pricePerNight: v.number(),
    maxAdults: v.number(),
    maxChildren: v.number(),
    totalRooms: v.number(),
    imageUrl: v.string(),
    amenities: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { roomTypeId, ...patch } = args;
    await ctx.db.patch(roomTypeId, patch);
    return await ctx.db.get(roomTypeId);
  },
});

export const disableRoomType = mutation({
  args: {
    roomTypeId: v.id("roomTypes"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.roomTypeId, {
      isActive: false,
    });
    return { ok: true };
  },
});
