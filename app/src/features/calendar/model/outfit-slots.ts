import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import type { CalendarOutfitEntry } from "./calendar-plan-store";
import { daysBetween, startOfDay } from "@/shared/utils/date";
import type { CalendarForecast } from "./calendar-weather";

export type OutfitSlotId =
  | "top"
  | "bottom"
  | "outerwear"
  | "footwear"
  | "accessory";

export interface OutfitSlotConfig {
  id: OutfitSlotId;
  label: string;
  shortLabel: string;
}

export const OUTFIT_SLOTS: readonly OutfitSlotConfig[] = [
  { id: "top", label: "Top / Dress", shortLabel: "Top" },
  { id: "bottom", label: "Bottom", shortLabel: "Bottom" },
  { id: "outerwear", label: "Outerwear", shortLabel: "Layer" },
  { id: "footwear", label: "Shoes", shortLabel: "Shoes" },
  { id: "accessory", label: "Accessory", shortLabel: "Extras" },
] as const;

const CATEGORY_TO_SLOT: Record<string, OutfitSlotId> = {
  top: "top",
  tops: "top",
  shirt: "top",
  tshirt: "top",
  "t-shirt": "top",
  blouse: "top",
  sweater: "top",
  knitwear: "top",
  dress: "top",
  dresses: "top",
  ethnic: "top",
  jumpsuit: "top",
  bottom: "bottom",
  bottoms: "bottom",
  pants: "bottom",
  trousers: "bottom",
  jeans: "bottom",
  denim: "bottom",
  skirt: "bottom",
  shorts: "bottom",
  outerwear: "outerwear",
  jacket: "outerwear",
  coat: "outerwear",
  blazer: "outerwear",
  hoodie: "outerwear",
  cardigan: "outerwear",
  footwear: "footwear",
  shoes: "footwear",
  sneakers: "footwear",
  boots: "footwear",
  heels: "footwear",
  sandals: "footwear",
  loafers: "footwear",
  accessory: "accessory",
  accessories: "accessory",
  bag: "accessory",
  bags: "accessory",
  sunglasses: "accessory",
  jewelry: "accessory",
  hat: "accessory",
  belt: "accessory",
  watch: "accessory",
};

/** Maps any wardrobe item category string to one of the 5 outfit slots. */
export function resolveItemSlot(category?: string): OutfitSlotId {
  if (!category) return "top";
  const normalized = category.trim().toLowerCase();
  return CATEGORY_TO_SLOT[normalized] ?? "accessory";
}

/** Returns the best display image URI for a wardrobe item, if available. */
export function getWardrobeItemImage(item: UserClothingItem): string | undefined {
  return item.imageUrl || item.originalImageUrl || undefined;
}

/** Returns a concise human-readable label for a wardrobe item. */
export function getWardrobeItemLabel(item: UserClothingItem): string {
  return item.customName || item.subCategory || item.category || "Piece";
}

/** Checks if a wardrobe item was worn within `windowDays` of `referenceDateKey`. */
export function isRecentlyWorn(
  item: UserClothingItem,
  referenceDateKey: string,
  windowDays = 2,
): boolean {
  if (!item.lastWornDate) return false;
  const lastWorn = new Date(item.lastWornDate);
  if (Number.isNaN(lastWorn.getTime())) return false;
  const [y, m, d] = referenceDateKey.split("-").map(Number);
  if (!y || !m || !d) return false;
  const ref = startOfDay(new Date(y, m - 1, d));
  return daysBetween(startOfDay(lastWorn), ref) <= windowDays;
}

/** Resolves all wardrobe items linked to a calendar entry (preserving slot order). */
export function resolveEntryWardrobeItems(
  entry: Pick<CalendarOutfitEntry, "itemIds">,
  wardrobeItems: UserClothingItem[],
): UserClothingItem[] {
  if (!entry.itemIds || entry.itemIds.length === 0) return [];
  const byId = new Map(wardrobeItems.map((item) => [item.id, item]));
  const resolved: UserClothingItem[] = [];
  for (const id of entry.itemIds) {
    const item = byId.get(id);
    if (item) resolved.push(item);
  }
  return resolved;
}

/**
 * Resolves all unique preview image URIs for a calendar entry by combining
 * linked wardrobe item photos with stored entry images.
 */
export function resolveEntryImages(
  entry: Pick<CalendarOutfitEntry, "itemIds" | "images" | "imageUri">,
  wardrobeItems: UserClothingItem[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUri = (uri?: string) => {
    if (!uri || seen.has(uri)) return;
    seen.add(uri);
    result.push(uri);
  };

  for (const item of resolveEntryWardrobeItems(entry, wardrobeItems)) {
    pushUri(getWardrobeItemImage(item));
  }
  for (const uri of entry.images) {
    pushUri(uri);
  }
  pushUri(entry.imageUri);

  return result;
}

export type SlotSelectionMap = Partial<Record<OutfitSlotId, string>>;

/** Builds a slot map from an existing array of wardrobe item IDs. */
export function buildSlotMapFromItemIds(
  itemIds: string[],
  wardrobeItems: UserClothingItem[],
): SlotSelectionMap {
  const byId = new Map(wardrobeItems.map((item) => [item.id, item]));
  const map: SlotSelectionMap = {};
  for (const id of itemIds) {
    const item = byId.get(id);
    if (!item) continue;
    const slot = resolveItemSlot(item.category);
    if (!map[slot]) {
      map[slot] = item.id;
    }
  }
  return map;
}

/**
 * Phia-style 1-tap auto-look generator from the user's wardrobe.
 * Picks up to 1 item per slot (preferring items with images and not worn recently).
 */
export function pickAutoStyledSlots(
  wardrobeItems: UserClothingItem[],
  referenceDateKey: string,
  occasion?: string,
  forecast?: CalendarForecast | null,
  unavailableItemIds: ReadonlySet<string> = new Set(),
): SlotSelectionMap {
  const result: SlotSelectionMap = {};
  const occasionLower = occasion?.trim().toLowerCase();

  for (const slot of OUTFIT_SLOTS) {
    if (slot.id === "outerwear" && forecast && forecast.highC >= 28 && forecast.rainChance < 50) {
      continue;
    }
    const candidates = wardrobeItems.filter(
      (item) =>
        resolveItemSlot(item.category) === slot.id &&
        Boolean(getWardrobeItemImage(item)) &&
        !unavailableItemIds.has(item.id) &&
        item.annotations?.laundryStatus !== "in_laundry",
    );
    if (candidates.length === 0) continue;

    // Score candidates: avoid recently worn items, prefer matching occasion & favorites
    const scored = [...candidates].sort((a, b) => {
      const scoreItem = (item: UserClothingItem) => {
        let score = 0;
        if (!isRecentlyWorn(item, referenceDateKey, 2)) score += 10;
        if (item.isFavorite) score += 3;
        if (forecast) {
          const seasons = (item.season ?? []).map((value) => value.toLowerCase());
          const fabric = (item.fabricGuess ?? "").toLowerCase();
          if (forecast.highC >= 28) {
            if (seasons.includes("summer")) score += 5;
            if (/cotton|linen/.test(fabric)) score += 3;
            if (/wool|fleece/.test(fabric)) score -= 8;
          } else if (forecast.highC <= 15) {
            if (seasons.includes("winter")) score += 5;
            if (/wool|fleece/.test(fabric)) score += 3;
          }
          if (forecast.rainChance >= 50 && slot.id === "footwear") {
            const label = getWardrobeItemLabel(item).toLowerCase();
            if (/boot|sneaker|closed/.test(label)) score += 4;
            if (/sandal|suede/.test(label)) score -= 5;
          }
        }
        if (
          occasionLower &&
          item.occasion?.some((o) => o.toLowerCase() === occasionLower)
        ) {
          score += 5;
        }
        // Slightly prefer less-worn pieces for rotation balance
        score -= Math.min(item.wearCount ?? 0, 10) * 0.2;
        return score;
      };
      return scoreItem(b) - scoreItem(a);
    });

    result[slot.id] = scored[0].id;
  }

  return result;
}
