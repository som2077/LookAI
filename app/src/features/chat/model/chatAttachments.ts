import type { ClothAnalysisResult } from "@/features/wardrobe/api/saveClothToWardrobe";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as FileSystem from "expo-file-system/legacy";

export interface AttachedGarment {
  id?: string;
  name: string;
  category: string;
  subCategory?: string;
  color?: string;
  material?: string;
  brand?: string;
  fit?: string;
  imageUrl: string;
  source: "wardrobe" | "camera" | "gallery";
  analysisResult?: ClothAnalysisResult;
}

export interface AttachedPerson {
  imageUrl: string;
  source: "profile" | "camera" | "gallery";
}

const CONTEXT_TAG_REGEX = /\n*<attached_context>[\s\S]*?<\/attached_context>\s*/g;

/**
 * Uploads a local image URI to the `try-on-uploads` bucket via base64
 * (avoids React Native fetch Blob issues) and returns its public HTTPS URL.
 */
export async function uploadChatImageToSupabase(
  supabase: SupabaseClient,
  uri: string,
  folder: "person" | "garment",
): Promise<string> {
  if (uri.startsWith("http://") || uri.startsWith("https://")) {
    return uri;
  }
  const safeTail = (uri.split("/").pop() || "photo.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${folder}/${Date.now()}_${safeTail}`;
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: "base64",
  });
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const { error } = await supabase.storage
    .from("try-on-uploads")
    .upload(filePath, bytes.buffer, {
      contentType: "image/jpeg",
    });

  if (error) throw error;

  const { data } = supabase.storage.from("try-on-uploads").getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Analyzes a cloth photo via `analyze-cloth-item` (and falls back to direct
 * Supabase upload if needed) so Style Chat knows its category, color, fabric,
 * and public URL before sending to the AI agent.
 */
export async function analyzeAndUploadCloth(
  supabase: SupabaseClient,
  localUri: string,
  source: "camera" | "gallery",
): Promise<AttachedGarment> {
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: "base64",
  });

  let analysisResult: ClothAnalysisResult | undefined;
  let imageUrl = "";

  try {
    const { data, error } = await supabase.functions.invoke("analyze-cloth-item", {
      body: { base64Image: base64 },
    });
    if (!error && data?.success) {
      analysisResult = data as ClothAnalysisResult;
      imageUrl = data.bg_removed_url || data.original_url || "";
    }
  } catch (err) {
    console.warn("[analyzeAndUploadCloth] edge analysis fallback:", err);
  }

  if (!imageUrl) {
    imageUrl = await uploadChatImageToSupabase(supabase, localUri, "garment");
  }

  const f = analysisResult?.form_fields;
  const fallbackName =
    f?.name ||
    [f?.color, f?.subCategory || f?.clothType || f?.category]
      .filter(Boolean)
      .join(" ") ||
    "Uploaded Cloth";

  return {
    name: fallbackName,
    category: f?.category || "Top",
    subCategory: f?.subCategory || f?.clothType,
    color: f?.color,
    material: f?.material,
    brand: f?.brand,
    fit: f?.fit,
    imageUrl,
    source,
    analysisResult,
  };
}

/** Converts a wardrobe store item into a chat garment attachment. */
export function garmentFromWardrobeItem(item: UserClothingItem): AttachedGarment {
  return {
    id: item.id,
    name: item.customName || item.subCategory || item.category || "Cloth",
    category: item.category || "Top",
    subCategory: item.subCategory,
    color: item.primaryColor,
    material: item.fabricGuess,
    brand: item.brand,
    fit: item.fit,
    imageUrl: item.imageUrl || item.originalImageUrl || "",
    source: "wardrobe",
  };
}

/** Maps LookAI wardrobe category strings into `virtual-try-on` category enum. */
export function toTryOnCategory(
  category?: string,
): "tops" | "bottoms" | "footwear" {
  const c = (category || "").toLowerCase();
  if (
    c.includes("bottom") ||
    c.includes("pant") ||
    c.includes("jean") ||
    c.includes("trouser") ||
    c.includes("short") ||
    c.includes("skirt")
  ) {
    return "bottoms";
  }
  if (
    c.includes("shoe") ||
    c.includes("foot") ||
    c.includes("sneaker") ||
    c.includes("boot") ||
    c.includes("loafer")
  ) {
    return "footwear";
  }
  return "tops";
}

/**
 * Formats attached garment/person metadata into a compact hidden context block
 * appended to the outgoing user message so the AI agent can reference exact URLs/IDs.
 */
export function appendAgentContextBlock(
  userText: string,
  garment: AttachedGarment | null,
  person: AttachedPerson | null,
): string {
  const parts: string[] = [];
  if (garment) {
    parts.push(
      `attached_garment: name="${garment.name}"; category="${garment.category}";` +
        (garment.id ? ` wardrobe_id="${garment.id}";` : "") +
        (garment.color ? ` color="${garment.color}";` : "") +
        (garment.material ? ` material="${garment.material}";` : "") +
        (garment.brand ? ` brand="${garment.brand}";` : "") +
        (garment.fit ? ` fit="${garment.fit}";` : "") +
        ` source="${garment.source}"; image_url="${garment.imageUrl}"`,
    );
  }
  if (person) {
    parts.push(
      `attached_person_photo: source="${person.source}"; person_image_url="${person.imageUrl}"`,
    );
  }
  if (parts.length === 0) return userText;
  return `${userText.trim()}\n\n<attached_context>\n${parts.join("\n")}\n</attached_context>`;
}

/** Removes hidden `<attached_context>` tags when rendering user message bubbles. */
export function stripAgentContextBlock(text: string): string {
  return text.replace(CONTEXT_TAG_REGEX, "").trim();
}
