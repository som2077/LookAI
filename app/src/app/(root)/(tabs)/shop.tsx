import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import {
  checkPriceDropsForUser,
  hydrateShoppingFromSupabase,
  looksLikeProductUrl,
  normalizeProductUrl,
  resolveProductFromUrl,
  SavedWishlistSheet,
  searchShoppingProducts,
  ShouldIBuySheet,
  StoreProductCard,
  useShoppingStore,
  type ShoppingProduct,
  type ShoppingSearchFilters,
} from "@/features/shopping";
import recommendedData from "@/fixtures/catalog/recommended.json";
import { COLORS } from "@/shared/theme/tokens";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import {
  IconArrowsSort,
  IconBookmark,
  IconCamera,
  IconClipboard,
  IconLink,
  IconSearch,
  IconX,
} from "@tabler/icons-react-native";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RecommendedItem = {
  id: string;
  name: string;
  brand?: string;
  price_usd?: number;
  url?: string;
  image?: string;
};

type ConditionFilter = "all" | "new" | "secondhand";
type SortOption = "styled-for-you" | "price-asc" | "best-match";

const CATEGORY_PILLS = [
  "All",
  "Clothing",
  "Shoes",
  "Bags",
  "Accessories",
] as const;

const SORT_LABELS: Record<SortOption, string> = {
  "styled-for-you": "Best for You",
  "price-asc": "Lowest Price",
  "best-match": "Best Match",
};

export default function ShopScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    inspectProductId?: string;
    openSaved?: string;
  }>();
  const { onScroll: hideTabBarOnScroll } = useScrollToHideTabBar();
  const clothingSize = useProfileStore((s) => s.preferences.clothingSize);
  const savedCount = useShoppingStore((s) => s.savedProducts.length);

  const [inputText, setInputText] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [condition, setCondition] = useState<ConditionFilter>("all");
  const [category, setCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortOption>("styled-for-you");

  const [searchResults, setSearchResults] = useState<ShoppingProduct[]>([]);
  const [phiaSearchUrl, setPhiaSearchUrl] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] =
    useState<ShoppingProduct | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const isUrlMode = useMemo(() => looksLikeProductUrl(inputText), [inputText]);
  const isFilteredView =
    activeQuery.length > 0 || condition !== "all" || category !== "All";

  useEffect(() => {
    void hydrateShoppingFromSupabase();

    const sixHoursMs = 6 * 60 * 60 * 1000;
    const store = useShoppingStore.getState();
    const hasTracked = store.savedProducts.some(
      (p) => p.targetPriceUsd !== null,
    );
    if (hasTracked && Date.now() - store.lastAutoPriceCheckAt > sixHoursMs) {
      store.setLastAutoPriceCheckAt(Date.now());
      void checkPriceDropsForUser();
    }
  }, []);

  useEffect(() => {
    if (params.inspectProductId) {
      const match = useShoppingStore
        .getState()
        .savedProducts.find((p) => p.id === params.inspectProductId);
      if (match) {
        setSelectedProduct(match);
        return;
      }
    }
    if (params.openSaved === "1") {
      setWishlistOpen(true);
    }
  }, [params.inspectProductId, params.openSaved]);

  const recommended = useMemo<RecommendedItem[]>(() => {
    const raw = (recommendedData as { items?: RecommendedItem[] })?.items;
    return Array.isArray(raw) ? raw.slice(0, 16) : [];
  }, []);

  const runSearch = useCallback(
    async (
      nextQuery: string,
      nextCond: ConditionFilter,
      nextCat: string,
      nextSort: SortOption,
    ) => {
      setSearching(true);
      try {
        const filters: ShoppingSearchFilters = {
          query: nextQuery.trim() || undefined,
          condition: nextCond,
          category: nextCat === "All" ? undefined : nextCat,
          sortBy: nextSort,
        };
        const res = await searchShoppingProducts(filters);
        setSearchResults(res.items);
        setPhiaSearchUrl(res.phiaSearchUrl);
      } finally {
        setSearching(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isFilteredView) {
      setSearchResults([]);
      setPhiaSearchUrl(null);
      return;
    }
    void runSearch(activeQuery, condition, category, sortBy);
  }, [activeQuery, condition, category, sortBy, isFilteredView, runSearch]);

  const resolveAndInspectUrl = async (rawUrl: string) => {
    setResolvingUrl(true);
    setUrlError(null);
    try {
      const resolved = await resolveProductFromUrl(normalizeProductUrl(rawUrl));
      if (resolved) {
        setSelectedProduct(resolved);
      } else {
        setUrlError(
          "Could not read that link — paste a full product URL (https://...).",
        );
      }
    } finally {
      setResolvingUrl(false);
    }
  };

  const handleSubmitBar = async () => {
    Keyboard.dismiss();
    setUrlError(null);
    const trimmed = inputText.trim();
    if (!trimmed) {
      setActiveQuery("");
      return;
    }

    if (looksLikeProductUrl(trimmed)) {
      await resolveAndInspectUrl(trimmed);
      return;
    }

    setActiveQuery(trimmed);
  };

  const handlePasteFromClipboard = async () => {
    Keyboard.dismiss();
    setUrlError(null);
    const clip = (await Clipboard.getStringAsync()).trim();
    if (!clip) {
      setUrlError("Clipboard is empty — copy a product link first.");
      return;
    }
    setInputText(clip);
    if (looksLikeProductUrl(clip)) {
      await resolveAndInspectUrl(clip);
    } else {
      setActiveQuery(clip);
    }
  };

  const handleClearSearch = () => {
    setInputText("");
    setActiveQuery("");
    setCondition("all");
    setCategory("All");
    setUrlError(null);
  };

  const cycleSort = () => {
    setSortBy((prev) =>
      prev === "styled-for-you"
        ? "price-asc"
        : prev === "price-asc"
          ? "best-match"
          : "styled-for-you",
    );
  };

  return (
    <SwipeTabWrapper tabIndex={3}>
      <StatusBar style="light" />
      <AppGradientBackground>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "transparent" }}
          edges={["top"]}
        >
          {/* Header + Feature 2: Saved & Price Drop Alerts */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingHorizontal: 20,
              paddingTop: 8,
              paddingBottom: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "800",
                  color: COLORS.textPure,
                  letterSpacing: -0.3,
                }}
              >
                Store
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  color: COLORS.textSecondary,
                  marginTop: 2,
                }}
              >
                Compare prices, scan tags &amp; track drops
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Saved items and price alerts"
              onPress={() => setWishlistOpen(true)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                height: 38,
                paddingHorizontal: 14,
                borderRadius: 999,
                backgroundColor: COLORS.glassCard,
                borderWidth: 1,
                borderColor: COLORS.borderGlass,
              }}
            >
              <IconBookmark
                size={16}
                color={savedCount > 0 ? COLORS.accentViolet : COLORS.textPrimary}
                strokeWidth={2}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: COLORS.textPrimary,
                }}
              >
                Saved{savedCount > 0 ? ` (${savedCount})` : ""}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Feature 1: Search & Paste Link Price Check */}
          <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                height: 46,
                borderRadius: 16,
                paddingLeft: 14,
                paddingRight: 8,
                backgroundColor: COLORS.glassCard,
                borderWidth: 1,
                borderColor: isUrlMode
                  ? COLORS.accentViolet
                  : COLORS.borderGlass,
              }}
            >
              {isUrlMode ? (
                <IconLink size={18} color={COLORS.accentViolet} />
              ) : (
                <IconSearch size={18} color={COLORS.textSecondary} />
              )}

              <TextInput
                value={inputText}
                onChangeText={(val) => {
                  setInputText(val);
                  setUrlError(null);
                  if (!val.trim()) setActiveQuery("");
                }}
                onSubmitEditing={() => void handleSubmitBar()}
                placeholder="Search items or paste link..."
                placeholderTextColor={COLORS.textMuted}
                returnKeyType={isUrlMode ? "go" : "search"}
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  flex: 1,
                  color: COLORS.textPure,
                  fontSize: 14,
                  fontWeight: "500",
                }}
              />

              {inputText.length > 0 ? (
                <>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={handleClearSearch}
                    hitSlop={8}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: COLORS.bgElevated,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconX size={14} color={COLORS.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isUrlMode ? "Check price for URL" : "Search store"
                    }
                    onPress={() => void handleSubmitBar()}
                    disabled={resolvingUrl}
                    style={{
                      height: 32,
                      paddingHorizontal: 12,
                      borderRadius: 11,
                      backgroundColor: isUrlMode
                        ? COLORS.textPure
                        : COLORS.accentViolet,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {resolvingUrl ? (
                      <ActivityIndicator
                        size="small"
                        color={isUrlMode ? COLORS.textInverse : COLORS.textPure}
                      />
                    ) : (
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "800",
                          color: isUrlMode
                            ? COLORS.textInverse
                            : COLORS.textPure,
                        }}
                      >
                        {isUrlMode ? "Check" : "Search"}
                      </Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Paste product link from clipboard"
                  onPress={() => void handlePasteFromClipboard()}
                  disabled={resolvingUrl}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    height: 32,
                    paddingHorizontal: 10,
                    borderRadius: 11,
                    backgroundColor: COLORS.bgElevated,
                    borderWidth: 1,
                    borderColor: COLORS.borderHairline,
                  }}
                >
                  {resolvingUrl ? (
                    <ActivityIndicator size="small" color={COLORS.textPure} />
                  ) : (
                    <>
                      <IconClipboard size={13} color={COLORS.accentViolet} />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: COLORS.textPrimary,
                        }}
                      >
                        Paste Link
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {urlError ? (
              <Text
                style={{
                  color: COLORS.danger,
                  fontSize: 12,
                  marginTop: 6,
                }}
              >
                {urlError}
              </Text>
            ) : null}
          </View>

          {/* Feature 3: Scan Tag / Camera Price Check */}
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel="Scan clothing tag or item to compare prices"
              onPress={() =>
                router.push({
                  pathname: "/(root)/add-clothes/camera",
                  params: { initialMode: "thrift-shop" },
                } as never)
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingHorizontal: 14,
                paddingVertical: 11,
                borderRadius: 16,
                backgroundColor: COLORS.glassCard,
                borderWidth: 1,
                borderColor: COLORS.borderGlass,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: COLORS.accentVioletSoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconCamera
                    size={18}
                    color={COLORS.accentViolet}
                    strokeWidth={2}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: "700",
                      color: COLORS.textPure,
                    }}
                  >
                    Scan Tag / Price Check
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 11.5,
                      color: COLORS.textSecondary,
                      marginTop: 1,
                    }}
                  >
                    Point camera at any item to find better deals
                  </Text>
                </View>
              </View>

              <View
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: COLORS.accentViolet,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: COLORS.textPure,
                  }}
                >
                  Scan
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Clean Filter Pills */}
          <View style={{ marginBottom: 8 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              {CATEGORY_PILLS.map((cat) => {
                const active =
                  cat === "All"
                    ? category === "All" && condition === "all"
                    : category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      if (cat === "All") {
                        setCategory("All");
                        setCondition("all");
                      } else {
                        setCategory(category === cat ? "All" : cat);
                      }
                    }}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: active
                        ? COLORS.textPure
                        : COLORS.glassCard,
                      borderWidth: 1,
                      borderColor: active
                        ? COLORS.textPure
                        : COLORS.borderGlass,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "700",
                        color: active
                          ? COLORS.textInverse
                          : COLORS.textSecondary,
                      }}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: condition === "secondhand" }}
                onPress={() =>
                  setCondition((prev) =>
                    prev === "secondhand" ? "all" : "secondhand",
                  )
                }
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor:
                    condition === "secondhand"
                      ? COLORS.successBg
                      : COLORS.bgElevated,
                  borderWidth: 1,
                  borderColor:
                    condition === "secondhand"
                      ? COLORS.success
                      : COLORS.borderHairline,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: "700",
                    color:
                      condition === "secondhand"
                        ? COLORS.success
                        : COLORS.textSecondary,
                  }}
                >
                  Secondhand
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: condition === "new" }}
                onPress={() =>
                  setCondition((prev) => (prev === "new" ? "all" : "new"))
                }
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor:
                    condition === "new"
                      ? COLORS.accentBlueSoft
                      : COLORS.bgElevated,
                  borderWidth: 1,
                  borderColor:
                    condition === "new"
                      ? COLORS.accentBlue
                      : COLORS.borderHairline,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: "700",
                    color:
                      condition === "new"
                        ? COLORS.accentBlue
                        : COLORS.textSecondary,
                  }}
                >
                  New Only
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={hideTabBarOnScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{
              paddingTop: 10,
              paddingBottom: 120,
              gap: 20,
            }}
          >
            {isFilteredView ? (
              <View style={{ paddingHorizontal: 20, gap: 14 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "700",
                      color: COLORS.textPrimary,
                    }}
                  >
                    {searching
                      ? "Searching stores..."
                      : `${searchResults.length} deal${searchResults.length === 1 ? "" : "s"}${
                          activeQuery ? ` for "${activeQuery}"` : ""
                        }`}
                  </Text>

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <TouchableOpacity
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      onPress={cycleSort}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: COLORS.bgElevated,
                        borderWidth: 1,
                        borderColor: COLORS.borderHairline,
                      }}
                    >
                      <IconArrowsSort size={13} color={COLORS.accentViolet} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "700",
                          color: COLORS.textPrimary,
                        }}
                      >
                        {SORT_LABELS[sortBy]}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      onPress={handleClearSearch}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: COLORS.glassCard,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "600",
                          color: COLORS.textSecondary,
                        }}
                      >
                        Reset
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {searching ? (
                  <View style={{ paddingVertical: 48, alignItems: "center" }}>
                    <ActivityIndicator color={COLORS.textPure} />
                  </View>
                ) : searchResults.length === 0 ? (
                  <View
                    style={{
                      padding: 24,
                      borderRadius: 18,
                      backgroundColor: COLORS.glassCard,
                      borderWidth: 1,
                      borderColor: COLORS.borderGlass,
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "700",
                        color: COLORS.textPrimary,
                      }}
                    >
                      No exact matches found
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: COLORS.textSecondary,
                        textAlign: "center",
                      }}
                    >
                      Try clearing filters, scanning a tag, or searching
                      directly on Phia.
                    </Text>
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleClearSearch}
                        style={{
                          paddingHorizontal: 16,
                          paddingVertical: 9,
                          borderRadius: 999,
                          backgroundColor: COLORS.bgElevated,
                          borderWidth: 1,
                          borderColor: COLORS.borderHairline,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color: COLORS.textPrimary,
                          }}
                        >
                          Clear Filters
                        </Text>
                      </TouchableOpacity>
                      {phiaSearchUrl ? (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() =>
                            Linking.openURL(phiaSearchUrl).catch(() => {})
                          }
                          style={{
                            paddingHorizontal: 16,
                            paddingVertical: 9,
                            borderRadius: 999,
                            backgroundColor: COLORS.textPure,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: "800",
                              color: COLORS.textInverse,
                            }}
                          >
                            Search on Phia
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                ) : (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      rowGap: 12,
                    }}
                  >
                    {searchResults.map((item) => (
                      <StoreProductCard
                        key={item.id}
                        item={item}
                        onPress={setSelectedProduct}
                      />
                    ))}
                  </View>
                )}
              </View>
            ) : (
              recommended.length > 0 && (
                <View style={{ paddingHorizontal: 20 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "700",
                      color: COLORS.textPrimary,
                      letterSpacing: -0.2,
                      marginBottom: 12,
                    }}
                  >
                    Recommended For You
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      rowGap: 12,
                    }}
                  >
                    {recommended.map((item) => (
                      <StoreProductCard
                        key={item.id}
                        item={{
                          id: item.id,
                          name: item.name,
                          brand: item.brand || "Phia",
                          priceUsd: item.price_usd ?? null,
                          originalPriceUsd: null,
                          imageUrl: item.image ?? null,
                          productUrl:
                            item.url ||
                            `https://phia.com/search/${encodeURIComponent(`${item.brand || ""} ${item.name}`)}`,
                          sourceDisplayName: item.brand || "Phia",
                          isSecondhand: false,
                          onSale: false,
                          isBestDeal: false,
                          color: null,
                          sizeDisplayName: clothingSize || null,
                          category: "Clothing",
                          gender: null,
                          isAuthenticated: null,
                        }}
                        onPress={setSelectedProduct}
                      />
                    ))}
                  </View>
                </View>
              )
            )}
          </ScrollView>
        </SafeAreaView>
      </AppGradientBackground>

      <ShouldIBuySheet
        visible={Boolean(selectedProduct)}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onTryOn={(prod) => {
          setSelectedProduct(null);
          if (prod.imageUrl) {
            router.push({
              pathname: "/(root)/(ai-features)/outfit",
              params: {
                garmentUri: prod.imageUrl,
                productTitle: prod.name,
                productBrand: prod.brand,
                productPrice: prod.priceUsd !== null ? String(prod.priceUsd) : "",
                productUrl: prod.productUrl,
              },
            } as never);
          }
        }}
        onSelectAlternative={(alt) => setSelectedProduct(alt)}
      />

      <SavedWishlistSheet
        visible={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        onSelectProduct={(prod) => setSelectedProduct(prod)}
      />
    </SwipeTabWrapper>
  );
}
