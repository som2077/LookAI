import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import {
  checkPriceDropsForUser,
  deleteCollectionFromSupabase,
  deleteSavedProductFromSupabase,
  hydrateRewardsFromSupabase,
  hydrateShoppingFromSupabase,
  parseProductUrlMetadata,
  ReceiptImportModal,
  redeemRewardInSupabase,
  searchShoppingProducts,
  ShouldIBuySheet,
  syncCollectionToSupabase,
  syncSavedProductToSupabase,
  useShoppingStore,
  type ShoppingProduct,
  type ShoppingSearchFilters,
} from "@/features/shopping";
import { COLORS } from "@/shared/theme/tokens";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { GlassSurface } from "@/shared/ui/GlassSurface";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import {
  IconArrowLeft,
  IconBell,
  IconBookmark,
  IconBookmarkFilled,
  IconCamera,
  IconCoins,
  IconGift,
  IconLink,
  IconPlus,
  IconReceipt,
  IconRefresh,
  IconSearch,
  IconSparkles,
  IconTrash,
  IconWorld,
  IconX,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORIES = [
  "All",
  "Clothing",
  "Shoes",
  "Bags",
  "Jewelry",
  "Accessories",
] as const;

const CONDITIONS: Array<{ id: ShoppingSearchFilters["condition"]; label: string }> = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "secondhand", label: "Secondhand" },
];

const SORTS: Array<{ id: ShoppingSearchFilters["sortBy"]; label: string }> = [
  { id: "styled-for-you", label: "Styled For You" },
  { id: "best-match", label: "Best Match" },
  { id: "price-asc", label: "Price ↑" },
  { id: "price-desc", label: "Price ↓" },
];

const REWARD_GIFT_CARDS = [
  { brand: "Sephora", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "Nike", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "H&M", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "Nordstrom", pointsSpent: 1000, giftCardValueUsd: 10 },
];

export default function ShoppingHubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; tab?: string }>();
  const clothingSize = useProfileStore((s) => s.preferences.clothingSize);

  const [activeTab, setActiveTab] = useState<"shop" | "saved" | "rewards">(
    params.tab === "saved"
      ? "saved"
      : params.tab === "rewards"
        ? "rewards"
        : "shop",
  );
  const [query, setQuery] = useState(params.q ?? "");
  const [category, setCategory] = useState<string>("All");
  const [condition, setCondition] =
    useState<ShoppingSearchFilters["condition"]>("all");
  const [sortBy, setSortBy] =
    useState<ShoppingSearchFilters["sortBy"]>("styled-for-you");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ShoppingProduct[]>([]);
  const [selectedProduct, setSelectedProduct] =
    useState<ShoppingProduct | null>(null);

  // Collections state
  const collections = useShoppingStore((s) => s.collections);
  const savedProducts = useShoppingStore((s) => s.savedProducts);
  const rewardPoints = useShoppingStore((s) => s.rewardPoints);
  const rewardsHistory = useShoppingStore((s) => s.rewardsHistory);
  const redemptions = useShoppingStore((s) => s.redemptions);
  const saveProduct = useShoppingStore((s) => s.saveProduct);
  const removeSavedProduct = useShoppingStore((s) => s.removeSavedProduct);
  const createCollection = useShoppingStore((s) => s.createCollection);
  const deleteCollection = useShoppingStore((s) => s.deleteCollection);
  const priceDropAlerts = useMemo(
    () =>
      savedProducts.filter(
        (p) =>
          p.targetPriceUsd !== null &&
          p.priceUsd !== null &&
          p.priceUsd <= p.targetPriceUsd,
      ),
    [savedProducts],
  );

  const [selectedCollectionId, setSelectedCollectionId] =
    useState<string>("all");
  const [newCollectionName, setNewCollectionName] = useState("");
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [showReceiptImport, setShowReceiptImport] = useState(false);
  const [checkingDrops, setCheckingDrops] = useState(false);

  useEffect(() => {
    void hydrateShoppingFromSupabase();
    void hydrateRewardsFromSupabase();

    const sixHoursMs = 6 * 60 * 60 * 1000;
    const store = useShoppingStore.getState();
    const hasTracked = store.savedProducts.some((p) => p.targetPriceUsd !== null);
    if (hasTracked && Date.now() - store.lastAutoPriceCheckAt > sixHoursMs) {
      store.setLastAutoPriceCheckAt(Date.now());
      void checkPriceDropsForUser();
    }
  }, []);

  const runSearch = useCallback(async () => {
    const trimmed = query.trim();
    const urlMeta = parseProductUrlMetadata(trimmed);
    if (urlMeta) {
      setSelectedProduct({
        id: `url-${Date.now()}`,
        name: urlMeta.title,
        brand: urlMeta.brand,
        priceUsd: null,
        originalPriceUsd: null,
        imageUrl: null,
        productUrl: urlMeta.productUrl,
        sourceDisplayName: urlMeta.sourceDisplayName,
        isSecondhand: urlMeta.isSecondhand,
        onSale: false,
        isBestDeal: false,
        color: null,
        sizeDisplayName: null,
        category: null,
        gender: null,
        isAuthenticated: null,
      });
      return;
    }

    setLoading(true);
    try {
      const res = await searchShoppingProducts({
        query: trimmed,
        category,
        condition,
        sortBy,
      });
      setProducts(res.items);
    } finally {
      setLoading(false);
    }
  }, [query, category, condition, sortBy]);

  useEffect(() => {
    void runSearch();
  }, [category, condition, sortBy]);

  useEffect(() => {
    if (params.q) {
      setQuery(params.q);
    }
  }, [params.q]);

  const filteredSaved = useMemo(() => {
    if (selectedCollectionId === "all") return savedProducts;
    return savedProducts.filter((p) => p.collectionId === selectedCollectionId);
  }, [savedProducts, selectedCollectionId]);

  const handleToggleSave = (item: ShoppingProduct) => {
    const exists = savedProducts.some((p) => p.id === item.id);
    if (exists) {
      removeSavedProduct(item.id);
      void deleteSavedProductFromSupabase(item.id);
    } else {
      saveProduct(item, { collectionId: "wishlist" });
      void syncSavedProductToSupabase({
        ...item,
        savedAt: new Date().toISOString(),
        collectionId: "wishlist",
        targetPriceUsd: null,
        lastCheckedPriceUsd: item.priceUsd,
      });
    }
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return;
    const created = createCollection(newCollectionName);
    setSelectedCollectionId(created.id);
    setNewCollectionName("");
    setShowNewCollection(false);
    const remoteId = await syncCollectionToSupabase(created);
    if (remoteId) {
      setSelectedCollectionId(remoteId);
    }
  };

  const handleCheckDrops = async () => {
    setCheckingDrops(true);
    try {
      const res = await checkPriceDropsForUser();
      if (res.drops.length > 0) {
        Alert.alert(
          "Price Drops Found!",
          res.drops
            .map((d) => `${d.title}: $${d.priceUsd} (target $${d.targetPriceUsd})`)
            .join("\n"),
        );
      } else {
        Alert.alert(
          "Price Check Complete",
          `Checked ${res.checked} tracked item(s). No new drops below target yet.`,
        );
      }
    } finally {
      setCheckingDrops(false);
    }
  };

  return (
    <AppGradientBackground>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingTop: 6,
            paddingBottom: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)" as never))}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: COLORS.bgElevated,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconArrowLeft size={18} color={COLORS.textPrimary} />
            </Pressable>
            <View>
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 20,
                  fontWeight: "800",
                }}
              >
                Phia Shop &amp; Deals
              </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>
                New &amp; secondhand compare{clothingSize ? ` · Fit: ${clothingSize}` : ""}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Pressable
              onPress={() => router.push("/(root)/shopping/browser" as never)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.bgElevated,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconWorld size={17} color={COLORS.accentBlue} />
            </Pressable>
            <Pressable
              onPress={() => setShowReceiptImport(true)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.bgElevated,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconReceipt size={17} color={COLORS.accentMint} />
            </Pressable>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(root)/add-clothes/camera",
                  params: { initialMode: "thrift-shop" },
                } as never)
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: COLORS.accentViolet,
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <IconCamera size={16} color={COLORS.textPure} />
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                Thrift Scan
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Search or URL Paste Bar */}
        <View style={{ paddingHorizontal: 16, marginBottom: 10 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: COLORS.bgElevated,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: COLORS.borderGlass,
              paddingHorizontal: 12,
              gap: 8,
            }}
          >
            {/^https?:\/\//i.test(query.trim()) ? (
              <IconLink size={18} color={COLORS.accentMint} />
            ) : (
              <IconSearch size={18} color={COLORS.textSecondary} />
            )}
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              returnKeyType="search"
              placeholder="Search items, brands, or paste product URL..."
              placeholderTextColor={COLORS.textMuted}
              style={{
                flex: 1,
                color: COLORS.textPure,
                fontSize: 14,
                paddingVertical: 11,
              }}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => {
                  setQuery("");
                  void searchShoppingProducts({
                    query: "",
                    category,
                    condition,
                    sortBy,
                  }).then((r) => setProducts(r.items));
                }}
              >
                <IconX size={16} color={COLORS.textSecondary} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={runSearch}
              style={{
                backgroundColor: COLORS.ctaWhite,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text
                style={{
                  color: COLORS.ctaWhiteText,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {/^https?:\/\//i.test(query.trim()) ? "Check" : "Go"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Top Tabs: Shop & Compare | Saved & Alerts */}
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 16,
            gap: 8,
            marginBottom: 10,
          }}
        >
          <Pressable
            onPress={() => setActiveTab("shop")}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor:
                activeTab === "shop" ? COLORS.ctaWhite : COLORS.bgElevated,
            }}
          >
            <IconSparkles
              size={14}
              color={
                activeTab === "shop" ? COLORS.ctaWhiteText : COLORS.textSecondary
              }
            />
            <Text
              style={{
                color:
                  activeTab === "shop" ? COLORS.ctaWhiteText : COLORS.textPrimary,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              Shop
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab("saved")}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor:
                activeTab === "saved" ? COLORS.ctaWhite : COLORS.bgElevated,
            }}
          >
            <IconBell
              size={14}
              color={
                activeTab === "saved" ? COLORS.ctaWhiteText : COLORS.textSecondary
              }
            />
            <Text
              style={{
                color:
                  activeTab === "saved" ? COLORS.ctaWhiteText : COLORS.textPrimary,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              Saved ({savedProducts.length})
              {priceDropAlerts.length > 0 ? ` · ${priceDropAlerts.length}` : ""}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab("rewards")}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor:
                activeTab === "rewards" ? COLORS.ctaWhite : COLORS.bgElevated,
            }}
          >
            <IconCoins
              size={14}
              color={
                activeTab === "rewards" ? COLORS.ctaWhiteText : COLORS.accentMint
              }
            />
            <Text
              style={{
                color:
                  activeTab === "rewards"
                    ? COLORS.ctaWhiteText
                    : COLORS.textPrimary,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              {rewardPoints} pts
            </Text>
          </Pressable>
        </View>

        {activeTab === "shop" ? (
          <>
            {/* Category Pills */}
            <View style={{ marginBottom: 8 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              >
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={{
                        paddingHorizontal: 13,
                        paddingVertical: 6,
                        borderRadius: 999,
                        borderWidth: 1,
                        backgroundColor: active
                          ? COLORS.accentVioletSoft
                          : COLORS.bgElevated,
                        borderColor: active
                          ? COLORS.accentViolet
                          : COLORS.borderHairline,
                      }}
                    >
                      <Text
                        style={{
                          color: active ? COLORS.accentViolet : COLORS.textPrimary,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Condition + Sort row */}
            <View style={{ marginBottom: 10 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              >
                {CONDITIONS.map((c) => {
                  const active = condition === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setCondition(c.id)}
                      style={{
                        paddingHorizontal: 11,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: active
                          ? "rgba(0, 186, 124, 0.16)"
                          : COLORS.bgSubtle,
                        borderWidth: 1,
                        borderColor: active
                          ? COLORS.success
                          : COLORS.borderHairline,
                      }}
                    >
                      <Text
                        style={{
                          color: active ? COLORS.success : COLORS.textSecondary,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}

                {SORTS.map((s) => {
                  const active = sortBy === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setSortBy(s.id)}
                      style={{
                        paddingHorizontal: 11,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: active
                          ? COLORS.accentBlueSoft
                          : COLORS.bgSubtle,
                        borderWidth: 1,
                        borderColor: active
                          ? COLORS.accentBlue
                          : COLORS.borderHairline,
                      }}
                    >
                      <Text
                        style={{
                          color: active ? COLORS.accentBlue : COLORS.textSecondary,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {loading ? (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <InstagramLoader size={42} />
              </View>
            ) : (
              <FlatList
                data={products}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
                contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
                renderItem={({ item }) => {
                  const saved = savedProducts.some((p) => p.id === item.id);
                  return (
                    <Pressable
                      onPress={() => setSelectedProduct(item)}
                      style={{
                        flex: 1,
                        backgroundColor: COLORS.bgElevated,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: COLORS.borderHairline,
                        overflow: "hidden",
                      }}
                    >
                      <View style={{ height: 170, backgroundColor: COLORS.bgSubtle }}>
                        {item.imageUrl ? (
                          <Image
                            source={{ uri: item.imageUrl }}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                          />
                        ) : null}
                        <Pressable
                          onPress={() => handleToggleSave(item)}
                          style={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: "rgba(0,0,0,0.65)",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {saved ? (
                            <IconBookmarkFilled
                              size={16}
                              color={COLORS.accentViolet}
                            />
                          ) : (
                            <IconBookmark size={16} color={COLORS.textPure} />
                          )}
                        </Pressable>

                        {item.isSecondhand || item.isBestDeal || item.onSale ? (
                          <View
                            style={{
                              position: "absolute",
                              bottom: 8,
                              left: 8,
                              backgroundColor: item.isSecondhand
                                ? "rgba(0, 186, 124, 0.9)"
                                : "rgba(124, 106, 255, 0.9)",
                              borderRadius: 999,
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                            }}
                          >
                            <Text
                              style={{
                                color: COLORS.textPure,
                                fontSize: 10,
                                fontWeight: "800",
                              }}
                            >
                              {item.isSecondhand
                                ? "Secondhand"
                                : item.isBestDeal
                                  ? "Best Deal"
                                  : "Sale"}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={{ padding: 10, gap: 3 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: COLORS.textSecondary,
                            fontSize: 10,
                            fontWeight: "700",
                          }}
                        >
                          {item.brand}
                        </Text>
                        <Text
                          numberOfLines={2}
                          style={{
                            color: COLORS.textPrimary,
                            fontSize: 13,
                            fontWeight: "600",
                            minHeight: 34,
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
                              color: COLORS.textPure,
                              fontSize: 14,
                              fontWeight: "800",
                            }}
                          >
                            {item.priceUsd !== null ? `$${item.priceUsd}` : "Check"}
                          </Text>
                          {item.originalPriceUsd &&
                          item.priceUsd &&
                          item.originalPriceUsd > item.priceUsd ? (
                            <Text
                              style={{
                                color: COLORS.textMuted,
                                fontSize: 11,
                                textDecorationLine: "line-through",
                              }}
                            >
                              ${item.originalPriceUsd}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ padding: 36, alignItems: "center", gap: 8 }}>
                    <Text style={{ color: COLORS.textPrimary, fontWeight: "700" }}>
                      No matching products found
                    </Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                      Try clearing filters or paste a product URL to analyze it.
                    </Text>
                  </View>
                }
              />
            )}
          </>
        ) : activeTab === "saved" ? (
          <View style={{ flex: 1 }}>
            {/* Collections Bar */}
            <View style={{ marginBottom: 10 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              >
                <Pressable
                  onPress={() => setSelectedCollectionId("all")}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor:
                      selectedCollectionId === "all"
                        ? COLORS.accentVioletSoft
                        : COLORS.bgElevated,
                    borderWidth: 1,
                    borderColor:
                      selectedCollectionId === "all"
                        ? COLORS.accentViolet
                        : COLORS.borderHairline,
                  }}
                >
                  <Text
                    style={{
                      color:
                        selectedCollectionId === "all"
                          ? COLORS.accentViolet
                          : COLORS.textPrimary,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    All Saved
                  </Text>
                </Pressable>
                {collections.map((col) => {
                  const active = selectedCollectionId === col.id;
                  const isCustom =
                    col.id !== "wishlist" && col.id !== "thrift-finds";
                  return (
                    <Pressable
                      key={col.id}
                      onPress={() => setSelectedCollectionId(col.id)}
                      onLongPress={() => {
                        if (!isCustom) return;
                        Alert.alert(
                          "Delete Collection",
                          `Delete "${col.name}"? Saved items will move to Wishlist.`,
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Delete",
                              style: "destructive",
                              onPress: () => {
                                deleteCollection(col.id);
                                void deleteCollectionFromSupabase(col.id);
                                if (selectedCollectionId === col.id) {
                                  setSelectedCollectionId("all");
                                }
                              },
                            },
                          ],
                        );
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: active
                          ? COLORS.accentVioletSoft
                          : COLORS.bgElevated,
                        borderWidth: 1,
                        borderColor: active
                          ? COLORS.accentViolet
                          : COLORS.borderHairline,
                      }}
                    >
                      <Text
                        style={{
                          color: active ? COLORS.accentViolet : COLORS.textPrimary,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {col.name}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={handleCheckDrops}
                  disabled={checkingDrops}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: COLORS.accentBlueSoft,
                    borderWidth: 1,
                    borderColor: COLORS.accentBlue,
                  }}
                >
                  <IconRefresh size={14} color={COLORS.accentBlue} />
                  <Text
                    style={{
                      color: COLORS.accentBlue,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {checkingDrops ? "Checking..." : "Check Drops"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setShowNewCollection((v) => !v)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: COLORS.bgSubtle,
                    borderWidth: 1,
                    borderColor: COLORS.borderHairline,
                  }}
                >
                  <IconPlus size={14} color={COLORS.textPrimary} />
                  <Text
                    style={{
                      color: COLORS.textPrimary,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    New
                  </Text>
                </Pressable>
              </ScrollView>
            </View>

            {showNewCollection ? (
              <View
                style={{
                  flexDirection: "row",
                  gap: 8,
                  paddingHorizontal: 16,
                  marginBottom: 12,
                }}
              >
                <TextInput
                  value={newCollectionName}
                  onChangeText={setNewCollectionName}
                  placeholder="Collection name..."
                  placeholderTextColor={COLORS.textMuted}
                  style={{
                    flex: 1,
                    backgroundColor: COLORS.bgElevated,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.borderHairline,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    color: COLORS.textPure,
                  }}
                />
                <Pressable
                  onPress={handleCreateCollection}
                  style={{
                    backgroundColor: COLORS.accentViolet,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: COLORS.textPure, fontWeight: "700" }}>
                    Create
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <FlatList
              data={filteredSaved}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{
                paddingHorizontal: 16,
                gap: 10,
                paddingBottom: 40,
              }}
              renderItem={({ item }) => {
                const isDropped =
                  item.targetPriceUsd !== null &&
                  item.priceUsd !== null &&
                  item.priceUsd <= item.targetPriceUsd;
                return (
                  <Pressable onPress={() => setSelectedProduct(item)}>
                    <GlassSurface
                      variant="card"
                      intensity={24}
                      borderRadius={16}
                      style={{
                        flexDirection: "row",
                        padding: 12,
                        gap: 12,
                        alignItems: "center",
                      }}
                    >
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={{ width: 64, height: 64, borderRadius: 12 }}
                        />
                      ) : null}
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={{
                            color: COLORS.textSecondary,
                            fontSize: 11,
                            fontWeight: "700",
                          }}
                        >
                          {item.brand}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: COLORS.textPure,
                            fontSize: 14,
                            fontWeight: "700",
                          }}
                        >
                          {item.name}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 8,
                            marginTop: 2,
                          }}
                        >
                          <Text
                            style={{
                              color: COLORS.textPure,
                              fontSize: 13,
                              fontWeight: "800",
                            }}
                          >
                            {item.priceUsd !== null ? `$${item.priceUsd}` : "Check"}
                          </Text>
                          {item.targetPriceUsd !== null ? (
                            <Text
                              style={{
                                color: isDropped ? COLORS.success : COLORS.accentBlue,
                                fontSize: 11,
                                fontWeight: "700",
                              }}
                            >
                              {isDropped
                                ? `Price Drop! ≤ $${item.targetPriceUsd}`
                                : `Alert @ $${item.targetPriceUsd}`}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <Pressable
                        onPress={() => {
                          removeSavedProduct(item.id);
                          void deleteSavedProductFromSupabase(item.id);
                        }}
                        style={{ padding: 6 }}
                      >
                        <IconTrash size={17} color={COLORS.textSecondary} />
                      </Pressable>
                    </GlassSurface>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: "center", gap: 8 }}>
                  <Text style={{ color: COLORS.textPrimary, fontWeight: "700" }}>
                    No saved items yet
                  </Text>
                  <Text
                    style={{
                      color: COLORS.textSecondary,
                      fontSize: 12,
                      textAlign: "center",
                    }}
                  >
                    Bookmark products or set target price alerts to track drops.
                  </Text>
                </View>
              }
            />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: 40,
              gap: 14,
            }}
          >
            <GlassSurface
              variant="card"
              intensity={26}
              borderRadius={18}
              style={{ padding: 16, gap: 8 }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <IconCoins size={20} color={COLORS.accentMint} />
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 18,
                    fontWeight: "800",
                  }}
                >
                  {rewardPoints} Phia Points
                </Text>
              </View>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                Earn +25 pts every time you tap Shop Now on a deal or from the
                In-App Browser. Redeem points for partner gift cards below.
              </Text>
            </GlassSurface>

            <Text
              style={{
                color: COLORS.textPure,
                fontSize: 15,
                fontWeight: "800",
              }}
            >
              Partner Gift Cards
            </Text>

            <View style={{ gap: 10 }}>
              {REWARD_GIFT_CARDS.map((card) => {
                const canRedeem = rewardPoints >= card.pointsSpent;
                return (
                  <GlassSurface
                    key={card.brand}
                    variant="card"
                    intensity={22}
                    borderRadius={16}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: 14,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          backgroundColor: COLORS.accentVioletSoft,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <IconGift size={18} color={COLORS.accentViolet} />
                      </View>
                      <View>
                        <Text
                          style={{
                            color: COLORS.textPure,
                            fontSize: 14,
                            fontWeight: "700",
                          }}
                        >
                          {card.brand} ${card.giftCardValueUsd} Card
                        </Text>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                          {card.pointsSpent} points
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      disabled={!canRedeem}
                      onPress={() => {
                        void redeemRewardInSupabase({
                          partnerBrand: card.brand,
                          pointsSpent: card.pointsSpent,
                          giftCardValueUsd: card.giftCardValueUsd,
                        }).then((ok) => {
                          if (ok) {
                            Alert.alert(
                              "Redemption Requested",
                              `Your $${card.giftCardValueUsd} ${card.brand} gift card request (${card.pointsSpent} pts) has been logged.`,
                            );
                          }
                        });
                      }}
                      style={{
                        backgroundColor: canRedeem
                          ? COLORS.ctaWhite
                          : COLORS.bgElevated,
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        opacity: canRedeem ? 1 : 0.45,
                      }}
                    >
                      <Text
                        style={{
                          color: canRedeem
                            ? COLORS.ctaWhiteText
                            : COLORS.textSecondary,
                          fontSize: 12,
                          fontWeight: "800",
                        }}
                      >
                        Redeem
                      </Text>
                    </Pressable>
                  </GlassSurface>
                );
              })}
            </View>

            {redemptions.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 14,
                    fontWeight: "800",
                  }}
                >
                  Redemptions ({redemptions.length})
                </Text>
                {redemptions.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      backgroundColor: COLORS.bgElevated,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text style={{ color: COLORS.textPrimary, fontSize: 13, fontWeight: "600" }}>
                      {r.partnerBrand} ${r.giftCardValueUsd}
                    </Text>
                    <Text style={{ color: COLORS.accentMint, fontSize: 12, fontWeight: "700" }}>
                      -{r.pointsSpent} pts · {r.status}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {rewardsHistory.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 14,
                    fontWeight: "800",
                  }}
                >
                  Points Ledger ({rewardsHistory.length})
                </Text>
                {rewardsHistory.slice(0, 10).map((entry) => (
                  <View
                    key={entry.id}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      backgroundColor: COLORS.bgElevated,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text style={{ color: COLORS.textPrimary, fontSize: 13 }}>
                      {entry.merchant}
                    </Text>
                    <Text style={{ color: COLORS.success, fontSize: 12, fontWeight: "700" }}>
                      +{entry.points} pts · {entry.status}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </ScrollView>
        )}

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

        <ReceiptImportModal
          visible={showReceiptImport}
          onClose={() => setShowReceiptImport(false)}
          onImported={(count) => {
            Alert.alert(
              "Wardrobe Updated",
              `Added ${count} purchased item(s) to your LookAI wardrobe.`,
            );
          }}
        />
      </SafeAreaView>
    </AppGradientBackground>
  );
}
