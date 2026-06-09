import { mutation } from "./_generated/server";

const sampleRooms = [
  {
    name: "Standard Room",
    description:
      "A calm, well-appointed room for short stays, business trips, and restful nights close to SwissGha hospitality.",
    pricePerNight: 450,
    totalRooms: 10,
    maxAdults: 2,
    maxChildren: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    amenities: ["Wi-Fi", "Breakfast", "Air Conditioning"],
  },
  {
    name: "Deluxe Room",
    description:
      "A spacious room with extra comfort, warm finishes, and a practical work corner for guests who want more room to settle in.",
    pricePerNight: 650,
    totalRooms: 6,
    maxAdults: 2,
    maxChildren: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    amenities: ["Wi-Fi", "Breakfast", "Air Conditioning", "Workspace"],
  },
  {
    name: "Executive Suite",
    description:
      "A premium suite with a relaxed lounge feel, private balcony energy, and elevated details for retreats or executive stays.",
    pricePerNight: 1200,
    totalRooms: 3,
    maxAdults: 2,
    maxChildren: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80",
    amenities: ["Wi-Fi", "Breakfast", "Balcony", "Workspace", "Mini Lounge"],
  },
  {
    name: "Family Room",
    description:
      "A flexible room for families, with generous sleeping space and the simple comforts needed for an easy shared stay.",
    pricePerNight: 900,
    totalRooms: 4,
    maxAdults: 2,
    maxChildren: 3,
    imageUrl:
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
    amenities: ["Wi-Fi", "Breakfast", "Family Space", "Air Conditioning"],
  },
  {
    name: "Conference Guest Room",
    description:
      "A polished room for retreat and conference guests who want fast access to sessions, meals, and quiet rest between programs.",
    pricePerNight: 700,
    totalRooms: 5,
    maxAdults: 2,
    maxChildren: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1551776235-dde6d482980b?auto=format&fit=crop&w=1200&q=80",
    amenities: ["Wi-Fi", "Breakfast", "Workspace", "Conference Access"],
  },
];

export const seedRooms = mutation({
  args: {},
  handler: async (ctx) => {
    const existingRooms = await ctx.db.query("roomTypes").collect();

    if (existingRooms.length > 0) {
      return {
        inserted: 0,
        message: "Room seed skipped because roomTypes already has data.",
      };
    }

    for (const room of sampleRooms) {
      await ctx.db.insert("roomTypes", {
        ...room,
        isActive: true,
        createdAt: Date.now(),
      });
    }

    return {
      inserted: sampleRooms.length,
      message: "Sample SwissGha room types inserted.",
    };
  },
});
