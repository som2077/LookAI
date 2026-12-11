// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { jsonResponse, requireAuthAndRateLimit } from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import {
  ValidationError,
  isObject,
  isRequiredString,
  readJsonBody,
  validationErrorResponse,
} from "../_shared/validate.ts";

// @ts-ignore: Deno global
declare const Deno: any;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function decodeBase64Url(input: string): string {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    return atob(padded);
  } catch {
    return "";
  }
}

function extractGmailBody(payload: any): string {
  if (!payload) return "";
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  for (const part of payload.parts ?? []) {
    if (part.mimeType === "text/plain" && part.body?.data) {
      return decodeBase64Url(part.body.data);
    }
    if (part.parts) {
      const nested = extractGmailBody(part);
      if (nested) return nested;
    }
  }
  return "";
}

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "gmail-receipt-sync", 10);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};
    const gmailAccessToken = isRequiredString(
      body.gmailAccessToken,
      "gmailAccessToken",
    );

    const listRes = await fetchWithTimeout(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages?q=" +
        encodeURIComponent("(order OR receipt OR shipped) category:purchases") +
        "&maxResults=6",
      {
        headers: { Authorization: `Bearer ${gmailAccessToken}` },
      },
      { timeoutMs: 15_000 },
    );

    if (!listRes.ok) {
      const errText = await listRes.text();
      throw new ValidationError(
        "gmailAccessToken",
        `Gmail API error (${listRes.status}): ${errText.slice(0, 160)}`,
      );
    }

    const listJson = await listRes.json();
    const messageIds: string[] = (listJson.messages ?? []).map((m: any) =>
      String(m.id),
    );

    if (messageIds.length === 0) {
      return jsonResponse({ merchant: null, orderDate: null, items: [] });
    }

    const snippets: string[] = [];
    for (const id of messageIds.slice(0, 5)) {
      const msgRes = await fetchWithTimeout(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=full`,
        { headers: { Authorization: `Bearer ${gmailAccessToken}` } },
        { timeoutMs: 10_000 },
      );
      if (!msgRes.ok) continue;
      const msgJson = await msgRes.json();
      const headers = msgJson.payload?.headers ?? [];
      const subject =
        headers.find((h: any) => h.name === "Subject")?.value ?? "";
      const from = headers.find((h: any) => h.name === "From")?.value ?? "";
      const bodyText = extractGmailBody(msgJson.payload).slice(0, 1200);
      snippets.push(
        `From: ${from}\nSubject: ${subject}\n${bodyText || msgJson.snippet || ""}`,
      );
    }

    const combinedText = snippets.join("\n---\n").slice(0, 6000);
    const openAiKey =
      Deno.env.get("OPENAI_API_KEY") ||
      Deno.env.get("EXPO_PUBLIC_OPENAI_API_KEY");

    if (!openAiKey) {
      return jsonResponse({
        merchant: "Gmail Orders",
        orderDate: null,
        items: [],
        rawText: combinedText,
      });
    }

    const aiRes = await fetchWithTimeout(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          max_tokens: 900,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "user",
              content: `Extract all clothing, footwear, bag, and accessory items from these Gmail order confirmations as JSON { "merchant": string | null, "orderDate": string | null, "items": [{ "name": string, "brand": string, "category": "Top" | "Bottom" | "One-Piece" | "Outerwear" | "Footwear" | "Accessories" | "Other", "subCategory": string, "color": string, "material": string | null, "size": string | null, "priceUsd": number | null, "occasion": string[], "season": string[] }] }:\n\n${combinedText}`,
            },
          ],
        }),
      },
      { timeoutMs: 25_000 },
    );

    if (!aiRes.ok) {
      throw new Error(`OpenAI error (${aiRes.status})`);
    }
    const aiJson = await aiRes.json();
    const content = String(aiJson?.choices?.[0]?.message?.content ?? "{}");
    return jsonResponse(JSON.parse(content));
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
