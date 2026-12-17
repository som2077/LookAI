import { formatPhiaProfileContext } from "@/features/profile/api/phia-profiling";
import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { getSupabaseGlobalUserId, supabase } from "@/shared/supabase/client";
import * as Notifications from "expo-notifications";
import {
  getPhiaCatalogProducts,
  inferCategoryFromTitle,
  parseProductUrlMetadata,
} from "../lib/phia-search";
import { useShoppingStore } from "../model/shopping-store";
import {
  shouldIBuyVerdictSchema,
  type SavedShoppingProduct,
  type ShoppingCollection,
  type ShoppingProduct,
  type ShouldIBuyVerdict,
} from "../model/thrift-schema";

export interface ShoppingSearchFilters {
  query?: string;
  imageUrl?: string;
  category?: string;
  condition?: "all" | "new" | "secondhand";
  maxPriceUsd?: number | null;
  sortBy?: "best-match" | "price-asc" | "price-desc" | "styled-for-you";
}

export interface ComparedStoreOffer {
  id: string;
  store: string;
  name: string;
  brand: string;
  priceUsd: number;
  originalPriceUsd: number | null;
  isSecondhand: boolean;
  productUrl: string;
  imageUrl: string | null;
  isBestPrice: boolean;
  savingsUsd: number;
}

/**
 * Builds a lowest-price-first comparison list across distinct stores for a product
 * and its search matches so users can see the AI Best Price Pick immediately.
 */
export function buildComparedStoreOffers(
  primary: ShoppingProduct,
  matches: ShoppingProduct[],
): ComparedStoreOffer[] {
  const candidates = [primary, ...matches].filter(
    (p): p is ShoppingProduct & { priceUsd: number } =>
      typeof p.priceUsd === "number" && Number.isFinite(p.priceUsd) && p.priceUsd > 0,
  );
  if (candidates.length === 0) return [];

  const sorted = [...candidates].sort((a, b) => a.priceUsd - b.priceUsd);
  const highestPrice = sorted[sorted.length - 1].priceUsd;
  const bestPrice = sorted[0].priceUsd;

  const seenStores = new Set<string>();
  const offers: ComparedStoreOffer[] = [];
  for (const item of sorted) {
    const storeKey = `${item.sourceDisplayName.toLowerCase()}-${Math.round(item.priceUsd)}`;
    if (seenStores.has(storeKey)) continue;
    seenStores.add(storeKey);
    offers.push({
      id: item.id,
      store: item.sourceDisplayName || item.brand || "Store",
      name: item.name,
      brand: item.brand,
      priceUsd: item.priceUsd,
      originalPriceUsd: item.originalPriceUsd,
      isSecondhand: item.isSecondhand,
      productUrl: item.productUrl,
      imageUrl: item.imageUrl,
      isBestPrice: item.priceUsd === bestPrice,
      savingsUsd: Math.max(0, Math.round(highestPrice - item.priceUsd)),
    });
    if (offers.length >= 6) break;
  }

  return offers;
}

function scorePersonalization(product: ShoppingProduct): number {
  const prefs = useProfileStore.getState().preferences;
  let score = product.isBestDeal ? 3 : 0;
  if (product.onSale) score += 2;
  if (product.isSecondhand) score += 1;

  const text = `${product.name} ${product.brand} ${product.color ?? ""}`.toLowerCase();
  for (const brand of prefs.brands) {
    if (brand && text.includes(brand.toLowerCase())) score += 5;
  }
  for (const color of prefs.favoriteColors) {
    if (color && text.includes(color.toLowerCase())) score += 3;
  }
  for (const vibe of prefs.styleVibes) {
    if (vibe && text.includes(vibe.toLowerCase())) score += 2;
  }
  for (const avoid of prefs.patternsToAvoid) {
    if (avoid && text.includes(avoid.toLowerCase())) score -= 4;
  }
  return score;
}

export function filterAndSortProducts(
  items: ShoppingProduct[],
  filters: ShoppingSearchFilters,
): ShoppingProduct[] {
  const queryTerms = (filters.query ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  let filtered = items.filter((item) => {
    if (filters.category && filters.category !== "All" && filters.category !== "Trending") {
      if ((item.category ?? "Clothing").toLowerCase() !== filters.category.toLowerCase()) {
        return false;
      }
    }
    if (filters.condition === "new" && item.isSecondhand) return false;
    if (filters.condition === "secondhand" && !item.isSecondhand) return false;
    if (
      typeof filters.maxPriceUsd === "number" &&
      item.priceUsd !== null &&
      item.priceUsd > filters.maxPriceUsd
    ) {
      return false;
    }
    if (queryTerms.length > 0) {
      const haystack =
        `${item.name} ${item.brand} ${item.sourceDisplayName} ${item.color ?? ""} ${item.category ?? ""}`.toLowerCase();
      return queryTerms.some((term) => haystack.includes(term));
    }
    return true;
  });

  if (filters.sortBy === "price-asc") {
    filtered = [...filtered].sort(
      (a, b) => (a.priceUsd ?? Number.MAX_SAFE_INTEGER) - (b.priceUsd ?? Number.MAX_SAFE_INTEGER),
    );
  } else if (filters.sortBy === "price-desc") {
    filtered = [...filtered].sort(
      (a, b) => (b.priceUsd ?? 0) - (a.priceUsd ?? 0),
    );
  } else if (filters.sortBy === "styled-for-you") {
    filtered = [...filtered].sort(
      (a, b) => scorePersonalization(b) - scorePersonalization(a),
    );
  }

  return filtered;
}

/**
 * Searches Phia's live search Edge Function (when query is provided) and merges
 * normalized Phia catalog items (`explore_feed.json` + `trending.json`).
 */
export async function searchShoppingProducts(
  filters: ShoppingSearchFilters,
): Promise<{ items: ShoppingProduct[]; phiaSearchUrl: string | null }> {
  const catalog = getPhiaCatalogProducts();
  const query = filters.query?.trim() ?? "";
  const imageUrl =
    filters.imageUrl && /^https?:\/\//i.test(filters.imageUrl)
      ? filters.imageUrl
      : undefined;
  let liveItems: ShoppingProduct[] = [];
  let phiaSearchUrl: string | null = query
    ? `https://phia.com/search/${encodeURIComponent(query)}`
    : null;

  if (query.length >= 2 || imageUrl) {
    try {
      const { data, error } = await supabase.functions.invoke("shopping-search", {
        body: { query, imageUrl },
      });
      if (!error && Array.isArray(data?.items)) {
        liveItems = data.items;
        if (typeof data.phiaSearchUrl === "string") {
          phiaSearchUrl = data.phiaSearchUrl;
        }
      }
    } catch {
      // Non-fatal: catalog fallback remains responsive
    }
  }

  const seen = new Set<string>();
  const combined: ShoppingProduct[] = [];
  for (const item of [...liveItems, ...catalog]) {
    const key = item.id || item.productUrl;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
  }

  return {
    items: filterAndSortProducts(combined, filters),
    phiaSearchUrl,
  };
}

/**
 * Resolves any pasted shopping URL into a normalized ShoppingProduct, enriching
 * it with live OpenGraph/price metadata from the `shopping-search` edge function
 * when available and falling back to deterministic URL slug parsing offline.
 */
export async function resolveProductFromUrl(
  rawUrl: string,
): Promise<ShoppingProduct | null> {
  const parsedMeta = parseProductUrlMetadata(rawUrl);
  if (!parsedMeta) return null;

  let resolved: Partial<ShoppingProduct> | null = null;
  try {
    const { data, error } = await supabase.functions.invoke("shopping-search", {
      body: {
        productUrl: parsedMeta.productUrl,
        query: `${parsedMeta.brand} ${parsedMeta.title}`.trim(),
      },
    });
    if (!error && data && typeof data.resolvedProduct === "object" && data.resolvedProduct) {
      resolved = data.resolvedProduct as Partial<ShoppingProduct>;
    }
  } catch {
    // Non-fatal: local URL slug metadata remains immediately usable
  }

  const name =
    typeof resolved?.name === "string" && resolved.name.trim().length > 0
      ? resolved.name.trim()
      : parsedMeta.title;
  const brand =
    typeof resolved?.brand === "string" && resolved.brand.trim().length > 0
      ? resolved.brand.trim()
      : parsedMeta.brand;
  const sourceDisplayName =
    typeof resolved?.sourceDisplayName === "string" && resolved.sourceDisplayName.trim().length > 0
      ? resolved.sourceDisplayName.trim()
      : parsedMeta.sourceDisplayName;

  return {
    id: `url-${Date.now()}`,
    name,
    brand,
    priceUsd: typeof resolved?.priceUsd === "number" ? resolved.priceUsd : null,
    originalPriceUsd:
      typeof resolved?.originalPriceUsd === "number" ? resolved.originalPriceUsd : null,
    imageUrl: typeof resolved?.imageUrl === "string" ? resolved.imageUrl : null,
    productUrl: parsedMeta.productUrl,
    sourceDisplayName,
    isSecondhand: Boolean(resolved?.isSecondhand ?? parsedMeta.isSecondhand),
    onSale: Boolean(resolved?.onSale),
    isBestDeal: false,
    color: null,
    sizeDisplayName: null,
    category: inferCategoryFromTitle(name),
    gender: null,
    isAuthenticated: null,
  };
}

function buildWardrobeComparisonSummary(
  title: string,
  category?: string | null,
  color?: string | null,
): { summary: string; insight: string } {
  const wardrobe = useUserWardrobeStore.getState().items;
  if (!wardrobe.length) {
    return {
      summary: "",
      insight: "Add items to your LookAI wardrobe to unlock duplicate & outfit-pairing checks.",
    };
  }

  const titleWords = title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const similarItems = wardrobe.filter((w) => {
    const label = `${w.customName ?? ""} ${w.subCategory ?? ""} ${w.category}`.toLowerCase();
    const sameCat =
      category && w.category.toLowerCase().includes(category.toLowerCase());
    const wordHit = titleWords.some((word) => label.includes(word));
    const sameColor =
      color && w.primaryColor?.toLowerCase() === color.toLowerCase();
    return Boolean((sameCat && sameColor) || wordHit);
  });

  const sampleList = wardrobe
    .slice(0, 12)
    .map((w) => `${w.primaryColor ?? ""} ${w.subCategory ?? w.category}`.trim())
    .join(", ");

  const insight =
    similarItems.length > 0
      ? `You already own ${similarItems.length} similar piece(s) (${similarItems[0].customName ?? similarItems[0].subCategory ?? similarItems[0].category}).`
      : `Fills a gap in your ${wardrobe.length}-item wardrobe and pairs with ${wardrobe
          .slice(0, 2)
          .map((w) => w.customName ?? w.subCategory ?? w.category)
          .join(" & ")}.`;

  return {
    summary: `Total items: ${wardrobe.length}. Sample: ${sampleList}. Similar owned: ${similarItems.length}.`,
    insight,
  };
}

export interface ComparedOfferInput {
  store: string;
  priceUsd: number;
  isSecondhand?: boolean;
}

function buildFallbackVerdict(input: {
  title: string;
  brand?: string | null;
  priceUsd?: number | null;
  originalPriceUsd?: number | null;
  isSecondhand?: boolean;
  wardrobeInsight: string;
  comparedOffers?: ComparedOfferInput[];
}): ShouldIBuyVerdict {
  const catalogMatches = filterAndSortProducts(getPhiaCatalogProducts(), {
    query: `${input.brand ?? ""} ${input.title}`.trim(),
  });
  const sortedOffers = [...(input.comparedOffers ?? [])]
    .filter((o) => typeof o.priceUsd === "number" && o.priceUsd > 0)
    .sort((a, b) => a.priceUsd - b.priceUsd);
  const bestOffer = sortedOffers[0] ?? null;

  const prices = [
    ...sortedOffers.map((o) => o.priceUsd),
    ...catalogMatches
      .map((m) => m.priceUsd)
      .filter((p): p is number => typeof p === "number" && p > 0),
  ];

  const listed = input.priceUsd ?? bestOffer?.priceUsd ?? prices[0] ?? 120;
  const marketNew =
    input.originalPriceUsd && input.originalPriceUsd > listed
      ? input.originalPriceUsd
      : Math.round(listed * (input.isSecondhand ? 1.45 : 1.08));
  const resaleMin = Math.round(
    prices.length > 0 ? Math.min(...prices, listed * 0.52) : listed * 0.5,
  );
  const resaleMax = Math.round(
    prices.length > 0 ? Math.max(...prices, listed * 0.85) : marketNew,
  );

  let verdict: ShouldIBuyVerdict["verdict"] = "typical";
  if (
    input.isSecondhand ||
    (input.originalPriceUsd && listed <= input.originalPriceUsd * 0.7) ||
    (bestOffer && input.priceUsd && bestOffer.priceUsd <= input.priceUsd * 0.75)
  ) {
    verdict = "steal";
  } else if (listed < marketNew * 0.9 || (bestOffer && bestOffer.priceUsd < listed)) {
    verdict = "fair";
  } else if (listed > marketNew * 1.15) {
    verdict = "overpriced";
  }

  const savingsVsListed =
    bestOffer && input.priceUsd && input.priceUsd > bestOffer.priceUsd
      ? Math.round(input.priceUsd - bestOffer.priceUsd)
      : 0;

  return {
    verdict,
    headline: bestOffer
      ? `Best price: $${Math.round(bestOffer.priceUsd)} on ${bestOffer.store}`
      : verdict === "steal"
        ? `$${Math.round(listed)} is a great deal`
        : verdict === "overpriced"
          ? `$${Math.round(listed)} is above typical resale`
          : `$${Math.round(listed)} is typical`,
    summary: bestOffer
      ? savingsVsListed > 0
        ? `Lowest across ${sortedOffers.length} store(s) — saves $${savingsVsListed} compared to $${Math.round(listed)}.`
        : `Lowest price across ${sortedOffers.length} store(s) (range $${resaleMin}–$${marketNew}).`
      : `Similar items cost between $${resaleMin} secondhand and $${marketNew} new.`,
    estimatedNewUsd: marketNew,
    resaleMinUsd: resaleMin,
    resaleMaxUsd: resaleMax,
    resaleRetention:
      /levi|prada|chloe|chloé|gucci|acne|reformation|theory|ralph/i.test(
        input.brand ?? "",
      )
        ? "high"
        : "medium",
    couponHint: input.isSecondhand
      ? null
      : "Check Phia for welcome & seasonal checkout codes (often 10–15% off).",
    coupons: input.isSecondhand
      ? []
      : [
          {
            code: "WELCOME15",
            discountLabel: "15% OFF",
            description: "First-order welcome discount",
          },
          {
            code: `${
              (input.brand ?? "STORE")
                .replace(/[^a-zA-Z0-9]/g, "")
                .toUpperCase()
                .slice(0, 6) || "PHIA"
            }10`,
            discountLabel: "10% OFF",
            description: "Member checkout code",
          },
        ],
    wardrobeInsight: input.wardrobeInsight,
    recommendation: bestOffer
      ? `AI Best Pick: Buy from ${bestOffer.store} at $${Math.round(bestOffer.priceUsd)} for the best price.`
      : verdict === "steal"
        ? "Strong value compared to new retail — worth grabbing before it sells."
        : "Check secondhand matches below or set a price-drop alert before buying full price.",
  };
}

/**
 * Evaluates whether an item is fairly priced, checks secondhand resale range,
 * compares live multi-store offers, and checks LookAI wardrobe overlap + Style DNA fit.
 */
export async function analyzeShouldIBuy(input: {
  title: string;
  brand?: string | null;
  priceUsd?: number | null;
  originalPriceUsd?: number | null;
  productUrl?: string;
  category?: string | null;
  color?: string | null;
  isSecondhand?: boolean;
  comparedOffers?: ComparedOfferInput[];
}): Promise<ShouldIBuyVerdict> {
  const { summary: wardrobeSummary, insight: wardrobeInsight } =
    buildWardrobeComparisonSummary(input.title, input.category, input.color);
  const styleDna = formatPhiaProfileContext(
    useProfileStore.getState().preferences,
  );

  try {
    const { data, error } = await supabase.functions.invoke("should-i-buy", {
      body: {
        ...input,
        wardrobeSummary,
        styleDna,
      },
    });
    if (!error && data && !(data as Record<string, unknown>).error) {
      return shouldIBuyVerdictSchema.parse(data);
    }
  } catch {
    // Graceful local market & wardrobe valuation fallback
  }

  return buildFallbackVerdict({ ...input, wardrobeInsight });
}

/**
 * Best-effort sync of a saved shopping product to Supabase `saved_products`.
 */
export async function syncSavedProductToSupabase(
  product: SavedShoppingProduct,
): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return;

  try {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        product.collectionId,
      );
    await supabase.from("saved_products").upsert(
      {
        user_id: userId,
        collection_id: isUuid ? product.collectionId : null,
        external_product_id: product.id,
        title: product.name,
        brand: product.brand,
        price_usd: product.priceUsd,
        original_price_usd: product.originalPriceUsd,
        target_price_usd: product.targetPriceUsd,
        image_url: product.imageUrl,
        product_url: product.productUrl,
        source_name: product.sourceDisplayName,
        is_secondhand: product.isSecondhand,
        color: product.color,
        size_label: product.sizeDisplayName,
        price_verdict: product.verdict?.verdict ?? null,
        resale_min_usd: product.verdict?.resaleMinUsd ?? null,
        resale_max_usd: product.verdict?.resaleMaxUsd ?? null,
        metadata: { localCollectionId: product.collectionId },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,external_product_id" },
    );
  } catch {
    // Local Zustand store stays authoritative if offline
  }
}

export async function deleteSavedProductFromSupabase(
  externalProductId: string,
): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return;
  try {
    await supabase
      .from("saved_products")
      .delete()
      .eq("user_id", userId)
      .eq("external_product_id", externalProductId);
  } catch {
    // non-fatal
  }
}

export async function syncCollectionToSupabase(
  collection: ShoppingCollection,
): Promise<string | null> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("shopping_collections")
      .insert({
        user_id: userId,
        name: collection.name,
        description: collection.description ?? null,
      })
      .select("id")
      .single();

    if (!error && data?.id) {
      useShoppingStore.getState().replaceCollectionId(collection.id, String(data.id));
      return String(data.id);
    }
  } catch {
    // non-fatal
  }
  return null;
}

export async function deleteCollectionFromSupabase(
  collectionId: string,
): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      collectionId,
    );
  if (!userId || !isUuid) return;
  try {
    await supabase
      .from("shopping_collections")
      .delete()
      .eq("user_id", userId)
      .eq("id", collectionId);
  } catch {
    // non-fatal
  }
}

export async function moveSavedProductCollectionInSupabase(
  externalProductId: string,
  collectionId: string,
): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return;
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      collectionId,
    );
  try {
    await supabase
      .from("saved_products")
      .update({
        collection_id: isUuid ? collectionId : null,
        metadata: { localCollectionId: collectionId },
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("external_product_id", externalProductId);
  } catch {
    // non-fatal
  }
}

export async function hydrateShoppingFromSupabase(): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return;

  try {
    const [colRes, prodRes] = await Promise.all([
      supabase
        .from("shopping_collections")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      supabase
        .from("saved_products")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);

    const collections: ShoppingCollection[] = (colRes.data ?? []).map((row: any) => ({
      id: String(row.id),
      name: String(row.name),
      description: row.description ?? undefined,
      createdAt: String(row.created_at),
    }));

    const savedProducts: SavedShoppingProduct[] = (prodRes.data ?? []).map((row: any) => ({
      id: String(row.external_product_id),
      name: String(row.title),
      brand: String(row.brand ?? "Designer"),
      priceUsd: row.price_usd !== null ? Number(row.price_usd) : null,
      originalPriceUsd:
        row.original_price_usd !== null ? Number(row.original_price_usd) : null,
      imageUrl: row.image_url ?? null,
      productUrl: String(row.product_url ?? "https://phia.com"),
      sourceDisplayName: String(row.source_name ?? "Phia"),
      isSecondhand: Boolean(row.is_secondhand),
      onSale:
        row.original_price_usd !== null &&
        row.price_usd !== null &&
        Number(row.original_price_usd) > Number(row.price_usd),
      isBestDeal: false,
      color: row.color ?? null,
      sizeDisplayName: row.size_label ?? null,
      category: null,
      gender: null,
      isAuthenticated: null,
      savedAt: String(row.created_at),
      collectionId: String(
        row.collection_id ?? row.metadata?.localCollectionId ?? "wishlist",
      ),
      targetPriceUsd:
        row.target_price_usd !== null ? Number(row.target_price_usd) : null,
      lastCheckedPriceUsd: row.price_usd !== null ? Number(row.price_usd) : null,
    }));

    if (collections.length > 0 || savedProducts.length > 0) {
      useShoppingStore.getState().hydrateFromSupabase(collections, savedProducts);
    }
  } catch {
    // Non-fatal offline fallback
  }
}

export async function checkPriceDropsForUser(): Promise<{
  checked: number;
  drops: Array<{ productId: string; title: string; priceUsd: number; targetPriceUsd: number }>;
}> {
  let drops: Array<{
    productId: string;
    title: string;
    priceUsd: number;
    targetPriceUsd: number;
  }> = [];
  let checked = 0;

  try {
    const { data, error } = await supabase.functions.invoke("check-price-drops", {
      body: {},
    });
    if (!error && data && Array.isArray(data.drops)) {
      drops = data.drops;
      checked = Number(data.checked ?? 0);
    }
  } catch {
    // Fallback to local tracked alerts
  }

  const localDrops = useShoppingStore.getState().getPriceDropAlerts();
  if (drops.length === 0 && localDrops.length > 0) {
    drops = localDrops.map((d) => ({
      productId: d.id,
      title: d.name,
      priceUsd: d.priceUsd ?? 0,
      targetPriceUsd: d.targetPriceUsd ?? 0,
    }));
    checked = useShoppingStore.getState().savedProducts.filter(
      (p) => p.targetPriceUsd !== null,
    ).length;
  }

  if (drops.length > 0) {
    try {
      const perm = await Notifications.getPermissionsAsync();
      if (perm.granted) {
        const first = drops[0];
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Price Drop Alert",
            body: `${first.title} dropped to $${first.priceUsd} (target $${first.targetPriceUsd})!`,
            data: {
              type: "price_drop",
              productId: first.productId,
            },
          },
          trigger: null,
        });
      }
    } catch {
      // Ignore notification permission errors in headless/test runs
    }
  }

  return { checked, drops };
}

/**
 * Records a shopping reward click/conversion locally and best-effort in Supabase.
 */
export async function recordShopRewardToSupabase(input: {
  merchant: string;
  points?: number;
  externalProductId?: string | null;
}): Promise<number> {
  const points = input.points ?? 25;
  useShoppingStore.getState().earnRewardPoints(input.merchant, points);

  const userId = getSupabaseGlobalUserId();
  if (!userId) return points;

  try {
    await supabase.from("shopping_rewards").insert({
      user_id: userId,
      external_product_id: input.externalProductId ?? null,
      merchant: input.merchant,
      points,
      status: "pending",
    });
  } catch {
    // Best-effort Supabase sync; local ledger still retains earned points
  }
  return points;
}

/**
 * Redeems reward points for a partner gift card request and logs it to Supabase.
 */
export async function redeemRewardInSupabase(input: {
  partnerBrand: string;
  pointsSpent: number;
  giftCardValueUsd: number;
}): Promise<boolean> {
  const ok = useShoppingStore
    .getState()
    .redeemRewardPoints(input.partnerBrand, input.pointsSpent, input.giftCardValueUsd);
  if (!ok) return false;

  const userId = getSupabaseGlobalUserId();
  if (!userId) return true;

  try {
    await supabase.from("reward_redemptions").insert({
      user_id: userId,
      partner_brand: input.partnerBrand,
      points_spent: input.pointsSpent,
      gift_card_value_usd: input.giftCardValueUsd,
      status: "requested",
    });
  } catch {
    // Keep local redemption record even when offline
  }
  return true;
}

/**
 * Hydrates remote rewards & redemptions from Supabase into the shopping store.
 */
export async function hydrateRewardsFromSupabase(): Promise<void> {
  const userId = getSupabaseGlobalUserId();
  if (!userId) return;

  try {
    const [{ data: rewardsRows }, { data: redemptionRows }] = await Promise.all([
      supabase
        .from("shopping_rewards")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("reward_redemptions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    const current = useShoppingStore.getState();
    const mappedRewards = (rewardsRows ?? []).map((r) => ({
      id: String(r.id),
      merchant: String(r.merchant ?? "Store"),
      points: Number(r.points ?? 0),
      status: (r.status === "confirmed" || r.status === "redeemed"
        ? r.status
        : "pending") as "pending" | "confirmed" | "redeemed",
      createdAt: String(r.created_at ?? new Date().toISOString()),
    }));
    const mappedRedemptions = (redemptionRows ?? []).map((r) => ({
      id: String(r.id),
      partnerBrand: String(r.partner_brand ?? "Partner"),
      pointsSpent: Number(r.points_spent ?? 0),
      giftCardValueUsd: Number(r.gift_card_value_usd ?? 0),
      status: String(r.status ?? "requested"),
      createdAt: String(r.created_at ?? new Date().toISOString()),
    }));

    if (mappedRewards.length > 0 || mappedRedemptions.length > 0) {
      const earned = mappedRewards.reduce((acc, row) => acc + row.points, 0);
      const spent = mappedRedemptions.reduce((acc, row) => acc + row.pointsSpent, 0);
      useShoppingStore.setState({
        rewardPoints: Math.max(current.rewardPoints, Math.max(0, earned - spent)),
        rewardsHistory: mappedRewards.length > 0 ? mappedRewards : current.rewardsHistory,
        redemptions: mappedRedemptions.length > 0 ? mappedRedemptions : current.redemptions,
      });
    }
  } catch {
    // Ignore non-fatal sync failures
  }
}

/**
 * Injected into In-App Phia Browser WebView to extract OpenGraph / JSON-LD / DOM
 * product metadata for "Should I Buy This?" inspection.
 */
export const WEBVIEW_PRODUCT_SCRAPER_JS = `
(function() {
  try {
    var getMeta = function(sel) {
      var el = document.querySelector(sel);
      return el ? (el.getAttribute('content') || el.textContent || '').trim() : '';
    };
    var title = getMeta('meta[property="og:title"]') || getMeta('meta[name="twitter:title"]') || (document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : '') || document.title || '';
    var imageUrl = getMeta('meta[property="og:image"]') || getMeta('meta[name="twitter:image"]') || '';
    var brand = getMeta('meta[property="product:brand"]') || getMeta('meta[property="og:site_name"]') || '';
    var rawPrice = getMeta('meta[property="product:price:amount"]') || getMeta('meta[property="og:price:amount"]') || '';
    if (!rawPrice) {
      var priceEl = document.querySelector('[itemprop="price"], [data-testid*="price"], [class*="price" i]');
      if (priceEl) rawPrice = (priceEl.getAttribute('content') || priceEl.textContent || '').trim();
    }
    var match = String(rawPrice).match(/\\$?\\s*(\\d+(?:\\.\\d{1,2})?)/);
    var priceUsd = match ? parseFloat(match[1]) : null;
    var payload = {
      type: 'phia_product_scrape',
      url: window.location.href,
      title: String(title).slice(0, 140),
      brand: String(brand).slice(0, 60),
      imageUrl: imageUrl || null,
      priceUsd: Number.isFinite(priceUsd) ? priceUsd : null
    };
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  } catch (e) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'phia_product_scrape', url: window.location.href, title: document.title || 'Fashion Item', priceUsd: null }));
    }
  }
  true;
})();
`;

const SECONDHAND_DOMAINS = [
  "poshmark.com",
  "depop.com",
  "vestiairecollective.com",
  "therealreal.com",
  "thredup.com",
  "mercari.com",
  "grailed.com",
  "ebay.com",
  "vinted.com",
];

/**
 * Parses the JSON message emitted by WEBVIEW_PRODUCT_SCRAPER_JS into a ShoppingProduct.
 */
export function parseScrapedPagePayload(rawJson: string): ShoppingProduct | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (parsed.type !== "phia_product_scrape" || typeof parsed.url !== "string") {
      return null;
    }
    const urlObj = new URL(parsed.url);
    const hostname = urlObj.hostname.replace(/^www\./, "").toLowerCase();
    const isSecondhand = SECONDHAND_DOMAINS.some((d) => hostname.includes(d));
    const sourceDisplayName = hostname.split(".")[0]
      ? hostname.split(".")[0].charAt(0).toUpperCase() + hostname.split(".")[0].slice(1)
      : hostname;
    const rawTitle =
      typeof parsed.title === "string" && parsed.title.trim().length > 0
        ? parsed.title.trim()
        : "Browsed Item";
    const rawBrand =
      typeof parsed.brand === "string" && parsed.brand.trim().length > 0
        ? parsed.brand.trim()
        : sourceDisplayName;
    const priceUsd =
      typeof parsed.priceUsd === "number" && Number.isFinite(parsed.priceUsd) && parsed.priceUsd > 0
        ? parsed.priceUsd
        : null;
    const imageUrl =
      typeof parsed.imageUrl === "string" && /^https?:\/\//i.test(parsed.imageUrl)
        ? parsed.imageUrl
        : null;

    return {
      id: `web-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: rawTitle,
      brand: rawBrand,
      priceUsd,
      originalPriceUsd: null,
      imageUrl,
      productUrl: parsed.url,
      sourceDisplayName,
      isSecondhand,
      onSale: false,
      isBestDeal: false,
      color: null,
      sizeDisplayName: null,
      category: null,
      gender: null,
      isAuthenticated: null,
    };
  } catch {
    return null;
  }
}
