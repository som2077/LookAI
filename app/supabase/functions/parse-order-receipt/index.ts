// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  jsonResponse,
  requireAuthAndRateLimit,
  runPhiaVisionPrompt,
} from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import {
  ValidationError,
  isObject,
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

const RECEIPT_PROMPT = `Extract all clothing, footwear, bag, and accessory items purchased from this order confirmation receipt or email screenshot.
Ignore shipping fees, taxes, totals, and non-wearable items.

Respond with valid JSON ONLY:
{
  "merchant": string | null,
  "orderDate": string | null,
  "items": [
    {
      "name": string,
      "brand": string,
      "category": "Top" | "Bottom" | "One-Piece" | "Outerwear" | "Footwear" | "Accessories" | "Other",
      "subCategory": string,
      "color": string,
      "material": string | null,
      "size": string | null,
      "priceUsd": number | null,
      "occasion": string[],
      "season": string[]
    }
  ]
}`;

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "parse-order-receipt", 15);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};
    const imageInput =
      typeof (body.imageUrl ?? body.base64Image) === "string"
        ? String(body.imageUrl ?? body.base64Image).trim()
        : "";
    const receiptText =
      typeof body.receiptText === "string" ? body.receiptText.trim() : "";

    if (!imageInput && !receiptText) {
      throw new ValidationError(
        "receiptText",
        "Provide either imageUrl/base64Image or receiptText",
      );
    }

    const openAiKey =
      Deno.env.get("OPENAI_API_KEY") ||
      Deno.env.get("EXPO_PUBLIC_OPENAI_API_KEY");

    let content = "";

    if (openAiKey) {
      const userContent: unknown[] = [
        {
          type: "text",
          text: receiptText
            ? `${RECEIPT_PROMPT}\n\nOrder receipt text:\n${receiptText.slice(0, 6000)}`
            : RECEIPT_PROMPT,
        },
      ];

      if (imageInput) {
        const dataUrl =
          imageInput.startsWith("http://") ||
          imageInput.startsWith("https://") ||
          imageInput.startsWith("data:")
            ? imageInput
            : `data:image/jpeg;base64,${imageInput}`;
        userContent.push({
          type: "image_url",
          image_url: { url: dataUrl, detail: "high" },
        });
      }

      const res = await fetchWithTimeout(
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
            messages: [{ role: "user", content: userContent }],
          }),
        },
        { timeoutMs: 30_000, retries: 1, backoffMs: 500 },
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${errText}`);
      }
      const data = await res.json();
      content = String(data?.choices?.[0]?.message?.content ?? "").trim();
    } else if (imageInput) {
      const dataUrl =
        imageInput.startsWith("http://") ||
        imageInput.startsWith("https://") ||
        imageInput.startsWith("data:")
          ? imageInput
          : `data:image/jpeg;base64,${imageInput}`;
      content = await runPhiaVisionPrompt([dataUrl], RECEIPT_PROMPT, 900);
    } else {
      throw new Error("Missing OPENAI_API_KEY for text receipt parsing");
    }

    const match = content.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("Could not parse JSON from receipt model");
    }
    return jsonResponse(JSON.parse(match[0]));
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
