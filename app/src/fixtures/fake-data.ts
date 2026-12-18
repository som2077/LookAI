import type {
  CalendarOutfitEntry,
  CalendarPlan,
} from "@/features/calendar/model/calendar-plan-store";
import type { Outfit } from "@/features/outfits/model/user-outfits-store";
import type { CommunityPost } from "@/features/social/api/useCommunityPosts";
import type { NotificationItem } from "@/features/social/api/useNotifications";
import type {
  SavedCollection,
  SavedOutfit,
} from "@/features/wardrobe/model/saved-store";
import type {
  UserClothingItem,
  UserOutfitLog,
} from "@/features/wardrobe/model/user-wardrobe-store";

const daysAgoIso = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
};

const dateOffsetYmd = (offsetDays: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const tomorrowAt = (hours: number, minutes: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hours, minutes, 0, 0);
  return d;
};

export const FAKE_WARDROBE_ITEMS: UserClothingItem[] = [
  {
    id: "fake-item-1",
    customName: "Crisp White Linen Shirt",
    brand: "Zara",
    category: "Top",
    subCategory: "Button-Down Shirt",
    primaryColor: "White",
    colorHex: "#F5F5F4",
    secondaryColors: ["Ivory"],
    pattern: "Solid",
    fabricGuess: "Linen",
    fit: "Relaxed",
    sleeveType: "Long Sleeve",
    neckType: "Collared",
    style: ["Minimalist", "Smart Casual"],
    season: ["Spring", "Summer"],
    occasion: ["Office", "Casual", "Brunch"],
    formalityScore: 7,
    versatilityTags: ["capsule", "breathable", "layering"],
    imageUrl:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
    source: "wardrobe",
    isFavorite: true,
    wearCount: 9,
    lastWornDate: daysAgoIso(0),
    rating: 5,
    createdAt: daysAgoIso(25),
  },
  {
    id: "fake-item-2",
    customName: "Black Slim Tapered Jeans",
    brand: "Levi's",
    category: "Bottoms",
    subCategory: "Denim Jeans",
    primaryColor: "Black",
    colorHex: "#18181B",
    pattern: "Solid",
    fabricGuess: "Denim",
    fit: "Slim",
    style: ["Streetwear", "Casual"],
    season: ["All"],
    occasion: ["Casual", "Date Night", "Travel"],
    formalityScore: 5,
    versatilityTags: ["everyday", "staple"],
    imageUrl:
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80",
    source: "wardrobe",
    isFavorite: true,
    wearCount: 14,
    lastWornDate: daysAgoIso(1),
    rating: 5,
    createdAt: daysAgoIso(30),
  },
  {
    id: "fake-item-3",
    customName: "Charcoal Tailored Blazer",
    brand: "Massimo Dutti",
    category: "Outerwear",
    subCategory: "Blazer",
    primaryColor: "Grey",
    colorHex: "#3F3F46",
    pattern: "Solid",
    fabricGuess: "Wool Blend",
    fit: "Tailored",
    sleeveType: "Long Sleeve",
    style: ["Formal", "Old Money"],
    season: ["Fall", "Winter"],
    occasion: ["Office", "Formal", "Dinner"],
    formalityScore: 9,
    versatilityTags: ["structured", "workwear"],
    imageUrl:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
    source: "camera",
    isFavorite: true,
    wearCount: 6,
    lastWornDate: daysAgoIso(2),
    rating: 5,
    createdAt: daysAgoIso(18),
  },
  {
    id: "fake-item-4",
    customName: "Classic White Leather Sneakers",
    brand: "Veja",
    category: "Footwear",
    subCategory: "Sneakers",
    primaryColor: "White",
    colorHex: "#FFFFFF",
    secondaryColors: ["Beige"],
    pattern: "Solid",
    fabricGuess: "Leather",
    style: ["Minimalist", "Streetwear"],
    season: ["All"],
    occasion: ["Casual", "Travel", "Brunch"],
    formalityScore: 4,
    versatilityTags: ["everyday", "comfortable"],
    imageUrl:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80",
    source: "gallery",
    isFavorite: false,
    wearCount: 18,
    lastWornDate: daysAgoIso(0),
    rating: 5,
    createdAt: daysAgoIso(40),
  },
  {
    id: "fake-item-5",
    customName: "Olive Oversized Tee",
    brand: "Uniqlo",
    category: "Top",
    subCategory: "T-Shirt",
    primaryColor: "Green",
    colorHex: "#4D5D42",
    pattern: "Solid",
    fabricGuess: "Heavyweight Cotton",
    fit: "Oversized",
    sleeveType: "Short Sleeve",
    neckType: "Crew Neck",
    style: ["Streetwear", "Casual"],
    season: ["Spring", "Summer"],
    occasion: ["Casual", "Gym", "Lounging"],
    formalityScore: 3,
    versatilityTags: ["relaxed", "breathable"],
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80",
    source: "camera",
    isFavorite: false,
    wearCount: 7,
    lastWornDate: daysAgoIso(4),
    rating: 4,
    createdAt: daysAgoIso(20),
  },
  {
    id: "fake-item-6",
    customName: "Sand Pleated Chinos",
    brand: "COS",
    category: "Bottoms",
    subCategory: "Chinos",
    primaryColor: "Beige",
    colorHex: "#D6C7B2",
    pattern: "Solid",
    fabricGuess: "Cotton Twill",
    fit: "Relaxed",
    style: ["Smart Casual", "Minimalist"],
    season: ["Spring", "Summer", "Fall"],
    occasion: ["Office", "Brunch", "Date Night"],
    formalityScore: 7,
    versatilityTags: ["smart", "neutral"],
    imageUrl:
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=600&q=80",
    source: "wardrobe",
    isFavorite: true,
    wearCount: 5,
    lastWornDate: daysAgoIso(5),
    rating: 5,
    createdAt: daysAgoIso(15),
  },
  {
    id: "fake-item-7",
    customName: "Espresso Leather Jacket",
    brand: "AllSaints",
    category: "Outerwear",
    subCategory: "Biker Jacket",
    primaryColor: "Brown",
    colorHex: "#4A3228",
    pattern: "Solid",
    fabricGuess: "Leather",
    fit: "Regular",
    sleeveType: "Long Sleeve",
    style: ["Edgy", "Streetwear"],
    season: ["Fall", "Winter"],
    occasion: ["Date Night", "Party", "Casual"],
    formalityScore: 6,
    versatilityTags: ["statement", "evening"],
    imageUrl:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
    source: "camera",
    isFavorite: true,
    wearCount: 4,
    lastWornDate: daysAgoIso(8),
    rating: 5,
    createdAt: daysAgoIso(22),
  },
  {
    id: "fake-item-8",
    customName: "Navy Merino Knit Sweater",
    brand: "Ralph Lauren",
    category: "Top",
    subCategory: "Sweater",
    primaryColor: "Navy",
    colorHex: "#1E293B",
    pattern: "Knit",
    fabricGuess: "Merino Wool",
    fit: "Regular",
    sleeveType: "Long Sleeve",
    neckType: "Crew Neck",
    style: ["Old Money", "Smart Casual"],
    season: ["Fall", "Winter"],
    occasion: ["Office", "Dinner", "Travel"],
    formalityScore: 7,
    versatilityTags: ["layering", "warm"],
    imageUrl:
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80",
    source: "label_scan",
    isFavorite: false,
    wearCount: 3,
    lastWornDate: daysAgoIso(11),
    rating: 4,
    createdAt: daysAgoIso(14),
  },
  {
    id: "fake-item-9",
    customName: "Chelsea Suede Boots",
    brand: "Thursday Boot Co.",
    category: "Footwear",
    subCategory: "Boots",
    primaryColor: "Brown",
    colorHex: "#6F4E37",
    pattern: "Solid",
    fabricGuess: "Suede",
    style: ["Smart Casual", "Classic"],
    season: ["Fall", "Winter"],
    occasion: ["Date Night", "Office", "Dinner"],
    formalityScore: 8,
    versatilityTags: ["elevated", "evening"],
    imageUrl:
      "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=600&q=80",
    source: "wardrobe",
    isFavorite: false,
    wearCount: 6,
    lastWornDate: daysAgoIso(6),
    rating: 5,
    createdAt: daysAgoIso(28),
  },
  {
    id: "fake-item-10",
    customName: "Silk Emerald Slip Dress",
    brand: "Reformation",
    category: "Dress",
    subCategory: "Midi Dress",
    primaryColor: "Green",
    colorHex: "#065F46",
    pattern: "Solid",
    fabricGuess: "Silk",
    fit: "Slim",
    style: ["Chic", "Evening"],
    season: ["Spring", "Summer", "Fall"],
    occasion: ["Date Night", "Party", "Wedding"],
    formalityScore: 9,
    versatilityTags: ["statement", "evening"],
    imageUrl:
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80",
    source: "gallery",
    isFavorite: true,
    wearCount: 2,
    lastWornDate: daysAgoIso(15),
    rating: 5,
    createdAt: daysAgoIso(19),
  },
  {
    id: "fake-item-11",
    customName: "Tortoiseshell Wayfarer Shades",
    brand: "Ray-Ban",
    category: "Accessory",
    subCategory: "Sunglasses",
    primaryColor: "Brown",
    colorHex: "#5C4033",
    pattern: "Tortoise",
    fabricGuess: "Acetate",
    style: ["Classic", "Minimalist"],
    season: ["All"],
    occasion: ["Casual", "Travel", "Brunch"],
    formalityScore: 5,
    versatilityTags: ["everyday", "sunny"],
    imageUrl:
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=600&q=80",
    source: "manual",
    isFavorite: false,
    wearCount: 11,
    lastWornDate: daysAgoIso(1),
    rating: 5,
    createdAt: daysAgoIso(35),
  },
  {
    id: "fake-item-12",
    customName: "Ivory Embroidered Kurta",
    brand: "Fabindia",
    category: "Ethnic",
    subCategory: "Kurta",
    primaryColor: "White",
    colorHex: "#FAF8F5",
    pattern: "Embroidered",
    fabricGuess: "Cotton Silk",
    fit: "Regular",
    sleeveType: "Long Sleeve",
    style: ["Ethnic", "Festive"],
    season: ["Spring", "Summer", "Fall"],
    occasion: ["Festive", "Wedding", "Family"],
    formalityScore: 8,
    versatilityTags: ["festive", "breathable"],
    imageUrl:
      "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=600&q=80",
    source: "camera",
    isFavorite: true,
    wearCount: 0,
    rating: 5,
    createdAt: daysAgoIso(2),
  },
];

export const FAKE_USER_OUTFITS: Outfit[] = [
  {
    id: "fake-outfit-1",
    name: "Crisp Office Minimal",
    imageUri:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
    items: ["fake-item-1", "fake-item-6", "fake-item-4"],
    createdAt: Date.now() - 1000 * 60 * 60 * 6,
    scheduledDate: dateOffsetYmd(0),
    scheduledTime: "09:00 AM",
    notes: "Clean linen shirt + sand chinos for client standup.",
  },
  {
    id: "fake-outfit-2",
    name: "Monochrome Street Fit",
    imageUri:
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80",
    items: ["fake-item-5", "fake-item-2", "fake-item-4", "fake-item-11"],
    createdAt: Date.now() - 1000 * 60 * 60 * 30,
    scheduledDate: dateOffsetYmd(-1),
    scheduledTime: "11:30 AM",
    notes: "Easy coffee run & studio session.",
  },
  {
    id: "fake-outfit-3",
    name: "Tailored Evening Layers",
    imageUri:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
    items: ["fake-item-3", "fake-item-1", "fake-item-2", "fake-item-9"],
    createdAt: Date.now() - 1000 * 60 * 60 * 54,
    scheduledDate: dateOffsetYmd(-2),
    scheduledTime: "07:30 PM",
    notes: "Dinner reservation downtown.",
  },
  {
    id: "fake-outfit-4",
    name: "Weekend Espresso Look",
    imageUri:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
    items: ["fake-item-7", "fake-item-2", "fake-item-9"],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
    scheduledDate: dateOffsetYmd(-6),
    scheduledTime: "06:00 PM",
    notes: "Layered leather jacket for cool evening breeze.",
  },
  {
    id: "fake-outfit-5",
    name: "Smart Casual Brunch",
    imageUri:
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80",
    items: ["fake-item-8", "fake-item-6", "fake-item-4"],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 11,
    scheduledDate: dateOffsetYmd(-11),
    scheduledTime: "12:00 PM",
    notes: "Relaxed Sunday brunch with friends.",
  },
];

export const FAKE_OUTFIT_LOGS: UserOutfitLog[] = [
  {
    id: "fake-log-1",
    occasion: "Office",
    rating: 5,
    note: "Super breathable linen combo for warm commute.",
    addToWardrobe: true,
    createdAt: daysAgoIso(0),
  },
  {
    id: "fake-log-2",
    occasion: "Casual",
    rating: 4,
    note: "Olive tee + black denim felt effortless.",
    addToWardrobe: true,
    createdAt: daysAgoIso(1),
  },
  {
    id: "fake-log-3",
    occasion: "Date Night",
    rating: 5,
    note: "Charcoal blazer with Chelsea boots got great compliments.",
    addToWardrobe: true,
    createdAt: daysAgoIso(2),
  },
  {
    id: "fake-log-4",
    occasion: "Brunch",
    rating: 5,
    note: "Neutral tones worked really well in daylight.",
    addToWardrobe: false,
    createdAt: daysAgoIso(5),
  },
];

export const FAKE_CALENDAR_PLAN: CalendarPlan = {
  images: [
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=600&q=80",
  ],
  caption: "Charcoal blazer, white linen shirt & suede Chelsea boots",
  time: tomorrowAt(19, 30),
  occasion: "Dinner",
  createdAt: new Date(),
};

const dateOffsetAtIso = (offsetDays: number, hours: number, minutes: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

const itemImagesByIds = (ids: string[]): string[] =>
  ids
    .map((id) => FAKE_WARDROBE_ITEMS.find((item) => item.id === id)?.imageUrl)
    .filter((uri): uri is string => Boolean(uri));

export function buildFakeCalendarEntries(): Record<string, CalendarOutfitEntry[]> {
  const specs: {
    id: string;
    offsetDays: number;
    hours: number;
    minutes: number;
    title: string;
    description: string;
    occasion: string;
    itemIds: string[];
    isPlanned: boolean;
    score?: number | null;
    weather?: { condition: string; temp: string };
  }[] = [
    {
      id: "local-fake-cal-today-plan",
      offsetDays: 0,
      hours: 19,
      minutes: 30,
      title: "Gallery Opening Look",
      description: "Charcoal blazer layered over crisp white linen & black denim",
      occasion: "Dinner",
      itemIds: ["fake-item-3", "fake-item-1", "fake-item-2", "fake-item-9"],
      isPlanned: true,
      weather: { condition: "Clear", temp: "22" },
    },
    {
      id: "local-fake-cal-today-worn",
      offsetDays: 0,
      hours: 9,
      minutes: 15,
      title: "Crisp Office Minimal",
      description: "Breathable white linen shirt with sand chinos & white sneakers",
      occasion: "Office",
      itemIds: ["fake-item-1", "fake-item-6", "fake-item-4", "fake-item-11"],
      isPlanned: false,
      score: 94,
      weather: { condition: "Sunny", temp: "24" },
    },
    {
      id: "local-fake-cal-plus-1",
      offsetDays: 1,
      hours: 10,
      minutes: 0,
      title: "Client Coffee Smart Casual",
      description: "Navy merino knit paired with tailored chinos & Chelsea boots",
      occasion: "Office",
      itemIds: ["fake-item-8", "fake-item-6", "fake-item-9"],
      isPlanned: true,
      weather: { condition: "Partly Cloudy", temp: "23" },
    },
    {
      id: "local-fake-cal-plus-2",
      offsetDays: 2,
      hours: 20,
      minutes: 0,
      title: "Date Night Monochrome",
      description: "Espresso leather biker jacket over slim black jeans",
      occasion: "Date Night",
      itemIds: ["fake-item-7", "fake-item-2", "fake-item-9"],
      isPlanned: true,
    },
    {
      id: "local-fake-cal-plus-4",
      offsetDays: 4,
      hours: 18,
      minutes: 30,
      title: "Weekend Emerald Evening",
      description: "Silk emerald slip dress with classic tortoiseshell shades",
      occasion: "Party",
      itemIds: ["fake-item-10", "fake-item-11"],
      isPlanned: true,
    },
    {
      id: "local-fake-cal-plus-6",
      offsetDays: 6,
      hours: 11,
      minutes: 0,
      title: "Festive Family Brunch",
      description: "Ivory embroidered kurta styled with sand chinos & suede boots",
      occasion: "Festive",
      itemIds: ["fake-item-12", "fake-item-6", "fake-item-9"],
      isPlanned: true,
    },
    {
      id: "local-fake-cal-minus-1",
      offsetDays: -1,
      hours: 10,
      minutes: 30,
      title: "Relaxed Street Layers",
      description: "Olive oversized tee, black denim & crisp white sneakers",
      occasion: "Casual",
      itemIds: ["fake-item-5", "fake-item-2", "fake-item-4", "fake-item-11"],
      isPlanned: false,
      score: 89,
      weather: { condition: "Clear", temp: "25" },
    },
    {
      id: "local-fake-cal-minus-2",
      offsetDays: -2,
      hours: 19,
      minutes: 0,
      title: "Charcoal Dinner Edit",
      description: "Tailored grey blazer with black jeans & suede boots",
      occasion: "Date Night",
      itemIds: ["fake-item-3", "fake-item-2", "fake-item-9"],
      isPlanned: false,
      score: 96,
    },
    {
      id: "local-fake-cal-minus-4",
      offsetDays: -4,
      hours: 9,
      minutes: 30,
      title: "Merino & Chinos Workday",
      description: "Warm navy knit paired with neutral pleated chinos",
      occasion: "Office",
      itemIds: ["fake-item-8", "fake-item-6", "fake-item-4"],
      isPlanned: false,
      score: 91,
    },
    {
      id: "local-fake-cal-minus-6",
      offsetDays: -6,
      hours: 13,
      minutes: 0,
      title: "Daylight Linen Brunch",
      description: "Clean white linen shirt & beige chinos for afternoon brunch",
      occasion: "Brunch",
      itemIds: ["fake-item-1", "fake-item-6", "fake-item-11"],
      isPlanned: false,
      score: 88,
    },
    {
      id: "local-fake-cal-minus-8",
      offsetDays: -8,
      hours: 20,
      minutes: 30,
      title: "Leather Jacket Friday",
      description: "Espresso leather jacket over olive tee & black jeans",
      occasion: "Party",
      itemIds: ["fake-item-7", "fake-item-5", "fake-item-2", "fake-item-4"],
      isPlanned: false,
      score: 92,
    },
  ];

  const grouped: Record<string, CalendarOutfitEntry[]> = {};
  for (const spec of specs) {
    const dateKey = dateOffsetYmd(spec.offsetDays);
    const images = itemImagesByIds(spec.itemIds);
    const entry: CalendarOutfitEntry = {
      id: spec.id,
      dateKey,
      title: spec.title,
      wornTime: dateOffsetAtIso(spec.offsetDays, spec.hours, spec.minutes),
      images,
      itemIds: spec.itemIds,
      itemCount: spec.itemIds.length,
      score: spec.score ?? null,
      description: spec.description,
      occasion: spec.occasion,
      weather: spec.weather,
      imageUri: images[0] ?? "",
      isPlanned: spec.isPlanned,
    };
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(entry);
  }
  return grouped;
}

export const FAKE_SAVED_COLLECTIONS: SavedCollection[] = [
  {
    id: "fake-col-1",
    name: "Office Minimal",
    count: 4,
    image:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "fake-col-2",
    name: "Date Night",
    count: 3,
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "fake-col-3",
    name: "Weekend Street",
    count: 5,
    image:
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "fake-col-4",
    name: "Festive Picks",
    count: 2,
    image:
      "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=600&q=80",
  },
];

export const FAKE_SAVED_OUTFITS: SavedOutfit[] = [
  {
    id: "fake-saved-1",
    name: "Linen & Chinos Capsule",
    occasion: "Office",
    wears: 9,
    image:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
    match: 96,
    tags: ["Minimalist", "Linen", "Neutral"],
    saveType: "outfit",
    bgColor: "#16181C",
    items: [
      { id: "fake-item-1", name: "Crisp White Linen Shirt", category: "top" },
      { id: "fake-item-6", name: "Sand Pleated Chinos", category: "bottoms" },
      { id: "fake-item-4", name: "White Leather Sneakers", category: "footwear" },
    ],
  },
  {
    id: "fake-saved-2",
    name: "Espresso Biker Fit",
    occasion: "Date Night",
    wears: 4,
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
    match: 92,
    tags: ["Leather", "Evening", "Sharp"],
    saveType: "outfit",
    bgColor: "#16181C",
    items: [
      { id: "fake-item-7", name: "Espresso Leather Jacket", category: "outerwear" },
      { id: "fake-item-2", name: "Black Slim Tapered Jeans", category: "bottoms" },
      { id: "fake-item-9", name: "Chelsea Suede Boots", category: "footwear" },
    ],
  },
  {
    id: "fake-saved-3",
    name: "Charcoal Tailored Blazer",
    occasion: "Formal",
    wears: 6,
    image:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
    match: 94,
    tags: ["Wool Blend", "Tailored"],
    saveType: "clothes",
    bgColor: "#16181C",
  },
  {
    id: "fake-saved-4",
    name: "Monochrome Earth Inspo",
    occasion: "Casual",
    wears: 0,
    image:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80",
    match: 89,
    tags: ["Inspo", "Streetwear"],
    saveType: "inspo",
    bgColor: "#16181C",
  },
];

export const FAKE_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "fake-post-1",
    user_id: "fake-user-1",
    image_url:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
    caption:
      "Monochrome streetwear for coffee & studio hours. Keeping the silhouette relaxed with clean sneakers.",
    likes_count: 142,
    created_at: daysAgoIso(0),
    user_profiles: {
      nickname: "Aarav Mehta",
      username: "aarav_fits",
      user_id: "fake-user-1",
      avatar_url: "https://i.pravatar.cc/150?img=11",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "🔥" },
      { user_id: "fake-user-3", reaction_type: "😍" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-1",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=5",
          username: "maya_style",
        },
      },
      {
        id: "fake-c-2",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=12",
          username: "rohan_k",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-2",
    user_id: "fake-user-2",
    image_url:
      "https://images.unsplash.com/photo-1483985988635-f779354af388?auto=format&fit=crop&w=800&q=80",
    caption:
      "Neutral trench + tailored trousers = effortless 10-minute morning routine. Capsule wardrobe FTW!",
    likes_count: 238,
    created_at: daysAgoIso(1),
    user_profiles: {
      nickname: "Maya Sharma",
      username: "maya_style",
      user_id: "fake-user-2",
      avatar_url: "https://i.pravatar.cc/150?img=5",
    },
    post_reactions: [
      { user_id: "fake-user-1", reaction_type: "✨" },
      { user_id: "fake-user-4", reaction_type: "❤️" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-3",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=11",
          username: "aarav_fits",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-3",
    user_id: "fake-user-3",
    image_url:
      "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=800&q=80",
    caption:
      "Testing AI outfit score on this olive overshirt & sand chinos combo — scored 9.4/10!",
    likes_count: 89,
    created_at: daysAgoIso(2),
    user_profiles: {
      nickname: "Rohan Kapoor",
      username: "rohan_k",
      user_id: "fake-user-3",
      avatar_url: "https://i.pravatar.cc/150?img=12",
    },
    post_reactions: [{ user_id: "fake-user-1", reaction_type: "🔥" }],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-4",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=9",
          username: "zara_vibes",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-4",
    user_id: "fake-user-4",
    image_url:
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
    caption:
      "Golden hour tailoring. Swapped heels for chunky loafers and honestly never going back.",
    likes_count: 315,
    created_at: daysAgoIso(3),
    user_profiles: {
      nickname: "Zara Patel",
      username: "zara_vibes",
      user_id: "fake-user-4",
      avatar_url: "https://i.pravatar.cc/150?img=9",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "😍" },
      { user_id: "fake-user-3", reaction_type: "🔥" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-5",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=5",
          username: "maya_style",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-5",
    user_id: "fake-user-5",
    image_url:
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80",
    caption:
      "Autumn layering check: merino knit under a wool overcoat. Warm without feeling bulky.",
    likes_count: 174,
    created_at: daysAgoIso(3),
    user_profiles: {
      nickname: "Kabir Verma",
      username: "kabir_wears",
      user_id: "fake-user-5",
      avatar_url: "https://i.pravatar.cc/150?img=15",
    },
    post_reactions: [{ user_id: "fake-user-1", reaction_type: "👍" }],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-6",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=11",
          username: "aarav_fits",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-6",
    user_id: "fake-user-6",
    image_url: null,
    caption:
      "Unpopular opinion: a great pair of white leather sneakers beats 5 mediocre pairs of trendy shoes. What is your most-worn piece this month?",
    likes_count: 96,
    created_at: daysAgoIso(1),
    user_profiles: {
      nickname: "Ananya Rao",
      username: "ananya_edits",
      user_id: "fake-user-6",
      avatar_url: "https://i.pravatar.cc/150?img=24",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "👍" },
      { user_id: "fake-user-4", reaction_type: "🔥" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-7",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=12",
          username: "rohan_k",
        },
      },
      {
        id: "fake-c-8",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=9",
          username: "zara_vibes",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-7",
    user_id: "fake-user-7",
    image_url:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
    caption:
      "Structured charcoal blazer over relaxed denim — works for client coffee at 10 AM and gallery drinks at 8 PM.",
    likes_count: 204,
    created_at: daysAgoIso(2),
    user_profiles: {
      nickname: "Dev Malhotra",
      username: "dev_tailored",
      user_id: "fake-user-7",
      avatar_url: "https://i.pravatar.cc/150?img=33",
    },
    post_reactions: [
      { user_id: "fake-user-1", reaction_type: "🔥" },
      { user_id: "fake-user-5", reaction_type: "❤️" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-9",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=5",
          username: "maya_style",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-8",
    user_id: "fake-user-8",
    image_url:
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80",
    caption:
      "Emerald silk + classic tortoiseshell shades. Letting one bold color carry the whole outfit.",
    likes_count: 279,
    created_at: daysAgoIso(4),
    user_profiles: {
      nickname: "Sana Khan",
      username: "sana_atelier",
      user_id: "fake-user-8",
      avatar_url: "https://i.pravatar.cc/150?img=47",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "❤️" },
      { user_id: "fake-user-6", reaction_type: "🔥" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-10",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=9",
          username: "zara_vibes",
        },
      },
      {
        id: "fake-c-11",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=24",
          username: "ananya_edits",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-9",
    user_id: "fake-user-9",
    image_url: null,
    caption:
      "Quick 3-color rule that fixed my morning closet stress: pick 1 base neutral, 1 secondary neutral, and 1 accent max.",
    likes_count: 163,
    created_at: daysAgoIso(4),
    user_profiles: {
      nickname: "Neha Joshi",
      username: "neha_capsule",
      user_id: "fake-user-9",
      avatar_url: "https://i.pravatar.cc/150?img=44",
    },
    post_reactions: [
      { user_id: "fake-user-1", reaction_type: "👍" },
      { user_id: "fake-user-3", reaction_type: "❤️" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-12",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=15",
          username: "kabir_wears",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-10",
    user_id: "fake-user-10",
    image_url:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80",
    caption:
      "Thrifted espresso leather biker jacket — broken in perfectly and pairs with literally every tee I own.",
    likes_count: 321,
    created_at: daysAgoIso(5),
    user_profiles: {
      nickname: "Vikram Singh",
      username: "vikram_archive",
      user_id: "fake-user-10",
      avatar_url: "https://i.pravatar.cc/150?img=52",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "🔥" },
      { user_id: "fake-user-7", reaction_type: "👍" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-13",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=33",
          username: "dev_tailored",
        },
      },
      {
        id: "fake-c-14",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=11",
          username: "aarav_fits",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-11",
    user_id: "fake-user-11",
    image_url:
      "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=80",
    caption:
      "Festive brunch prep: ivory embroidered kurta + suede Chelsea boots. Modern ethnic fusion feels effortless.",
    likes_count: 256,
    created_at: daysAgoIso(6),
    user_profiles: {
      nickname: "Riya Nair",
      username: "riya_drapes",
      user_id: "fake-user-11",
      avatar_url: "https://i.pravatar.cc/150?img=48",
    },
    post_reactions: [
      { user_id: "fake-user-4", reaction_type: "❤️" },
      { user_id: "fake-user-8", reaction_type: "🔥" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-15",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=47",
          username: "sana_atelier",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-12",
    user_id: "fake-user-12",
    image_url:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80",
    caption:
      "Cleaned up my daily beaters before the weekend. Fresh white sneakers instantly elevate basic denim.",
    likes_count: 118,
    created_at: daysAgoIso(7),
    user_profiles: {
      nickname: "Arjun Das",
      username: "arjun_rotations",
      user_id: "fake-user-12",
      avatar_url: "https://i.pravatar.cc/150?img=59",
    },
    post_reactions: [{ user_id: "fake-user-3", reaction_type: "👍" }],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-16",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=12",
          username: "rohan_k",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-13",
    user_id: "fake-user-13",
    image_url: null,
    caption:
      "Best fabric for humid weather smart-casual? Linen wrinkles fast — anyone tried linen-cotton blends for office days?",
    likes_count: 84,
    created_at: daysAgoIso(0),
    user_profiles: {
      nickname: "Ishaan Roy",
      username: "ishaan_tailor",
      user_id: "fake-user-13",
      avatar_url: "https://i.pravatar.cc/150?img=14",
    },
    post_reactions: [
      { user_id: "fake-user-2", reaction_type: "👍" },
      { user_id: "fake-user-5", reaction_type: "🔥" },
    ],
    comments_count: [{ count: 2 }],
    recent_comments: [
      {
        id: "fake-c-17",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=11",
          username: "aarav_fits",
        },
      },
      {
        id: "fake-c-18",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=44",
          username: "neha_capsule",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-14",
    user_id: "fake-user-14",
    image_url: null,
    caption:
      "Reminder before buying anything new: ask yourself if you can style it 3 different ways with clothes you already own.",
    likes_count: 212,
    created_at: daysAgoIso(2),
    user_profiles: {
      nickname: "Tara Sen",
      username: "tara_minimal",
      user_id: "fake-user-14",
      avatar_url: "https://i.pravatar.cc/150?img=32",
    },
    post_reactions: [
      { user_id: "fake-user-1", reaction_type: "❤️" },
      { user_id: "fake-user-6", reaction_type: "👍" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-19",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=5",
          username: "maya_style",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-15",
    user_id: "fake-user-15",
    image_url: null,
    caption:
      "Navy chinos vs charcoal trousers — which one pairs better with light blue oxford shirts and brown loafers?",
    likes_count: 67,
    created_at: daysAgoIso(3),
    user_profiles: {
      nickname: "Karan Gill",
      username: "karan_menswear",
      user_id: "fake-user-15",
      avatar_url: "https://i.pravatar.cc/150?img=53",
    },
    post_reactions: [{ user_id: "fake-user-7", reaction_type: "🔥" }],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-20",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=33",
          username: "dev_tailored",
        },
      },
    ],
  } as CommunityPost,
  {
    id: "fake-post-16",
    user_id: "fake-user-16",
    image_url: null,
    caption:
      "Dropped my winter knitwear rotation into LookAI and realized 70% of my wears come from just 4 neutral sweaters.",
    likes_count: 139,
    created_at: daysAgoIso(5),
    user_profiles: {
      nickname: "Meera Kapoor",
      username: "meera_closet",
      user_id: "fake-user-16",
      avatar_url: "https://i.pravatar.cc/150?img=25",
    },
    post_reactions: [
      { user_id: "fake-user-4", reaction_type: "❤️" },
      { user_id: "fake-user-9", reaction_type: "👍" },
    ],
    comments_count: [{ count: 1 }],
    recent_comments: [
      {
        id: "fake-c-21",
        user_profiles: {
          avatar_url: "https://i.pravatar.cc/150?img=44",
          username: "neha_capsule",
        },
      },
    ],
  } as CommunityPost,
];

export const FAKE_POST_COMMENTS: Record<string, any[]> = {
  "fake-post-1": [
    {
      id: "fake-comment-1",
      content: "The proportions on that silhouette are super clean.",
      created_at: daysAgoIso(0),
      user_profiles: {
        nickname: "Maya Sharma",
        username: "maya_style",
        avatar_url: "https://i.pravatar.cc/150?img=5",
      },
    },
    {
      id: "fake-comment-2",
      content: "Need the ID on those sneakers!",
      created_at: daysAgoIso(0),
      user_profiles: {
        nickname: "Rohan Kapoor",
        username: "rohan_k",
        avatar_url: "https://i.pravatar.cc/150?img=12",
      },
    },
  ],
  "fake-post-2": [
    {
      id: "fake-comment-3",
      content: "Trench + trousers never misses.",
      created_at: daysAgoIso(1),
      user_profiles: {
        nickname: "Aarav Mehta",
        username: "aarav_fits",
        avatar_url: "https://i.pravatar.cc/150?img=11",
      },
    },
  ],
  "fake-post-3": [
    {
      id: "fake-comment-4",
      content: "Olive and sand is an unbeatable palette.",
      created_at: daysAgoIso(2),
      user_profiles: {
        nickname: "Zara Patel",
        username: "zara_vibes",
        avatar_url: "https://i.pravatar.cc/150?img=9",
      },
    },
  ],
  "fake-post-6": [
    {
      id: "fake-comment-5",
      content: "100% agree — mine are easily at 40+ wears already.",
      created_at: daysAgoIso(1),
      user_profiles: {
        nickname: "Rohan Kapoor",
        username: "rohan_k",
        avatar_url: "https://i.pravatar.cc/150?img=12",
      },
    },
  ],
  "fake-post-13": [
    {
      id: "fake-comment-6",
      content: "55/45 linen-cotton blend stays breathable and barely creases by 5 PM.",
      created_at: daysAgoIso(0),
      user_profiles: {
        nickname: "Aarav Mehta",
        username: "aarav_fits",
        avatar_url: "https://i.pravatar.cc/150?img=11",
      },
    },
  ],
  "fake-post-15": [
    {
      id: "fake-comment-7",
      content: "Charcoal trousers + dark brown suede loafers looks sharper for daytime.",
      created_at: daysAgoIso(3),
      user_profiles: {
        nickname: "Dev Malhotra",
        username: "dev_tailored",
        avatar_url: "https://i.pravatar.cc/150?img=33",
      },
    },
  ],
};

export const FAKE_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "fake-notif-1",
    user_id: "local-user",
    actor_id: "fake-user-2",
    type: "like",
    post_id: "fake-post-1",
    is_read: false,
    created_at: daysAgoIso(0),
    actor_profile: {
      nickname: "Maya Sharma",
      username: "maya_style",
      avatar_url: "https://i.pravatar.cc/150?img=5",
    },
    community_post: {
      image_url:
        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80",
      caption: "Monochrome streetwear for coffee & studio hours.",
    },
  },
  {
    id: "fake-notif-2",
    user_id: "local-user",
    actor_id: "fake-user-3",
    type: "reaction",
    post_id: "fake-post-1",
    reaction_type: "🔥",
    is_read: false,
    created_at: daysAgoIso(0),
    actor_profile: {
      nickname: "Rohan Kapoor",
      username: "rohan_k",
      avatar_url: "https://i.pravatar.cc/150?img=12",
    },
    community_post: {
      image_url:
        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80",
      caption: "Monochrome streetwear for coffee & studio hours.",
    },
  },
  {
    id: "fake-notif-3",
    user_id: "local-user",
    actor_id: "fake-user-4",
    type: "comment",
    post_id: "fake-post-3",
    is_read: true,
    created_at: daysAgoIso(1),
    actor_profile: {
      nickname: "Zara Patel",
      username: "zara_vibes",
      avatar_url: "https://i.pravatar.cc/150?img=9",
    },
    community_post: {
      image_url:
        "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=400&q=80",
      caption: "Testing AI outfit score on this olive overshirt & sand chinos combo.",
    },
  },
  {
    id: "fake-notif-4",
    user_id: "local-user",
    actor_id: "fake-user-5",
    type: "like",
    post_id: "fake-post-2",
    is_read: true,
    created_at: daysAgoIso(3),
    actor_profile: {
      nickname: "Kabir Verma",
      username: "kabir_wears",
      avatar_url: "https://i.pravatar.cc/150?img=15",
    },
    community_post: {
      image_url:
        "https://images.unsplash.com/photo-1483985988635-f779354af388?auto=format&fit=crop&w=400&q=80",
      caption: "Neutral trench + tailored trousers = effortless 10-minute morning routine.",
    },
  },
];

export interface FakeCalendarLoggedOutfit {
  title: string;
  wornTime: string;
  itemsWorn: any[];
  itemCount: number;
  score: number;
  description: string;
  weather?: { condition: string; temp: number };
  imageUri: string;
  isPlanned: boolean;
  occasion?: string;
}

export function getFakeCalendarLoggedOutfits(
  year: number,
  month: number,
): Record<string, FakeCalendarLoggedOutfit[]> {
  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === month;
  const anchorDay = isCurrentMonth ? now.getDate() : 15;

  const makeDateStr = (dayOffset: number) => {
    const d = new Date(year, month, anchorDay + dayOffset);
    return d.toDateString();
  };

  return {
    [makeDateStr(0)]: [
      {
        title: "Crisp Office Minimal",
        wornTime: "09:00 AM",
        itemsWorn: ["Crisp White Linen Shirt", "Sand Pleated Chinos", "White Sneakers"],
        itemCount: 3,
        score: 94,
        description: "Breathable linen shirt paired with tailored chinos for a sharp workday look.",
        weather: { condition: "Sunny", temp: 27 },
        imageUri:
          "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
        isPlanned: false,
        occasion: "Office",
      },
    ],
    [makeDateStr(-1)]: [
      {
        title: "Monochrome Street Fit",
        wornTime: "11:30 AM",
        itemsWorn: ["Olive Oversized Tee", "Black Slim Jeans", "White Sneakers"],
        itemCount: 3,
        score: 89,
        description: "Relaxed streetwear proportions with neutral accessories.",
        weather: { condition: "Partly Cloudy", temp: 24 },
        imageUri:
          "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80",
        isPlanned: false,
        occasion: "Casual",
      },
    ],
    [makeDateStr(-2)]: [
      {
        title: "Tailored Evening Layers",
        wornTime: "07:30 PM",
        itemsWorn: ["Charcoal Blazer", "White Linen Shirt", "Chelsea Boots"],
        itemCount: 3,
        score: 96,
        description: "Elevated smart-casual dinner fit with structured shoulders.",
        weather: { condition: "Clear", temp: 21 },
        imageUri:
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
        isPlanned: false,
        occasion: "Date Night",
      },
    ],
    [makeDateStr(1)]: [
      {
        title: "Smart Casual Dinner Plan",
        wornTime: "07:30 PM",
        itemsWorn: ["Charcoal Blazer", "White Linen Shirt", "Chelsea Boots"],
        itemCount: 3,
        score: 95,
        description: "Planned outfit for tomorrow's dinner reservation.",
        weather: { condition: "Clear", temp: 22 },
        imageUri:
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
        isPlanned: true,
        occasion: "Dinner",
      },
    ],
  };
}
