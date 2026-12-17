import { COLORS } from "@/shared/theme/tokens";
import { IconBookmark, IconBookmarkFilled } from "@tabler/icons-react-native";
import { Image } from "expo-image";
import React from "react";
import { Pressable, Text, TouchableOpacity, View, type ViewStyle } from "react-native";
import {
  deleteSavedProductFromSupabase,
  syncSavedProductToSupabase,
} from "../api/shopping-api";
import { useShoppingStore } from "../model/shopping-store";
import type { ShoppingProduct } from "../model/thrift-schema";

interface StoreProductCardProps {
  item: ShoppingProduct;
  onPress: (item: ShoppingProduct) => void;
  style?: ViewStyle;
}

/**
 * Reusable 2-column store product card with a 1-tap bookmark toggle,
 * resale/sale badge, and price comparison display.
 */
export function StoreProductCard({
  item,
  onPress,
  style,
}: StoreProductCardProps) {
  const isSaved = useShoppingStore((s) =>
    s.savedProducts.some((p) => p.id === item.id),
  );
  const saveProduct = useShoppingStore((s) => s.saveProduct);
  const removeSavedProduct = useShoppingStore((s) => s.removeSavedProduct);

  const handleToggleSave = () => {
    if (isSaved) {
      removeSavedProduct(item.id);
      void deleteSavedProductFromSupabase(item.id);
      return;
    }
    saveProduct(item, { collectionId: "wishlist" });
    void syncSavedProductToSupabase({
      ...item,
      savedAt: new Date().toISOString(),
      collectionId: "wishlist",
      targetPriceUsd: null,
      lastCheckedPriceUsd: item.priceUsd,
    });
  };

  const badgeLabel = item.isSecondhand
    ? "Resale"
    : item.isBestDeal
      ? "Best Deal"
      : item.onSale
        ? "Sale"
        : null;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.name}`}
      onPress={() => onPress(item)}
      style={[
        {
          width: "48.3%",
          borderRadius: 18,
          overflow: "hidden",
          backgroundColor: COLORS.glassCard,
          borderWidth: 1,
          borderColor: COLORS.borderGlass,
        },
        style,
      ]}
    >
      <View
        style={{
          width: "100%",
          height: 172,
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

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isSaved ? `Remove ${item.name} from saved` : `Save ${item.name}`
          }
          onPress={(e) => {
            e.stopPropagation?.();
            handleToggleSave();
          }}
          hitSlop={6}
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isSaved ? (
            <IconBookmarkFilled size={16} color={COLORS.accentViolet} />
          ) : (
            <IconBookmark size={16} color={COLORS.textPure} />
          )}
        </Pressable>

        {badgeLabel ? (
          <View
            style={{
              position: "absolute",
              bottom: 8,
              left: 8,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: item.isSecondhand
                ? "rgba(0, 186, 124, 0.92)"
                : "rgba(124, 106, 255, 0.92)",
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: COLORS.textPure,
              }}
            >
              {badgeLabel}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ padding: 11, gap: 3 }}>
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
              fontSize: 14,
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
    </TouchableOpacity>
  );
}
