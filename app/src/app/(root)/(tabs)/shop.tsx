import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import {
  IconBookmark,
  IconCamera,
  IconLink,
  IconSearch,
  IconSparkles,
  IconWorld,
  IconX,
} from "@tabler/icons-react-native";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { AppleButton } from "@/shared/ui/AppleButton";
import { PhiaDiscoverySection } from "@/features/social/ui/PhiaDiscoverySection";
import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import {
  resolveProductFromUrl,
  SavedWishlistSheet,
  searchShoppingProducts,
  ShouldIBuySheet,
  useShoppingStore,
  type ShoppingProduct,
} from "@/features/shopping";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import { COLORS } from "@/shared/theme/tokens";
import brandsData from "@/features/social/data/brands.json";
import recommendedData from "@/features/social/data/recommended.json";

type TrendingBrand = {
  id: string;
  name: string;
  imgUrl?: string;
  brandUrl?: string;
  isOnsale?: boolean;
};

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

const CONDITION_PILLS: readonly { id: ConditionFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New Retail" },
  { id: "secondhand", label: "Secondhand" },
];

const CATEGORY_PILLS = [
  "All",
  "Clothing",
  "Shoes",
  "Bags",
  "Accessories",
] as const;

function looksLikeProductUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+\/.+/i.test(trimmed);
}

function normalizeUrlInput(value: string): string {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export default function ShopScreen() {
  const router = useRouter();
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

  const brands = useMemo<TrendingBrand[]>(() => {
    const raw = (brandsData as { data?: { trendingBrands?: TrendingBrand[] } })
      ?.data?.trendingBrands;
    return Array.isArray(raw) ? raw.slice(0, 12) : [];
  }, []);

  const recommended = useMemo<RecommendedItem[]>(() => {
    const raw = (recommendedData as { items?: RecommendedItem[] })?.items;
    return Array.isArray(raw) ? raw.slice(0, 16) : [];
  }, []);

  const runSearch = useCallback(
    async (nextQuery: string, nextCond: ConditionFilter, nextCat: string, nextSort: SortOption) => {
      setSearching(true);
      try {
        const res = await searchShoppingProducts({
          query: nextQuery.trim() || undefined,
          condition: nextCond,
          category: nextCat === "All" ? undefined : nextCat,
          sortBy: nextSort,
        });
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

  const handleSubmitBar = async () => {
    Keyboard.dismiss();
    setUrlError(null);
    const trimmed = inputText.trim();
    if (!trimmed) {
      setActiveQuery("");
      return;
    }

    if (looksLikeProductUrl(trimmed)) {
      setResolvingUrl(true);
      try {
        const resolved = await resolveProductFromUrl(normalizeUrlInput(trimmed));
        if (resolved) {
          setSelectedProduct(resolved);
        } else {
          setUrlError("Could not parse that link — try pasting a full product URL.");
        }
      } finally {
        setResolvingUrl(false);
      }
      return;
    }

    setActiveQuery(trimmed);
  };

  const handleClearSearch = () => {
    setInputText("");
    setActiveQuery("");
    setCondition("all");
    setCategory("All");
    setUrlError(null);
  };

  const renderProductCard = (item: ShoppingProduct) => (
    <Pressable
      key={item.id}
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.name}`}
      onPress={() => setSelectedProduct(item)}
      style={({ pressed }) => ({
        width: "48.3%",
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: COLORS.glassCard,
        borderWidth: 1,
        borderColor: COLORS.borderGlass,
        opacity: pressed ? 0.88 : 1,
      })}
    >
      <View
        style={{
          width: "100%",
          height: 176,
          backgroundColor: COLORS.bgElevated,
          position: "relative",
        }}
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={200}
          />
        ) : null}

        {item.isSecondhand || item.onSale ? (
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: item.isSecondhand
                ? "rgba(52, 211, 153, 0.9)"
                : "rgba(139, 92, 246, 0.9)",
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: item.isSecondhand ? COLORS.textInverse : COLORS.textPure,
              }}
            >
              {item.isSecondhand ? "Resale" : "Sale"}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ padding: 12, gap: 3 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 11,
            color: COLORS.textSecondary,
            fontWeight: "600",
          }}
        >
          {item.brand} · {item.sourceDisplayName}
        </Text>
        <Text
          numberOfLines={2}
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: COLORS.textPrimary,
            lineHeight: 17,
          }}
        >
          {item.name}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginTop: 2,
          }}
        >
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: "800",
              color: COLORS.textPure,
            }}
          >
            {typeof item.priceUsd === "number"
              ? `$${item.priceUsd.toFixed(0)}`
              : "Check store"}
          </Text>
          {typeof item.originalPriceUsd === "number" &&
          typeof item.priceUsd === "number" &&
          item.originalPriceUsd > item.priceUsd ? (
            <Text
              style={{
                fontSize: 11.5,
                color: COLORS.textMuted,
                textDecorationLine: "line-through",
              }}
            >
              ${item.originalPriceUsd.toFixed(0)}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );

  return (
    <SwipeTabWrapper tabIndex={2}>
      <StatusBar style="light" />
      <AppGradientBackground>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "transparent" }}
          edges={["top"]}
        >
          {/* Header */}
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
                Compare retail &amp; resale deals or paste any link
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ position: "relative" }}>
                <AppleButton
                  variant="circle"
                  size={40}
                  accessibilityLabel="Saved wishlist and price alerts"
                  onPress={() => setWishlistOpen(true)}
                  icon={
                    <IconBookmark
                      size={19}
                      color={COLORS.textPrimary}
                      strokeWidth={1.9}
                    />
                  }
                />
                {savedCount > 0 ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      top: -2,
                      right: -2,
                      minWidth: 17,
                      height: 17,
                      borderRadius: 9,
                      paddingHorizontal: 4,
                      backgroundColor: COLORS.accentViolet,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color: COLORS.textPure,
                      }}
                    >
                      {savedCount > 99 ? "99+" : savedCount}
                    </Text>
                  </View>
                ) : null}
              </View>

              <AppleButton
                variant="circle"
                size={40}
                accessibilityLabel="Browse shopping sites"
                onPress={() => router.push("/(root)/shopping/browser" as never)}
                icon={
                  <IconWorld
                    size={19}
                    color={COLORS.textPrimary}
                    strokeWidth={1.9}
                  />
                }
              />

              <AppleButton
                variant="circle"
                size={40}
                accessibilityLabel="Thrift Camera Scan"
                onPress={() =>
                  router.push({
                    pathname: "/(root)/add-clothes/camera",
                    params: { initialMode: "thrift-shop" },
                  } as never)
                }
                icon={
                  <IconCamera
                    size={20}
                    color={COLORS.textPrimary}
                    strokeWidth={1.9}
                  />
                }
              />
            </View>
          </View>

          {/* Unified Search + Paste Product Link Bar */}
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
                borderColor: isUrlMode ? COLORS.accentViolet : COLORS.borderGlass,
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
                placeholder="Search items or paste product link..."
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
                <Pressable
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
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isUrlMode ? "Check price for URL" : "Search store"}
                onPress={() => void handleSubmitBar()}
                disabled={resolvingUrl}
                style={({ pressed }) => ({
                  height: 32,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  backgroundColor: isUrlMode
                    ? COLORS.textPure
                    : COLORS.bgElevated,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.84 : 1,
                })}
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
                      color: isUrlMode ? COLORS.textInverse : COLORS.textPrimary,
                    }}
                  >
                    {isUrlMode ? "Check Price" : "Search"}
                  </Text>
                )}
              </Pressable>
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

          {/* Condition & Category Filter Pills */}
          <View style={{ gap: 8, marginBottom: 6 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              {CONDITION_PILLS.map((pill) => {
                const active = condition === pill.id;
                return (
                  <Pressable
                    key={pill.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setCondition(pill.id)}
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
                      {pill.label}
                    </Text>
                  </Pressable>
                );
              })}

              {CATEGORY_PILLS.filter((c) => c !== "All").map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setCategory(active ? "All" : cat)}
                    style={{
                      paddingHorizontal: 13,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: active
                        ? "rgba(139, 92, 246, 0.2)"
                        : COLORS.bgElevated,
                      borderWidth: 1,
                      borderColor: active
                        ? COLORS.accentViolet
                        : COLORS.borderHairline,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "600",
                        color: active ? COLORS.textPure : COLORS.textSecondary,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={hideTabBarOnScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{
              paddingTop: 10,
              paddingBottom: 120,
              gap: 24,
            }}
          >
            {isFilteredView ? (
              <View style={{ paddingHorizontal: 20, gap: 14 }}>
                {/* Results Header + Sort */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <Text
                    style={{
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

                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        setSortBy((prev) =>
                          prev === "styled-for-you"
                            ? "price-asc"
                            : prev === "price-asc"
                              ? "best-match"
                              : "styled-for-you",
                        )
                      }
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: COLORS.bgElevated,
                      }}
                    >
                      <IconSparkles size={13} color={COLORS.accentViolet} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "700",
                          color: COLORS.textPrimary,
                        }}
                      >
                        {sortBy === "styled-for-you"
                          ? "Styled For You"
                          : sortBy === "price-asc"
                            ? "Lowest Price"
                            : "Best Match"}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      onPress={handleClearSearch}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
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
                    </Pressable>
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
                      No exact local matches found
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: COLORS.textSecondary,
                        textAlign: "center",
                      }}
                    >
                      Try clearing filters, scanning a tag with Thrift Scan, or
                      searching directly on Phia.
                    </Text>
                    {phiaSearchUrl ? (
                      <Pressable
                        onPress={() => Linking.openURL(phiaSearchUrl).catch(() => {})}
                        style={{
                          marginTop: 4,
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
                          Search on Phia.com
                        </Text>
                      </Pressable>
                    ) : null}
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
                    {searchResults.map(renderProductCard)}
                  </View>
                )}
              </View>
            ) : (
              <>
                {/* Phia Discovery Section (Trending Curated Looks + Fit REC) */}
                <PhiaDiscoverySection />

                {/* Trending Brands */}
                {brands.length > 0 && (
                  <View>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "700",
                        color: COLORS.textPrimary,
                        letterSpacing: -0.2,
                        paddingHorizontal: 20,
                        marginBottom: 12,
                      }}
                    >
                      Trending Brands
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
                    >
                      {brands.map((brand) => (
                        <Pressable
                          key={brand.id}
                          accessibilityRole="button"
                          accessibilityLabel={
                            brand.isOnsale
                              ? `${brand.name}, On Sale`
                              : brand.name
                          }
                          onPress={() => {
                            setInputText(brand.name);
                            setActiveQuery(brand.name);
                          }}
                          style={({ pressed }) => ({
                            width: 116,
                            borderRadius: 18,
                            overflow: "hidden",
                            backgroundColor: COLORS.glassCard,
                            borderWidth: 1,
                            borderColor: COLORS.borderGlass,
                            opacity: pressed ? 0.88 : 1,
                          })}
                        >
                          <View
                            style={{
                              width: "100%",
                              height: 116,
                              backgroundColor: COLORS.bgElevated,
                            }}
                          >
                            {brand.imgUrl ? (
                              <Image
                                source={{ uri: brand.imgUrl }}
                                style={{ width: "100%", height: "100%" }}
                                contentFit="cover"
                                cachePolicy="memory-disk"
                                transition={200}
                              />
                            ) : null}
                          </View>
                          <View
                            style={{
                              padding: 10,
                              gap: 3,
                              minHeight: 54,
                              justifyContent: "center",
                            }}
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: 12.5,
                                fontWeight: "600",
                                color: COLORS.textPrimary,
                              }}
                            >
                              {brand.name}
                            </Text>
                            {brand.isOnsale ? (
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontSize: 10.5,
                                  color: COLORS.accentMint,
                                  fontWeight: "600",
                                }}
                              >
                                On Sale
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Recommended Finds */}
                {recommended.length > 0 && (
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
                      {recommended.map((item) =>
                        renderProductCard({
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
                        }),
                      )}
                    </View>
                  </View>
                )}
              </>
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
              params: { garmentUri: prod.imageUrl },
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
