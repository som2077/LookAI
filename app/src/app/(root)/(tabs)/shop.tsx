import React, { useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { IconShoppingBagSearch } from "@tabler/icons-react-native";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { AppleButton } from "@/shared/ui/AppleButton";
import { PhiaDiscoverySection } from "@/features/social/ui/PhiaDiscoverySection";
import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import { ShouldIBuySheet, type ShoppingProduct } from "@/features/shopping";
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

export default function ShopScreen() {
  const router = useRouter();
  const { onScroll: hideTabBarOnScroll } = useScrollToHideTabBar();
  const clothingSize = useProfileStore((s) => s.preferences.clothingSize);
  const [selectedProduct, setSelectedProduct] =
    useState<ShoppingProduct | null>(null);

  const brands = useMemo<TrendingBrand[]>(() => {
    const raw = (brandsData as { data?: { trendingBrands?: TrendingBrand[] } })
      ?.data?.trendingBrands;
    return Array.isArray(raw) ? raw.slice(0, 12) : [];
  }, []);

  const recommended = useMemo<RecommendedItem[]>(() => {
    const raw = (recommendedData as { items?: RecommendedItem[] })?.items;
    return Array.isArray(raw) ? raw.slice(0, 16) : [];
  }, []);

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
              paddingHorizontal: 16,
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
                Shop
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  color: COLORS.textSecondary,
                  marginTop: 2,
                }}
              >
                Phia curated looks, brands &amp; smart finds
              </Text>
            </View>

            <AppleButton
              variant="circle"
              size={40}
              accessibilityLabel="Thrift Scan"
              onPress={() =>
                router.push({
                  pathname: "/(root)/add-clothes/camera",
                  params: { initialMode: "thrift-shop" },
                } as never)
              }
              icon={
                <IconShoppingBagSearch
                  size={20}
                  color={COLORS.textPrimary}
                  strokeWidth={1.8}
                />
              }
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={hideTabBarOnScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{
              paddingTop: 8,
              paddingBottom: 120,
              gap: 24,
            }}
          >
            {/* Phia Discovery Section (Trending Curated Looks + Fit REC + Product Cards) */}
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
                    paddingHorizontal: 16,
                    marginBottom: 12,
                  }}
                >
                  Trending Brands
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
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
                        if (brand.brandUrl) {
                          Linking.openURL(brand.brandUrl).catch(() => {});
                        }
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
              <View style={{ paddingHorizontal: 16 }}>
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
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.brand ? `${item.brand} ` : ""}${item.name}`}
                      onPress={() =>
                        setSelectedProduct({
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
                        })
                      }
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
                        }}
                      >
                        {item.image ? (
                          <Image
                            source={{ uri: item.image }}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            transition={200}
                          />
                        ) : null}
                      </View>
                      <View style={{ padding: 12, gap: 3 }}>
                        {item.brand ? (
                          <Text
                            numberOfLines={1}
                            style={{
                              fontSize: 11,
                              color: COLORS.textSecondary,
                              fontWeight: "600",
                            }}
                          >
                            {item.brand}
                          </Text>
                        ) : null}
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 13,
                            fontWeight: "600",
                            color: COLORS.textPrimary,
                          }}
                        >
                          {item.name}
                        </Text>
                        {typeof item.price_usd === "number" ? (
                          <Text
                            style={{
                              fontSize: 13.5,
                              fontWeight: "700",
                              color: COLORS.textPure,
                              marginTop: 2,
                            }}
                          >
                            ${item.price_usd.toFixed(0)}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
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
    </SwipeTabWrapper>
  );
}
