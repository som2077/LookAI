import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import {
  buildSlotMapFromItemIds,
  isRecentlyWorn,
  pickAutoStyledSlots,
  resolveEntryImages,
  resolveItemSlot,
} from "../outfit-slots";

const makeItem = (
  overrides: Partial<UserClothingItem> & { id: string; category: string },
): UserClothingItem => ({
  createdAt: "2026-12-01T00:00:00.000Z",
  imageUrl: `https://example.com/${overrides.id}.jpg`,
  ...overrides,
});

describe("outfit-slots", () => {
  it("maps wardrobe categories uniformly to the 5 outfit slots", () => {
    expect(resolveItemSlot("Top")).toBe("top");
    expect(resolveItemSlot("Dress")).toBe("top");
    expect(resolveItemSlot("Bottoms")).toBe("bottom");
    expect(resolveItemSlot("Jeans")).toBe("bottom");
    expect(resolveItemSlot("Outerwear")).toBe("outerwear");
    expect(resolveItemSlot("Footwear")).toBe("footwear");
    expect(resolveItemSlot("Sneakers")).toBe("footwear");
    expect(resolveItemSlot("Accessory")).toBe("accessory");
  });

  it("resolves linked wardrobe piece images ahead of fallback entry images without duplicates", () => {
    const items = [
      makeItem({ id: "top-1", category: "Top" }),
      makeItem({ id: "bot-1", category: "Bottoms" }),
    ];

    const uris = resolveEntryImages(
      {
        itemIds: ["top-1", "bot-1"],
        images: ["https://example.com/top-1.jpg", "https://example.com/extra.jpg"],
        imageUri: "https://example.com/top-1.jpg",
      },
      items,
    );

    expect(uris).toEqual([
      "https://example.com/top-1.jpg",
      "https://example.com/bot-1.jpg",
      "https://example.com/extra.jpg",
    ]);
  });

  it("builds slot map from itemIds and auto-styles prioritizing non-recently-worn pieces", () => {
    const items = [
      makeItem({
        id: "top-recent",
        category: "Top",
        lastWornDate: "2026-12-14T10:00:00.000Z",
        wearCount: 8,
      }),
      makeItem({
        id: "top-fresh",
        category: "Top",
        lastWornDate: "2026-12-01T10:00:00.000Z",
        wearCount: 1,
        occasion: ["Casual"],
      }),
      makeItem({ id: "bot-1", category: "Bottoms" }),
      makeItem({ id: "shoe-1", category: "Footwear" }),
    ];

    expect(isRecentlyWorn(items[0], "2026-12-15", 2)).toBe(true);
    expect(isRecentlyWorn(items[1], "2026-12-15", 2)).toBe(false);

    const auto = pickAutoStyledSlots(items, "2026-12-15", "Casual");
    expect(auto.top).toBe("top-fresh");
    expect(auto.bottom).toBe("bot-1");
    expect(auto.footwear).toBe("shoe-1");

    expect(buildSlotMapFromItemIds(["top-fresh", "shoe-1"], items)).toEqual({
      top: "top-fresh",
      footwear: "shoe-1",
    });
  });

  it("keeps laundry and already planned pieces out of weather-based auto styling", () => {
    const items = [
      makeItem({ id: "hot-wool", category: "Top", fabricGuess: "Wool" }),
      makeItem({ id: "hot-linen", category: "Top", fabricGuess: "Linen", season: ["Summer"] }),
      makeItem({ id: "in-wash", category: "Bottoms", annotations: { laundryStatus: "in_laundry" } }),
      makeItem({ id: "busy-shoe", category: "Footwear" }),
      makeItem({ id: "free-shoe", category: "Footwear" }),
    ];
    const result = pickAutoStyledSlots(items, "2026-12-20", "Casual", {
      dateKey: "2026-12-20", highC: 34, lowC: 26, rainChance: 10, condition: "Clear",
    }, new Set(["busy-shoe"]));
    expect(result.top).toBe("hot-linen");
    expect(result.bottom).toBeUndefined();
    expect(result.footwear).toBe("free-shoe");
  });
});
