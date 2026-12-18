// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { jsonResponse, requireAuthAndRateLimit } from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { isObject, readJsonBody, validationErrorResponse } from "../_shared/validate.ts";

// @ts-ignore: Deno global
declare const Deno: any;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SECONDHAND_HOSTS = [
  "ebay",
  "poshmark",
  "therealreal",
  "vestiaire",
  "depop",
  "thredup",
  "grailed",
  "mercari",
  "vinted",
];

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

function isSecondhandMerchant(nameOrUrl: string): boolean {
  const lower = nameOrUrl.toLowerCase();
  return SECONDHAND_HOSTS.some((s) => lower.includes(s));
}

function parsePriceValue(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/,/g, "");
  const match = cleaned.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number.parseFloat(match[1]);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function isSafePublicHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.endsWith(".local") ||
      /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function extractMetaContent(html: string, attrName: string, attrVal: string): string | null {
  const re1 = new RegExp(
    `<meta[^>]+${attrName}=["']${attrVal}["'][^>]+content=["']([^"']+)["']`,
    "i",
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${attrVal}["']`,
    "i",
  );
  const match = html.match(re1) || html.match(re2);
  return match ? decodeHtmlEntities(match[1]) : null;
}

async function resolveProductPageMetadata(rawUrl: string): Promise<NormalizedProduct | null> {
  const safeUrl = isSafePublicHttpUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const res = await fetchWithTimeout(
      safeUrl.toString(),
      {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; LookAI/1.0)",
          Accept: "text/html,application/xhtml+xml",
        },
      },
      { timeoutMs: 6500, retries: 0 },
    );
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 200_000);

    const ogTitle =
      extractMetaContent(html, "property", "og:title") ||
      extractMetaContent(html, "name", "twitter:title");
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = ogTitle || (titleTagMatch ? decodeHtmlEntities(titleTagMatch[1]) : "");

    const imageUrl =
      extractMetaContent(html, "property", "og:image") ||
      extractMetaContent(html, "name", "twitter:image");
    const hostLabel = safeUrl.hostname.replace(/^www\./, "").split(".")[0] || "Shop";
    const siteName =
      extractMetaContent(html, "property", "product:brand") ||
      extractMetaContent(html, "property", "og:site_name") ||
      hostLabel.charAt(0).toUpperCase() + hostLabel.slice(1);

    const metaPrice =
      extractMetaContent(html, "property", "product:price:amount") ||
      extractMetaContent(html, "property", "og:price:amount") ||
      extractMetaContent(html, "itemprop", "price");
    const jsonLdPrice = html.match(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]{1,2})?)"?/i)?.[1];
    const priceUsd = parsePriceValue(metaPrice || jsonLdPrice);

    if (!title && !imageUrl && priceUsd === null) return null;

    return {
      id: `url-${Date.now()}`,
      name: (title || "Fashion Item").slice(0, 140),
      brand: siteName.slice(0, 60),
      priceUsd,
      originalPriceUsd: null,
      imageUrl: imageUrl && imageUrl.startsWith("http") ? imageUrl : null,
      productUrl: safeUrl.toString(),
      sourceDisplayName: siteName,
      isSecondhand: isSecondhandMerchant(`${siteName} ${safeUrl.hostname}`),
      onSale: false,
      isBestDeal: false,
      color: null,
      sizeDisplayName: null,
    };
  } catch {
    return null;
  }
}

async function searchViaSerpApi(query: string, apiKey: string): Promise<NormalizedProduct[]> {
  // The app's product schema stores USD prices, so request US listings.
  const endpoint = `https://serpapi.com/search.json?engine=google_shopping&gl=us&hl=en&q=${encodeURIComponent(query)}&api_key=${encodeURIComponent(apiKey)}&num=20`;
  const res = await fetchWithTimeout(endpoint, { method: "GET" }, { timeoutMs: 9000, retries: 0 });
  if (!res.ok) return [];
  const json = await res.json();
  const rows = Array.isArray(json?.shopping_results) ? json.shopping_results : [];
  return rows.slice(0, 24).map((r: any, idx: number) => {
    const source = String(r?.source || "Store");
    const url = String(r?.product_link || r?.link || `https://phia.com/search/${encodeURIComponent(query)}`);
    const priceUsd = parsePriceValue(r?.extracted_price ?? r?.price);
    const oldPrice = parsePriceValue(r?.extracted_old_price ?? r?.old_price);
    return {
      id: String(r?.product_id || `serp-${idx}`),
      name: String(r?.title || query),
      brand: source,
      priceUsd,
      originalPriceUsd: oldPrice && priceUsd && oldPrice > priceUsd ? oldPrice : null,
      imageUrl: typeof r?.thumbnail === "string" ? r.thumbnail : null,
      productUrl: url,
      sourceDisplayName: source,
      isSecondhand: isSecondhandMerchant(`${source} ${url} ${String(r?.second_hand_condition ?? "")}`),
      onSale: Boolean(oldPrice && priceUsd && oldPrice > priceUsd),
      isBestDeal: false,
      color: null,
      sizeDisplayName: null,
    };
  });
}

async function searchViaGoogleLens(imageUrl: string, apiKey: string): Promise<NormalizedProduct[]> {
  const safe = isSafePublicHttpUrl(imageUrl);
  if (!safe) return [];
  const endpoint = `https://serpapi.com/search.json?engine=google_lens&url=${encodeURIComponent(safe.toString())}&api_key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(endpoint, { method: "GET" }, { timeoutMs: 9000, retries: 0 });
  if (!res.ok) return [];
  const json = await res.json();
  const matches = Array.isArray(json?.visual_matches) ? json.visual_matches : [];
  return matches.slice(0, 16).map((m: any, idx: number) => {
    const source = String(m?.source || "Store");
    const url = String(m?.link || "");
    const priceUsd = parsePriceValue(m?.price?.extracted_value ?? m?.price?.value ?? m?.price);
    return {
      id: `lens-${idx}-${String(m?.position ?? idx)}`,
      name: String(m?.title || "Visual Match"),
      brand: source,
      priceUsd,
      originalPriceUsd: null,
      imageUrl: typeof m?.thumbnail === "string" ? m.thumbnail : null,
      productUrl: url,
      sourceDisplayName: source,
      isSecondhand: isSecondhandMerchant(`${source} ${url}`),
      onSale: false,
      isBestDeal: false,
      color: null,
      sizeDisplayName: null,
    };
  }).filter((p: NormalizedProduct) => Boolean(p.productUrl));
}

async function searchViaSerper(query: string, apiKey: string): Promise<NormalizedProduct[]> {
  const res = await fetchWithTimeout(
    "https://google.serper.dev/shopping",
    {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 20, gl: "us", hl: "en" }),
    },
    { timeoutMs: 9000, retries: 0 },
  );
  if (!res.ok) return [];
  const json = await res.json();
  const rows = Array.isArray(json?.shopping) ? json.shopping : [];
  return rows.slice(0, 24).map((r: any, idx: number) => {
    const source = String(r?.source || "Store");
    const url = String(r?.link || `https://phia.com/search/${encodeURIComponent(query)}`);
    const priceUsd = parsePriceValue(r?.price);
    return {
      id: String(r?.productId || `serper-${idx}`),
      name: String(r?.title || query),
      brand: source,
      priceUsd,
      originalPriceUsd: null,
      imageUrl: typeof r?.imageUrl === "string" ? r.imageUrl : null,
      productUrl: url,
      sourceDisplayName: source,
      isSecondhand: isSecondhandMerchant(`${source} ${url}`),
      onSale: false,
      isBestDeal: false,
      color: null,
      sizeDisplayName: null,
    };
  });
}

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "shopping-search", 30);
  if (guard) return guard;

  try {
    const rawBody = await readJsonBody(req);
    const body = isObject(rawBody) ? rawBody : {};
    const productUrlInput = typeof body.productUrl === "string" ? body.productUrl.trim() : "";
    const imageUrlInput = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    let query = typeof body.query === "string" ? body.query.trim() : "";

    let resolvedProduct: NormalizedProduct | null = null;
    if (productUrlInput) {
      resolvedProduct = await resolveProductPageMetadata(productUrlInput);
      if (!query && resolvedProduct) {
        query = `${resolvedProduct.brand} ${resolvedProduct.name}`.trim();
      }
    }

    if (!query && !resolvedProduct && !imageUrlInput) {
      return jsonResponse({ items: [], resolvedProduct: null, source: "empty" });
    }

    const searchUrl = query ? `https://phia.com/search/${encodeURIComponent(query)}` : null;
    let items: NormalizedProduct[] = [];
    let source = "fallback";

    const serpApiKey = Deno.env.get("SERPAPI_API_KEY");
    const serperApiKey = Deno.env.get("SERPER_API_KEY");

    if (serpApiKey) {
      const [shoppingSettled, lensSettled] = await Promise.allSettled([
        query ? searchViaSerpApi(query, serpApiKey) : Promise.resolve([]),
        imageUrlInput ? searchViaGoogleLens(imageUrlInput, serpApiKey) : Promise.resolve([]),
      ]);
      const shoppingItems = shoppingSettled.status === "fulfilled" ? shoppingSettled.value : [];
      const lensItems = lensSettled.status === "fulfilled" ? lensSettled.value : [];
      const seen = new Set<string>();
      for (const item of [...lensItems, ...shoppingItems]) {
        const key = item.productUrl || item.id;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(item);
      }
      if (items.length > 0) {
        source = lensItems.length > 0 ? "serpapi-lens" : "serpapi";
      }
    } else if (query && serperApiKey) {
      try {
        items = await searchViaSerper(query, serperApiKey);
        if (items.length > 0) source = "serper";
      } catch {
        // fallback below
      }
    }

    // Public Phia HTML metadata fallback when no shopping search provider key is configured
    if (query && items.length === 0 && searchUrl) {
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

            items.push({
              id: productId,
              name,
              brand,
              priceUsd: null,
              originalPriceUsd: null,
              imageUrl,
              productUrl,
              sourceDisplayName,
              isSecondhand: isSecondhandMerchant(`${sourceDisplayName} ${productUrl}`),
              onSale: false,
              isBestDeal: false,
              color: null,
              sizeDisplayName: null,
            });
          }
          if (items.length > 0) source = "phia-live";
        }
      } catch {
        // Non-fatal: client merges with local catalog and AI fallback
      }
    }

    return jsonResponse({
      items,
      resolvedProduct,
      phiaSearchUrl: searchUrl,
      source,
    });
  } catch (err) {
    return validationErrorResponse(err, corsHeaders);
  }
});
