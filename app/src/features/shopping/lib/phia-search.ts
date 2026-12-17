import exploreFeedData from "@/fixtures/catalog/explore_feed.json";
import trendingData from "@/fixtures/catalog/trending.json";
import type { IdentificationResponse, ShoppingProduct } from "../model/thrift-schema";

const SECONDHAND_SOURCES = [
  "ebay",
  "poshmark",
  "therealreal",
  "the realreal",
  "vestiaire",
  "depop",
  "thredup",
  "grailed",
  "mercari",
  "rebag",
  "fashionphile",
];

const IGNORED_TERMS = new Set(["unknown", "n/a", "none", "null", "undefined"]);

function cleanTerm(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || IGNORED_TERMS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

/**
 * Builds a Phia marketplace search URL following phia-thrift variable ordering:
 * brand (1st), subcategory (2nd), productName (3rd), color (4th), material (5th).
 */
export function buildPhiaSearchUrl(
  result: Pick<
    IdentificationResponse,
    "brand" | "subcategory" | "productName" | "color" | "material"
  >,
): string | null {
  const parts = [
    cleanTerm(result.brand),
    cleanTerm(result.subcategory),
    cleanTerm(result.productName),
    cleanTerm(result.color),
    cleanTerm(result.material),
  ].filter((part): part is string => Boolean(part));

  if (parts.length === 0) return null;

  const query = parts.map((p) => encodeURIComponent(p)).join("%20");
  return `https://phia.com/search/${query}`;
}

export function buildPhiaQueryString(
  result: Pick<
    IdentificationResponse,
    "brand" | "subcategory" | "productName" | "color" | "material"
  >,
): string {
  return [
    cleanTerm(result.brand),
    cleanTerm(result.subcategory),
    cleanTerm(result.productName),
    cleanTerm(result.color),
    cleanTerm(result.material),
  ]
    .filter((part): part is string => Boolean(part))
    .join(" ");
}

export function isSecondhandSource(sourceName: string | null | undefined): boolean {
  if (!sourceName) return false;
  const lower = sourceName.toLowerCase();
  return SECONDHAND_SOURCES.some((s) => lower.includes(s));
}

export function inferCategoryFromTitle(title: string): string {
  const t = title.toLowerCase();
  if (/shoe|boot|sneaker|pump|heel|sandal|loafer|mule|flat|samba/.test(t)) {
    return "Shoes";
  }
  if (/bag|clutch|tote|purse|backpack|crossbody|shoulder bag/.test(t)) {
    return "Bags";
  }
  if (/ring|necklace|bracelet|earring|cuff|choker|watch|jewelry/.test(t)) {
    return "Jewelry";
  }
  if (/sunglass|hat|cap|belt|scarf|glove|tie/.test(t)) {
    return "Accessories";
  }
  return "Clothing";
}

function parsePrice(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const num = Number.parseFloat(val.replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

export function looksLikeProductUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+\/.+/i.test(trimmed);
}

export function normalizeProductUrl(value: string): string {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/**
 * Extracts a normalized product preview from a pasted retail or Phia product URL.
 */
export function parseProductUrlMetadata(rawUrl: string): {
  title: string;
  brand: string;
  productUrl: string;
  sourceDisplayName: string;
  isSecondhand: boolean;
} | null {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    const params = parsed.searchParams;
    const paramName = params.get("product_name");
    const paramBrand = params.get("brand");
    const paramSource =
      params.get("sourceDisplayName") || params.get("secondhandRetailerId");

    const pathSegments = parsed.pathname
      .split("/")
      .filter(Boolean)
      .filter((s) => !s.startsWith("ENTITY_TYPE_") && s !== "products" && s !== "p");
    const slug = pathSegments[pathSegments.length - 1] || pathSegments[0] || "Fashion Item";
    const cleanedTitle = decodeURIComponent(paramName || slug)
      .replace(/[-_]+/g, " ")
      .replace(/\b[a-f0-9]{8,}\b/gi, "")
      .trim();

    const host = parsed.hostname.replace(/^www\./, "");
    const hostBrand = host.split(".")[0] || "Shop";
    const sourceDisplayName = paramSource || hostBrand;

    return {
      title: cleanedTitle || "Fashion Item",
      brand: paramBrand || hostBrand.charAt(0).toUpperCase() + hostBrand.slice(1),
      productUrl: params.get("link") || trimmed,
      sourceDisplayName,
      isSecondhand: isSecondhandSource(sourceDisplayName) || isSecondhandSource(host),
    };
  } catch {
    return null;
  }
}

let cachedCatalog: ShoppingProduct[] | null = null;

/**
 * Normalizes LookAI's bundled Phia catalog (`explore_feed.json` and `trending.json`)
 * into a unified `ShoppingProduct[]` list.
 */
export function getPhiaCatalogProducts(): ShoppingProduct[] {
  if (cachedCatalog) return cachedCatalog;

  const byId = new Map<string, ShoppingProduct>();

  const sections = (exploreFeedData as any)?.data?.exploreFeed?.sections ?? [];
  for (const section of sections) {
    for (const item of section?.data?.items ?? []) {
      const p = item?.product;
      if (!p?.id || !p?.name) continue;
      const source =
        p.sourceDisplayName ||
        p.secondhandRetailerId ||
        p.primaryBrandName ||
        "Retail";
      const priceUsd = parsePrice(p.priceUsd);
      const originalPriceUsd = parsePrice(p.originalPriceUsd);
      const secondhand =
        Boolean(p.enableSecondhandBadge) ||
        Boolean(p.secondhandRetailerId) ||
        isSecondhandSource(source);

      byId.set(p.id, {
        id: String(p.id),
        name: String(p.name),
        brand: String(p.primaryBrandName || source),
        priceUsd,
        originalPriceUsd,
        imageUrl: p.imgUrl || null,
        productUrl: p.productUrl || `https://phia.com/search/${encodeURIComponent(p.name)}`,
        sourceDisplayName: String(source),
        isSecondhand: secondhand,
        onSale: Boolean(p.onSale) || (priceUsd !== null && originalPriceUsd !== null && originalPriceUsd > priceUsd),
        isBestDeal: Boolean(p.isBestDeal),
        color: p.primaryColor || p.colorString || null,
        sizeDisplayName: p.sizeDisplayName || null,
        category: inferCategoryFromTitle(String(p.name)),
        gender: null,
        isAuthenticated: typeof p.isAuthenticated === "boolean" ? p.isAuthenticated : null,
      });
    }
  }

  const outfits = (trendingData as any)?.data?.outfits ?? [];
  for (const outfit of outfits) {
    for (const tp of outfit?.products ?? []) {
      const id = String(tp?.productId || `${outfit.outfitId}-${tp?.itemName || ""}`);
      if (!tp?.itemName || byId.has(id)) continue;
      const brand = String(tp.brand || "Designer");
      const priceUsd = parsePrice(tp.parsedPrice ?? tp.price);
      const link = String(tp.linkToProduct || `https://phia.com/search/${encodeURIComponent(tp.itemName)}`);

      byId.set(id, {
        id,
        name: String(tp.itemName),
        brand,
        priceUsd,
        originalPriceUsd: null,
        imageUrl: tp.imageLink || outfit.imgUrl || null,
        productUrl: link,
        sourceDisplayName: brand,
        isSecondhand: isSecondhandSource(link),
        onSale: false,
        isBestDeal: false,
        color: null,
        sizeDisplayName: null,
        category: inferCategoryFromTitle(String(tp.itemName)),
        gender: tp.gender || null,
        isAuthenticated: null,
      });
    }
  }

  cachedCatalog = Array.from(byId.values());
  return cachedCatalog;
}
