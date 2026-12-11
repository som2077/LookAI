import { supabase } from "@/shared/supabase/client";
import { trackAiUsage } from "@/shared/telemetry/ai-usage";
import * as FileSystem from "expo-file-system";
import {
  identificationResponseSchema,
  type IdentificationResponse,
} from "../model/thrift-schema";

const FALLBACK_PROMPT = `Act as an expert vintage clothing authenticator and thrift scout.
Analyze the clothing item at the CENTER of this image (scan logos, buttons, zippers, rivets, cut, silhouette, and neck tags).
Respond with valid JSON ONLY:
{
  "identified": boolean,
  "category": string,
  "subcategory": string,
  "color": string,
  "pattern": string,
  "material": string | null,
  "style": string,
  "brand": string,
  "productName": string | null,
  "confidence": {
    "brand": "high" | "medium" | "low" | "none",
    "material": "high" | "medium" | "low" | "none"
  },
  "reasoning": string
}`;

async function toImagePayload(imageUri: string): Promise<string> {
  if (!imageUri) {
    throw new Error("No image URI provided");
  }
  if (
    imageUri.startsWith("http://") ||
    imageUri.startsWith("https://") ||
    imageUri.startsWith("data:")
  ) {
    return imageUri;
  }

  try {
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: "base64",
    });
    if (base64) {
      const mimeType = imageUri.toLowerCase().endsWith(".png")
        ? "image/png"
        : "image/jpeg";
      return `data:${mimeType};base64,${base64}`;
    }
  } catch (err) {
    console.warn("[identify-thrift] FileSystem read failed, trying fetch:", err);
  }

  const res = await fetch(imageUri);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function parseJsonFromContent(raw: unknown): IdentificationResponse {
  if (raw && typeof raw === "object" && "identified" in raw) {
    return identificationResponseSchema.parse(raw);
  }
  const text = typeof raw === "string" ? raw : JSON.stringify(raw ?? {});
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Could not parse JSON from identification response");
  }
  return identificationResponseSchema.parse(JSON.parse(match[0]));
}

/**
 * Identifies a thrift / retail clothing item using LookAI's `identify-thrift-item`
 * Supabase Edge Function, falling back to `openai-proxy` (`gpt-4o`) if needed.
 */
export async function identifyThriftItem(
  imageUri: string,
): Promise<IdentificationResponse> {
  const imagePayload = await toImagePayload(imageUri);

  // Primary: dedicated Edge Function (keeps prompt & keys server-side)
  const { data, error } = await supabase.functions.invoke("identify-thrift-item", {
    body: { imageUrl: imagePayload },
  });

  if (!error && data && !(data as Record<string, unknown>).error) {
    const parsed = parseJsonFromContent(data);
    trackAiUsage("cloth_scan", { model: "gpt-4o", mode: "thrift" });
    return parsed;
  }

  // Fallback: LookAI's existing `openai-proxy` Edge Function
  const proxyRes = await supabase.functions.invoke("openai-proxy", {
    body: {
      model: "gpt-4o",
      body: {
        temperature: 0.1,
        max_tokens: 500,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: FALLBACK_PROMPT },
              {
                type: "image_url",
                image_url: { url: imagePayload, detail: "high" },
              },
            ],
          },
        ],
      },
    },
  });

  if (proxyRes.error) {
    throw new Error(proxyRes.error.message || "Unable to identify clothing item");
  }

  const content = proxyRes.data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No identification content returned");
  }

  const parsed = parseJsonFromContent(content);
  trackAiUsage("cloth_scan", { model: "gpt-4o", mode: "thrift" });
  return parsed;
}
