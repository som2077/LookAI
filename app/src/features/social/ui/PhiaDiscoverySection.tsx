import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { IconCamera, IconShoppingBagSearch } from "@tabler/icons-react-native";
import trendingData from "../data/trending.json";
import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import { ShouldIBuySheet, type ShoppingProduct } from "@/features/shopping";
import { COLORS } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";

type TrendingProduct = {
  productId?: string;
  itemName?: string;
  brand?: string;
  imageLink?: string;
  linkToProduct?: string;
  parsedPrice?: number;
};

type TrendingOutfit = {
  outfitId: string;
  title: string;
  description?: string;
  imgUrl?: string;
  products?: TrendingProduct[];
};

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export function PhiaDiscoverySection() {
  const router = useRouter();
  const clothingSize = useProfileStore((s) => s.preferences.clothingSize);
  const savePreferences = useProfileStore((s) => s.savePreferences);
  const [selectedProduct, setSelectedProduct] =
    useState<ShoppingProduct | null>(null);

  const outfits = useMemo<TrendingOutfit[]>(() => {
    const raw = (trendingData as { data?: { outfits?: TrendingOutfit[] } })?.data
      ?.outfits;
    return Array.isArray(raw) ? raw.slice(0, 10) : [];
  }, []);

  if (outfits.length === 0) return null;

  return (
    <View style={{ gap: 12 }}>
      {/* Header + Quick Actions */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingHorizontal: 16,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: COLORS.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            Trending Curated Looks
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 }}
          >
            Powered by Phia Signal{clothingSize ? ` · Fit REC: ${clothingSize}` : ""}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thrift Scan"
            onPress={() =>
              router.push({
                pathname: "/(root)/add-clothes/camera",
                params: { initialMode: "thrift-shop" },
              } as never)
            }
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              backgroundColor: COLORS.accentVioletSoft,
              borderWidth: 1,
              borderColor: COLORS.borderActive,
              borderRadius: 999,
              paddingHorizontal: 11,
              paddingVertical: 7,
              opacity: pressed ? 0.82 : 1,
            })}
          >
            <IconCamera size={14} color={COLORS.accentViolet} strokeWidth={2} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: COLORS.accentViolet }}>
              Thrift
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Phia Shop and Deals"
            onPress={() => router.push("/(root)/shopping" as never)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              backgroundColor: COLORS.bgElevated,
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
              borderRadius: 999,
              paddingHorizontal: 11,
              paddingVertical: 7,
              opacity: pressed ? 0.82 : 1,
            })}
          >
            <IconShoppingBagSearch size={14} color={COLORS.textPrimary} strokeWidth={2} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: COLORS.textPrimary }}>
              Shop
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Size Selector Pills with REC badge */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {CLOTHING_SIZES.map((sz) => {
          const isRec = clothingSize === sz;
          return (
            <TouchableOpacity
              key={sz}
              accessibilityRole="button"
              accessibilityLabel={`Size ${sz}`}
              accessibilityState={{ selected: isRec }}
              onPress={() => savePreferences({ clothingSize: sz })}
              activeOpacity={0.8}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                borderWidth: 1,
                backgroundColor: isRec
                  ? "rgba(239, 243, 244, 0.14)"
                  : COLORS.bgElevated,
                borderColor: isRec ? COLORS.textPrimary : COLORS.borderHairline,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isRec ? COLORS.textPrimary : COLORS.textSecondary,
                }}
              >
                {sz}
              </Text>
              {isRec ? (
                <View
                  style={{
                    backgroundColor: "#34D399",
                    borderRadius: 4,
                    paddingHorizontal: 4,
                    paddingVertical: 1,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 9,
                      fontWeight: "800",
                      color: COLORS.textInverse,
                    }}
                  >
                    REC
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Horizontal Trending Outfit Cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      >
        {outfits.map((outfit) => {
          const firstProduct = outfit.products?.[0];
          const imageUri = outfit.imgUrl || firstProduct?.imageLink;
          const handleOpenOutfitProduct = () => {
            const name = firstProduct?.itemName || outfit.title;
            const brand = firstProduct?.brand || "Phia Curated";
            setSelectedProduct({
              id: firstProduct?.productId || outfit.outfitId,
              name,
              brand,
              priceUsd: firstProduct?.parsedPrice ?? null,
              originalPriceUsd: null,
              imageUrl: firstProduct?.imageLink || outfit.imgUrl || null,
              productUrl:
                firstProduct?.linkToProduct ||
                `https://phia.com/search/${encodeURIComponent(`${brand} ${name}`)}`,
              sourceDisplayName: brand,
              isSecondhand: false,
              onSale: false,
              isBestDeal: false,
              color: null,
              sizeDisplayName: clothingSize || null,
              category: "Clothing",
              gender: null,
              isAuthenticated: null,
            });
          };
          return (
            <Pressable
              key={outfit.outfitId}
              accessibilityRole="button"
              accessibilityLabel={`${outfit.title}${firstProduct?.brand ? ` by ${firstProduct.brand}` : ""}`}
              onPress={handleOpenOutfitProduct}
              style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
            >
              <GlassSurface
                variant="card"
                intensity={22}
                borderRadius={18}
                style={{ width: 200 }}
              >
                {imageUri ? (
                  <View
                    style={{
                      width: "100%",
                      height: 184,
                      position: "relative",
                      backgroundColor: COLORS.bgElevated,
                    }}
                  >
                    <Image
                      source={{ uri: imageUri }}
                      style={{ width: "100%", height: "100%" }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={200}
                    />
                    {clothingSize ? (
                      <View
                        style={{
                          position: "absolute",
                          top: 10,
                          right: 10,
                          backgroundColor: "rgba(0,0,0,0.75)",
                          borderWidth: 1,
                          borderColor: "rgba(52, 211, 153, 0.6)",
                          borderRadius: 999,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: "700",
                            color: "#34D399",
                          }}
                        >
                          REC · {clothingSize}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
                <View style={{ padding: 12, gap: 3, minHeight: 58, justifyContent: "center" }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: COLORS.textPrimary,
                    }}
                  >
                    {outfit.title}
                  </Text>
                  {firstProduct?.brand ? (
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11.5,
                        color: COLORS.textMuted,
                      }}
                    >
                      {firstProduct.brand}
                      {firstProduct.parsedPrice ? ` · $${firstProduct.parsedPrice}` : ""}
                    </Text>
                  ) : null}
                </View>
              </GlassSurface>
            </Pressable>
          );
        })}
      </ScrollView>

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
    </View>
  );
}
