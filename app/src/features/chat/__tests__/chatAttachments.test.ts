import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import {
  appendAgentContextBlock,
  garmentFromWardrobeItem,
  stripAgentContextBlock,
  toTryOnCategory,
} from "../model/chatAttachments";

describe("chatAttachments helpers", () => {
  it("maps wardrobe categories to virtual-try-on categories", () => {
    expect(toTryOnCategory("Top")).toBe("tops");
    expect(toTryOnCategory("Jacket")).toBe("tops");
    expect(toTryOnCategory("Bottom")).toBe("bottoms");
    expect(toTryOnCategory("Denim Jeans")).toBe("bottoms");
    expect(toTryOnCategory("Shoes")).toBe("footwear");
    expect(toTryOnCategory("Sneakers")).toBe("footwear");
  });

  it("converts a UserClothingItem into an AttachedGarment", () => {
    const item: UserClothingItem = {
      id: "w-1",
      userId: "u-1",
      imageUrl: "https://cdn.example.com/jacket.png",
      category: "Outerwear",
      subCategory: "Bomber Jacket",
      customName: "Olive Bomber",
      primaryColor: "Olive",
      secondaryColors: [],
      fabricGuess: "Nylon",
      brand: "Zara",
      fit: "Relaxed",
      occasion: ["Casual"],
      season: ["Autumn"],
      wearCount: 2,
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    expect(garmentFromWardrobeItem(item)).toEqual({
      id: "w-1",
      name: "Olive Bomber",
      category: "Outerwear",
      subCategory: "Bomber Jacket",
      color: "Olive",
      material: "Nylon",
      brand: "Zara",
      fit: "Relaxed",
      imageUrl: "https://cdn.example.com/jacket.png",
      source: "wardrobe",
    });
  });

  it("appends and strips hidden <attached_context> cleanly", () => {
    const decorated = appendAgentContextBlock(
      "Try this on me and style it",
      {
        id: "w-1",
        name: "Olive Bomber",
        category: "Outerwear",
        color: "Olive",
        imageUrl: "https://cdn.example.com/jacket.png",
        source: "wardrobe",
      },
      {
        imageUrl: "https://cdn.example.com/person.jpg",
        source: "profile",
      },
    );

    expect(decorated).toContain("<attached_context>");
    expect(decorated).toContain('wardrobe_id="w-1"');
    expect(decorated).toContain('person_image_url="https://cdn.example.com/person.jpg"');
    expect(stripAgentContextBlock(decorated)).toBe("Try this on me and style it");
  });

  it("leaves plain text untouched when nothing is attached", () => {
    expect(appendAgentContextBlock("Style my weekend outfit", null, null)).toBe(
      "Style my weekend outfit",
    );
  });
});
