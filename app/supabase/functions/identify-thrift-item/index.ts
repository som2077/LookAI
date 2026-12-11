// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  jsonResponse,
  requireAuthAndRateLimit,
  runPhiaVisionPrompt,
} from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import {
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

const IDENTIFICATION_PROMPT = `Act as an expert vintage clothing authenticator and thrift scout.
Analyze the image provided.

CRITICAL BRAND ANALYSIS:
1. Scan for visible logos or emblems.
2. If no logo is visible, examine buttons, zippers, and rivets for engraved text.
3. Look at the cut and silhouette (e.g., specific vintage Levi's silhouettes).
4. Inspect the neck tag if visible.

If the brand is not explicitly visible, provide your Best Professional Guess based on design language, and reflect this in the confidence score.

Identify the clothing item at the CENTER of this image. Focus on whatever is in the middle/focal point of the photo.
If you CANNOT identify a clothing item (blurry, no clothing visible, unclear subject), set "identified" to false and explain why in "reasoning".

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

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "identify-thrift-item", 15);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};
    const imageInput = isRequiredString(
      body.imageUrl ?? body.base64Image,
      "imageUrl",
    );

    const dataUrl =
      imageInput.startsWith("http://") ||
      imageInput.startsWith("https://") ||
      imageInput.startsWith("data:")
        ? imageInput
        : `data:image/jpeg;base64,${imageInput.trim()}`;

    const openAiKey =
      Deno.env.get("OPENAI_API_KEY") ||
      Deno.env.get("EXPO_PUBLIC_OPENAI_API_KEY");

    let content = "";

    if (openAiKey) {
      const res = await fetchWithTimeout(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o",
            temperature: 0.1,
            max_tokens: 500,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: IDENTIFICATION_PROMPT },
                  {
                    type: "image_url",
                    image_url: { url: dataUrl, detail: "high" },
                  },
                ],
              },
            ],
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
    } else {
      content = await runPhiaVisionPrompt([dataUrl], IDENTIFICATION_PROMPT, 500);
    }

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse JSON from identification model");
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return jsonResponse(parsed);
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
