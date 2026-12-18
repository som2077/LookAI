// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { jsonResponse, requireAuthAndRateLimit } from "../_shared/phia-vision.ts";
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

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "should-i-buy", 20);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};

    const title = isRequiredString(body.title ?? body.productUrl, "title");
    const brand = typeof body.brand === "string" ? body.brand : "";
    const priceUsd =
      typeof body.priceUsd === "number" && Number.isFinite(body.priceUsd)
        ? body.priceUsd
        : null;
    const isSecondhand = Boolean(body.isSecondhand);
    const category = typeof body.category === "string" ? body.category : "";
    const color = typeof body.color === "string" ? body.color : "";
    const wardrobeContext =
      typeof body.wardrobeSummary === "string" ? body.wardrobeSummary : "";
    const styleDna = typeof body.styleDna === "string" ? body.styleDna : "";
    const rawOffers = Array.isArray(body.comparedOffers) ? body.comparedOffers : [];
    const comparedOffers = rawOffers
      .filter((o: any) => isObject(o) && typeof o.priceUsd === "number" && Number.isFinite(o.priceUsd))
      .map((o: any) => ({
        store: String(o.store || "Store"),
        priceUsd: Number(o.priceUsd),
        isSecondhand: Boolean(o.isSecondhand),
      }))
      .sort((a: { priceUsd: number }, b: { priceUsd: number }) => a.priceUsd - b.priceUsd)
      .slice(0, 8);
    const bestOffer = comparedOffers[0] ?? null;

    const openAiKey =
      Deno.env.get("OPENAI_API_KEY") ||
      Deno.env.get("EXPO_PUBLIC_OPENAI_API_KEY");

    if (!openAiKey) {
      const base = priceUsd ?? bestOffer?.priceUsd ?? 120;
      const resaleOffers = comparedOffers.filter((o: { isSecondhand: boolean }) => o.isSecondhand);
      const resaleMin = resaleOffers.length > 0
        ? Math.round(resaleOffers[0].priceUsd)
        : Math.round(base * 0.45);
      const resaleMax = Math.round(base * 0.8);
      const bestSummary = bestOffer
        ? `Best price found: $${Math.round(bestOffer.priceUsd)} on ${bestOffer.store}${
            priceUsd && bestOffer.priceUsd < priceUsd
              ? ` (saves $${Math.round(priceUsd - bestOffer.priceUsd)})`
              : ""
          }.`
        : `Similar items typically range from $${resaleMin} secondhand to $${Math.round(base * 1.1)} new.`;

      return jsonResponse({
        verdict: isSecondhand || (bestOffer && priceUsd && bestOffer.priceUsd <= priceUsd * 0.75) ? "steal" : "typical",
        headline: bestOffer
          ? `Best price: $${Math.round(bestOffer.priceUsd)} on ${bestOffer.store}`
          : isSecondhand
            ? "Secondhand price looks strong"
            : priceUsd
              ? `$${Math.round(priceUsd)} is typical`
              : "Market range estimated",
        summary: bestSummary,
        estimatedNewUsd: Math.round(base * 1.05),
        resaleMinUsd: resaleMin,
        resaleMaxUsd: resaleMax,
        resaleRetention: "medium",
        couponHint: null,
        coupons: [],
        wardrobeInsight: wardrobeContext
          ? "Checked against your existing LookAI wardrobe."
          : "Add wardrobe items to check outfit compatibility.",
        recommendation: bestOffer
          ? `Grab the $${Math.round(bestOffer.priceUsd)} offer on ${bestOffer.store} for the best value.`
          : isSecondhand
            ? "Strong resale savings compared to retail."
            : "Compare secondhand options before paying full retail.",
      });
    }

    const offersBlock = comparedOffers.length > 0
      ? `- Live Store Offers Found (lowest first): ${comparedOffers
          .map((o: { store: string; priceUsd: number; isSecondhand: boolean }) => `${o.store} $${o.priceUsd} (${o.isSecondhand ? "Secondhand" : "New"})`)
          .join(", ")}`
      : "";

    const prompt = `You are Phia's "Should I Buy This?" fashion market analyst.
Analyze this item and return JSON ONLY:
- Item: ${title}
- Brand: ${brand || "Unknown"}
- Listed Price USD: ${priceUsd ?? "Unknown"}
- Condition: ${isSecondhand ? "Secondhand" : "New"}
- Category: ${category || "Fashion"}
- Color: ${color || "Unknown"}
${offersBlock}
${styleDna ? `- User Style DNA: ${styleDna}` : ""}
${wardrobeContext ? `- User Wardrobe Summary: ${wardrobeContext}` : ""}

Respond with valid JSON ONLY matching:
{
  "verdict": "steal" | "fair" | "typical" | "overpriced",
  "headline": string,
  "summary": string,
  "estimatedNewUsd": number,
  "resaleMinUsd": number,
  "resaleMaxUsd": number,
  "resaleRetention": "high" | "medium" | "low",
  "wardrobeInsight": string,
  "recommendation": string
}`;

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
          temperature: 0.2,
          max_tokens: 400,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      },
      { timeoutMs: 25_000, retries: 1, backoffMs: 500 },
    );

    if (!res.ok) {
      throw new Error(`OpenAI error: ${res.status}`);
    }

    const data = await res.json();
    const content = String(data?.choices?.[0]?.message?.content ?? "{}");
    const parsed = JSON.parse(content);
    return jsonResponse({
      ...parsed,
      couponHint: null,
      coupons: [],
    });
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
