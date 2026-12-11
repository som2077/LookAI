// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { jsonResponse, requireAuthAndRateLimit } from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { isObject, readJsonBody, validationErrorResponse } from "../_shared/validate.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface NormalizedProduct {
  id: string;
  name: string;
  brand: string;
  priceUsd: number | null;
  originalPriceUsd: number | null;
  imageUrl: string | null;
  productUrl: string;
  sourceDisplayName: string;
  isSecondhand: boolean;
  onSale: boolean;
  isBestDeal: boolean;
  color: string | null;
  sizeDisplayName: string | null;
}

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "shopping-search", 30);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};
    const query = typeof body.query === "string" ? body.query.trim() : "";

    if (!query) {
      return jsonResponse({ items: [], source: "empty" });
    }

    // Attempt to fetch Phia's public search page metadata / embedded product payloads
    // when available, without scraping authenticated state.
    const searchUrl = `https://phia.com/search/${encodeURIComponent(query)}`;
    const items: NormalizedProduct[] = [];

    try {
      const res = await fetchWithTimeout(
        searchUrl,
        {
          method: "GET",
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; LookAI/1.0)",
            Accept: "text/html,application/xhtml+xml",
          },
        },
        { timeoutMs: 8000, retries: 0 },
      );

      if (res.ok) {
        const html = await res.text();
        // Extract Next.js flight/product links if present
        const linkRegex =
          /href="(\/products\/[^"]+?\?image_url=([^"&]+)[^"]*?brand=([^"&]+)[^"]*?product_name=([^"&]+)[^"]*?link=([^"&]+)[^"]*)"/g;
        let match: RegExpExecArray | null;
        const seen = new Set<string>();
        while ((match = linkRegex.exec(html)) !== null && items.length < 24) {
          const fullHref = match[1].replace(/&amp;/g, "&");
          const params = new URLSearchParams(fullHref.split("?")[1] || "");
          const name = params.get("product_name") || "Fashion Item";
          const brand = params.get("brand") || "Designer";
          const imageUrl = params.get("image_url");
          const productUrl = params.get("link") || `https://phia.com${fullHref}`;
          const sourceDisplayName =
            params.get("sourceDisplayName") ||
            params.get("secondhandRetailerId") ||
            "Retail";
          const productId = params.get("productId") || fullHref;
          if (seen.has(productId)) continue;
          seen.add(productId);

          const lowerSource = sourceDisplayName.toLowerCase();
          const isSecondhand = [
            "ebay",
            "poshmark",
            "therealreal",
            "vestiaire",
            "depop",
            "thredup",
            "grailed",
            "mercari",
          ].some((s) => lowerSource.includes(s));

          items.push({
            id: productId,
            name,
            brand,
            priceUsd: null,
            originalPriceUsd: null,
            imageUrl,
            productUrl,
            sourceDisplayName,
            isSecondhand,
            onSale: false,
            isBestDeal: false,
            color: null,
            sizeDisplayName: null,
          });
        }
      }
    } catch {
      // Non-fatal: client merges with local catalog and AI fallback
    }

    return jsonResponse({
      items,
      phiaSearchUrl: searchUrl,
      source: items.length > 0 ? "phia-live" : "fallback",
    });
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
