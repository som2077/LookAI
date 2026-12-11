import { create } from "zustand";
import {
  FAKE_SAVED_COLLECTIONS,
  FAKE_SAVED_OUTFITS,
} from "@/shared/data/fake-data";

export type SavedItemType = "outfit" | "clothes" | "inspo" | "label";

export interface SavedOutfit {
  id: string;
  name: string;
  occasion: string;
  wears: number;
  image: string;
  match: number;
  tags: string[];
  saveType: SavedItemType;
  bgColor?: string;
  items?: {
    id: string;
    name: string;
    category: "top" | "bottoms" | "footwear" | "outerwear" | "accessory";
  }[];
}

export interface SavedCollection {
  id: string;
  name: string;
  count: number;
  image: string;
}

const INITIAL_COLLECTIONS: SavedCollection[] = FAKE_SAVED_COLLECTIONS;

const INITIAL_OUTFITS: SavedOutfit[] = FAKE_SAVED_OUTFITS;

interface SavedState {
  outfits: SavedOutfit[];
  collections: SavedCollection[];
  addSavedItem: (item: SavedOutfit) => void;
  removeSavedItem: (id: string) => void;
}

export const useSavedStore = create<SavedState>((set) => ({
  outfits: INITIAL_OUTFITS,
  collections: INITIAL_COLLECTIONS,
  addSavedItem: (item) =>
    set((state) => ({ outfits: [item, ...state.outfits] })),
  removeSavedItem: (id) =>
    set((state) => ({ outfits: state.outfits.filter((o) => o.id !== id) })),
}));
