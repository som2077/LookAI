import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { completeOAuthFromUrl, parseOAuthCallbackParams } from "@/shared/auth/oauth";
import { supabase } from "@/shared/supabase/client";
import { makeRedirectUri } from "expo-auth-session";
import * as FileSystem from "expo-file-system";
import * as WebBrowser from "expo-web-browser";
import { z } from "zod";

export const parsedReceiptItemSchema = z.object({
  name: z.string(),
  brand: z.string().default("Unknown"),
  category: z.string().default("Top"),
  subCategory: z.string().default("Clothing"),
  color: z.string().default("Black"),
  material: z.string().nullable().default(null),
  size: z.string().nullable().default(null),
  priceUsd: z.number().nullable().default(null),
  occasion: z.array(z.string()).default(["Casual"]),
  season: z.array(z.string()).default(["All Season"]),
});

export const parsedReceiptSchema = z.object({
  merchant: z.string().nullable().default(null),
  orderDate: z.string().nullable().default(null),
  items: z.array(parsedReceiptItemSchema).default([]),
});

export type ParsedReceiptItem = z.infer<typeof parsedReceiptItemSchema>;
export type ParsedReceiptResult = z.infer<typeof parsedReceiptSchema>;

async function imageUriToDataUrl(uri: string): Promise<string> {
  if (uri.startsWith("http://") || uri.startsWith("https://") || uri.startsWith("data:")) {
    return uri;
  }
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: "base64",
  });
  const mimeType = uri.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mimeType};base64,${base64}`;
}

function heuristicParseReceiptText(text: string): ParsedReceiptResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3 && !/^(subtotal|shipping|tax|total|order #)/i.test(l));

  const items: ParsedReceiptItem[] = [];
  for (const line of lines) {
    if (/shirt|tee|jeans|pant|trouser|jacket|coat|hoodie|sweater|dress|skirt|shoe|boot|sneaker|bag|cap|hat|shorts/i.test(line)) {
      const priceMatch = line.match(/\$([0-9]+(?:\.[0-9]{1,2})?)/);
      const cleanName = line.replace(/\$[0-9.,]+/g, "").trim();
      const lower = cleanName.toLowerCase();
      let category = "Top";
      if (/jean|pant|trouser|skirt|shorts/.test(lower)) category = "Bottom";
      else if (/jacket|coat|blazer/.test(lower)) category = "Outerwear";
      else if (/shoe|boot|sneaker|heel|loafer/.test(lower)) category = "Footwear";
      else if (/dress|jumpsuit/.test(lower)) category = "One-Piece";
      else if (/bag|cap|hat|belt|sunglass/.test(lower)) category = "Accessories";

      items.push({
        name: cleanName.slice(0, 60),
        brand: "Imported Order",
        category,
        subCategory: cleanName.split(" ").slice(-1)[0] || category,
        color: "Neutral",
        material: null,
        size: null,
        priceUsd: priceMatch ? Number.parseFloat(priceMatch[1]) : null,
        occasion: ["Casual"],
        season: ["All Season"],
      });
    }
  }

  return {
    merchant: null,
    orderDate: null,
    items,
  };
}

export async function parseOrderReceipt(input: {
  imageUri?: string;
  receiptText?: string;
}): Promise<ParsedReceiptResult> {
  const payload: Record<string, string> = {};
  if (input.imageUri) {
    payload.imageUrl = await imageUriToDataUrl(input.imageUri);
  }
  if (input.receiptText?.trim()) {
    payload.receiptText = input.receiptText.trim();
  }

  if (!payload.imageUrl && !payload.receiptText) {
    throw new Error("Provide a receipt screenshot or paste order text.");
  }

  try {
    const { data, error } = await supabase.functions.invoke("parse-order-receipt", {
      body: payload,
    });
    if (!error && data && !(data as Record<string, unknown>).error) {
      return parsedReceiptSchema.parse(data);
    }
  } catch {
    // Fall back to openai-proxy or heuristic parsing below
  }

  if (payload.receiptText) {
    try {
      const proxyRes = await supabase.functions.invoke("openai-proxy", {
        body: {
          model: "gpt-4o-mini",
          body: {
            temperature: 0.1,
            max_tokens: 800,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "user",
                content: `Extract purchased clothing/footwear/accessory items as JSON { "merchant": string|null, "orderDate": string|null, "items": [{ "name": string, "brand": string, "category": "Top"|"Bottom"|"One-Piece"|"Outerwear"|"Footwear"|"Accessories"|"Other", "subCategory": string, "color": string, "material": string|null, "size": string|null, "priceUsd": number|null, "occasion": string[], "season": string[] }] } from:\n${payload.receiptText.slice(0, 5000)}`,
              },
            ],
          },
        },
      });
      const content = proxyRes.data?.choices?.[0]?.message?.content;
      if (content) {
        return parsedReceiptSchema.parse(JSON.parse(content));
      }
    } catch {
      // Fall back to deterministic line parser
    }
    return heuristicParseReceiptText(payload.receiptText);
  }

  throw new Error("Unable to parse order screenshot. Please try again.");
}

export async function importReceiptItemsToWardrobe(
  items: ParsedReceiptItem[],
  merchant?: string | null,
): Promise<number> {
  const addItem = useUserWardrobeStore.getState().addItem;
  let added = 0;
  for (const item of items) {
    await addItem({
      customName: item.name,
      brand: item.brand || merchant || undefined,
      category: item.category,
      subCategory: item.subCategory,
      primaryColor: item.color,
      fabricGuess: item.material ?? undefined,
      occasion: item.occasion,
      season: item.season,
      source: "manual",
      notes: merchant
        ? `Imported from ${merchant} order${item.priceUsd ? ` ($${item.priceUsd})` : ""}`
        : "Imported from order receipt",
    });
    added++;
  }
  return added;
}

/**
 * Initiates Google OAuth with read-only Gmail scope (`gmail.readonly`) and
 * scans recent purchase confirmation emails via `gmail-receipt-sync`.
 */
export async function syncGmailOrders(): Promise<ParsedReceiptResult> {
  const redirectTo = makeRedirectUri({ path: "auth/callback" });
  const { data: oauthData, error: oauthErr } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      scopes: "https://www.googleapis.com/auth/gmail.readonly",
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (oauthErr || !oauthData?.url) {
    throw new Error(oauthErr?.message || "Unable to start Google Gmail OAuth.");
  }

  const authRes = await WebBrowser.openAuthSessionAsync(oauthData.url, redirectTo);
  if (authRes.type !== "success" || !authRes.url) {
    throw new Error("Gmail connection was cancelled.");
  }

  const callbackParams = parseOAuthCallbackParams(authRes.url);
  const completed = await completeOAuthFromUrl(authRes.url);
  if (!completed.ok) {
    throw new Error(completed.error || "Failed to complete Google Gmail authorization.");
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const gmailAccessToken =
    callbackParams.provider_token || sessionData.session?.provider_token;

  if (!gmailAccessToken) {
    throw new Error(
      "Google did not return a Gmail access token. Ensure Google OAuth gmail.readonly scope is enabled in Supabase.",
    );
  }

  const { data, error } = await supabase.functions.invoke("gmail-receipt-sync", {
    body: { gmailAccessToken },
  });

  if (error || !data || (data as Record<string, unknown>).error) {
    const errMsg =
      (data as Record<string, unknown> | null)?.error ??
      error?.message ??
      "Failed to scan Gmail order confirmations.";
    throw new Error(String(errMsg));
  }

  return parsedReceiptSchema.parse(data);
}
