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
    <SwipeTabWrapper tabIndex={3}>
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
              paddingHorizontal: 20,
              paddingTop: 6,
              paddingBottom: 10,
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "800",
                  color: "#FFFFFF",
                }}
              >
                Shop
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: COLORS.textSecondary,
                  marginTop: 1,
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
                  color="#E7E9EA"
                  strokeWidth={1.8}
                />
              }
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={hideTabBarOnScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingBottom: 120 }}
          >
            {/* Phia Discovery Section (Trending Curated Looks + Fit REC + Product Cards) */}
            <PhiaDiscoverySection />

            {/* Trending Brands */}
            {brands.length > 0 && (
              <View style={{ marginTop: 10, marginBottom: 18 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: COLORS.textPrimary,
                    paddingHorizontal: 16,
                    marginBottom: 10,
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
                      onPress={() => {
                        if (brand.brandUrl) {
                          Linking.openURL(brand.brandUrl).catch(() => {});
                        }
                      }}
                      style={{
                        width: 112,
                        borderRadius: 18,
                        overflow: "hidden",
                        backgroundColor: "rgba(22, 24, 28, 0.80)",
                        borderWidth: 1,
                        borderColor: "rgba(255, 255, 255, 0.12)",
                      }}
                    >
                      <View
                        style={{
                          width: "100%",
                          height: 112,
                          backgroundColor: "#16181C",
                        }}
                      >
                        {brand.imgUrl ? (
                          <Image
                            source={{ uri: brand.imgUrl }}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                          />
                        ) : null}
                      </View>
                      <View style={{ padding: 8 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 12.5,
                            fontWeight: "600",
                            color: "#E7E9EA",
                          }}
                        >
                          {brand.name}
                        </Text>
                        {brand.isOnsale ? (
                          <Text
                            style={{
                              fontSize: 10.5,
                              color: "#5ECFC2",
                              fontWeight: "600",
                              marginTop: 2,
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
                          sizeDisplayName: null,
                          category: "Clothing",
                          gender: null,
                          isAuthenticated: null,
                        })
                      }
                      style={{
                        width: "48.2%",
                        borderRadius: 18,
                        overflow: "hidden",
                        backgroundColor: "rgba(22, 24, 28, 0.80)",
                        borderWidth: 1,
                        borderColor: "rgba(255, 255, 255, 0.12)",
                      }}
                    >
                      <View
                        style={{
                          width: "100%",
                          height: 170,
                          backgroundColor: "#16181C",
                        }}
                      >
                        {item.image ? (
                          <Image
                            source={{ uri: item.image }}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                          />
                        ) : null}
                      </View>
                      <View style={{ padding: 10 }}>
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
                            color: "#E7E9EA",
                            marginTop: 2,
                          }}
                        >
                          {item.name}
                        </Text>
                        {typeof item.price_usd === "number" ? (
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: "700",
                              color: "#FFFFFF",
                              marginTop: 4,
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
        visible={!!selectedProduct}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </SwipeTabWrapper>
  );
}
