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
    <View style={{ paddingTop: 10, paddingBottom: 14 }}>
      {/* Header + Quick Size Selector */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          marginBottom: 10,
        }}
      >
        <View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: COLORS.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            Trending Curated Looks
          </Text>
          <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 1 }}>
            Powered by Phia Signal{clothingSize ? ` · Fit REC: ${clothingSize}` : ""}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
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
              gap: 4,
              backgroundColor: COLORS.accentVioletSoft,
              borderWidth: 1,
              borderColor: COLORS.borderActive,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <IconCamera size={13} color={COLORS.accentViolet} />
            <Text style={{ fontSize: 11, fontWeight: "700", color: COLORS.accentViolet }}>
              Thrift
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(root)/shopping" as never)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: COLORS.bgElevated,
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <IconShoppingBagSearch size={13} color={COLORS.textPrimary} />
            <Text style={{ fontSize: 11, fontWeight: "700", color: COLORS.textPrimary }}>
              Shop
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Size Selector Pills with REC badge */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 6, marginBottom: 12 }}
      >
        {CLOTHING_SIZES.map((sz) => {
          const isRec = clothingSize === sz;
          return (
            <TouchableOpacity
              key={sz}
              onPress={() => savePreferences({ clothingSize: sz })}
              activeOpacity={0.8}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 11,
                paddingVertical: 6,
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
                      color: "#000000",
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
            <Pressable key={outfit.outfitId} onPress={handleOpenOutfitProduct}>
              <GlassSurface
                variant="card"
                intensity={22}
                borderRadius={18}
                style={{ width: 200, overflow: "hidden" }}
              >
              {imageUri ? (
                <View style={{ width: "100%", height: 180, position: "relative" }}>
                  <Image
                    source={{ uri: imageUri }}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="cover"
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
              <View style={{ padding: 12 }}>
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
                      fontSize: 11,
                      color: COLORS.textMuted,
                      marginTop: 2,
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
