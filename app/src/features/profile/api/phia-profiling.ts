import type { SupabaseClient } from "@supabase/supabase-js";
import {
  useProfileStore,
  type UserPreferences,
} from "../model/phia-profile-store";

type SkinRes = { skinTone?: string };
type SizeRes = { clothingSize?: string | null; pantSize?: string | null };
type OutfitRes = {
  vibes?: string[];
  customVibes?: string[];
  colors?: string[];
  textures?: string[];
};

/**
 * Runs Phia-Signal's parallel auto-profiling pipeline (`analyze-skin`,
 * `analyze-size`, `analyze-outfit`) against uploaded image URLs and persists
 * the detected attributes into `useProfileStore`.
 */
export async function runAutoProfiling(
  supabase: SupabaseClient,
  imageUrls: string[],
): Promise<Partial<UserPreferences>> {
  if (!imageUrls.length) return {};

  const [skinSettled, sizeSettled, outfitSettled] = await Promise.allSettled([
    supabase.functions.invoke<SkinRes>("analyze-skin", {
      body: { imageUrls },
    }),
    supabase.functions.invoke<SizeRes>("analyze-size", {
      body: { imageUrls },
    }),
    supabase.functions.invoke<OutfitRes>("analyze-outfit", {
      body: { imageUrls },
    }),
  ]);

  const patch: Partial<UserPreferences> = {
    photos: {
      ...useProfileStore.getState().preferences.photos,
      "full-body": imageUrls,
    },
  };

  if (skinSettled.status === "fulfilled" && skinSettled.value.data?.skinTone) {
    patch.skinTone = skinSettled.value.data.skinTone;
  }

  if (sizeSettled.status === "fulfilled" && sizeSettled.value.data) {
    const { clothingSize, pantSize } = sizeSettled.value.data;
    if (clothingSize) patch.clothingSize = clothingSize;
    if (pantSize) patch.pantSize = pantSize;
  }

  if (outfitSettled.status === "fulfilled" && outfitSettled.value.data) {
    const { vibes = [], customVibes = [], colors = [], textures = [] } =
      outfitSettled.value.data;
    const mergedVibes = Array.from(new Set([...vibes, ...customVibes]));
    if (mergedVibes.length) patch.styleVibes = mergedVibes;
    if (colors.length) patch.favoriteColors = colors;
    if (textures.length) patch.textures = textures;
  }

  const store = useProfileStore.getState();
  store.savePreferences(patch);
  store.markCompleted("ai");

  return patch;
}

/**
 * Formats `useProfileStore` preferences as a concise context block for
 * `style-chat` so StyleAI personalizes recommendations to skin tone, sizing,
 * vibes, colors, and fabrics.
 */
export function formatPhiaProfileContext(prefs: UserPreferences): string {
  const lines: string[] = [];
  if (prefs.skinTone) lines.push(`Skin Tone: ${prefs.skinTone}`);
  if (prefs.clothingSize) lines.push(`Clothing Size: ${prefs.clothingSize}`);
  if (prefs.pantSize) lines.push(`Pant Waist Size: ${prefs.pantSize}`);
  if (prefs.shoeSize) lines.push(`Shoe Size: US ${prefs.shoeSize}`);
  if (prefs.styleVibes.length) lines.push(`Style Vibes: ${prefs.styleVibes.join(", ")}`);
  if (prefs.favoriteColors.length) lines.push(`Favorite Colors: ${prefs.favoriteColors.join(", ")}`);
  if (prefs.textures.length) lines.push(`Preferred Fabrics: ${prefs.textures.join(", ")}`);
  if (prefs.brands.length) lines.push(`Favorite Brands: ${prefs.brands.join(", ")}`);
  if (prefs.patternsToAvoid.length) lines.push(`Avoid Patterns: ${prefs.patternsToAvoid.join(", ")}`);
  if (!lines.length) return "";
  return `\n\n<user_style_dna>\n${lines.join("\n")}\n</user_style_dna>`;
}
