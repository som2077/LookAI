import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import {
  IconBell,
  IconBookmark,
  IconRefresh,
  IconTrash,
  IconX,
} from "@tabler/icons-react-native";
import {
  checkPriceDropsForUser,
  deleteSavedProductFromSupabase,
} from "../api/shopping-api";
import { useShoppingStore } from "../model/shopping-store";
import type { SavedShoppingProduct } from "../model/thrift-schema";
import { COLORS } from "@/shared/theme/tokens";

interface SavedWishlistSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectProduct: (product: SavedShoppingProduct) => void;
}

/**
 * Minimal Phia-style Saved Wishlist & Price Drop Alerts sheet surfaced directly
 * from the Store tab header without leaving the main shopping flow.
 */
export function SavedWishlistSheet({
  visible,
  onClose,
  onSelectProduct,
}: SavedWishlistSheetProps) {
  const savedProducts = useShoppingStore((s) => s.savedProducts);
  const removeSavedProduct = useShoppingStore((s) => s.removeSavedProduct);
  const [checkingDrops, setCheckingDrops] = useState(false);
  const [dropStatusText, setDropStatusText] = useState<string | null>(null);

  const handleCheckDrops = async () => {
    setCheckingDrops(true);
    setDropStatusText(null);
    try {
      const { drops } = await checkPriceDropsForUser();
      setDropStatusText(
        drops.length > 0
          ? `${drops.length} item${drops.length > 1 ? "s" : ""} hit your target price.`
          : "All tracked prices checked — no new drops yet.",
      );
    } finally {
      setCheckingDrops(false);
    }
  };

  const handleRemove = (id: string) => {
    removeSavedProduct(id);
    void deleteSavedProductFromSupabase(id);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.75)",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            maxHeight: "86%",
            backgroundColor: "#0D0E12",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 14,
          }}
        >
          {/* Sheet Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingBottom: 14,
              borderBottomWidth: 1,
              borderBottomColor: COLORS.borderHairline,
            }}
          >
            <View>
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 17,
                  fontWeight: "800",
                }}
              >
                Saved &amp; Price Alerts
              </Text>
              <Text
                style={{
                  color: COLORS.textSecondary,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                {savedProducts.length} saved item{savedProducts.length === 1 ? "" : "s"}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {savedProducts.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Check price drops"
                  onPress={handleCheckDrops}
                  disabled={checkingDrops}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingHorizontal: 12,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: COLORS.bgElevated,
                  }}
                >
                  {checkingDrops ? (
                    <ActivityIndicator size="small" color={COLORS.textPrimary} />
                  ) : (
                    <IconRefresh size={15} color={COLORS.textPrimary} />
                  )}
                  <Text
                    style={{
                      color: COLORS.textPrimary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    Check Drops
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close saved items"
                onPress={onClose}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: COLORS.bgElevated,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconX size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          </View>

          {dropStatusText ? (
            <View
              style={{
                marginHorizontal: 20,
                marginTop: 12,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 12,
                backgroundColor: COLORS.bgElevated,
              }}
            >
              <Text
                style={{
                  color: COLORS.accentMint,
                  fontSize: 12.5,
                  fontWeight: "600",
                }}
              >
                {dropStatusText}
              </Text>
            </View>
          ) : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 36 }}
          >
            {savedProducts.length === 0 ? (
              <View
                style={{
                  alignItems: "center",
                  paddingVertical: 40,
                  paddingHorizontal: 16,
                  gap: 10,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: COLORS.bgElevated,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconBookmark size={22} color={COLORS.textSecondary} />
                </View>
                <Text
                  style={{
                    color: COLORS.textPrimary,
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  No saved finds yet
                </Text>
                <Text
                  style={{
                    color: COLORS.textSecondary,
                    fontSize: 13,
                    textAlign: "center",
                    lineHeight: 19,
                  }}
                >
                  Tap any item or paste a product link to check resale value and
                  track price drops.
                </Text>
              </View>
            ) : (
              savedProducts.map((item) => {
                const isDropHit =
                  typeof item.priceUsd === "number" &&
                  typeof item.targetPriceUsd === "number" &&
                  item.priceUsd <= item.targetPriceUsd;

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Inspect ${item.name}`}
                    onPress={() => {
                      onClose();
                      onSelectProduct(item);
                    }}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      borderRadius: 16,
                      backgroundColor: COLORS.glassCard,
                      borderWidth: 1,
                      borderColor: isDropHit
                        ? COLORS.accentMint
                        : COLORS.borderGlass,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <View
                      style={{
                        width: 64,
                        height: 74,
                        borderRadius: 12,
                        overflow: "hidden",
                        backgroundColor: COLORS.bgElevated,
                      }}
                    >
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={{ width: "100%", height: "100%" }}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                        />
                      ) : null}
                    </View>

                    <View style={{ flex: 1, gap: 4 }}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: COLORS.textSecondary,
                          fontSize: 11,
                          fontWeight: "700",
                          textTransform: "uppercase",
                        }}
                      >
                        {item.brand} · {item.sourceDisplayName}
                        {item.isSecondhand ? " · Resale" : ""}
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
                            fontSize: 14,
                            fontWeight: "800",
                          }}
                        >
                          {typeof item.priceUsd === "number"
                            ? `$${item.priceUsd.toFixed(0)}`
                            : "Check store"}
                        </Text>

                        {typeof item.targetPriceUsd === "number" ? (
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 4,
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                              borderRadius: 999,
                              backgroundColor: isDropHit
                                ? "rgba(52, 211, 153, 0.16)"
                                : COLORS.bgElevated,
                            }}
                          >
                            <IconBell
                              size={11}
                              color={
                                isDropHit
                                  ? COLORS.accentMint
                                  : COLORS.textSecondary
                              }
                            />
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: isDropHit
                                  ? COLORS.accentMint
                                  : COLORS.textSecondary,
                              }}
                            >
                              {isDropHit
                                ? `Drop <= $${item.targetPriceUsd}`
                                : `Alert <= $${item.targetPriceUsd}`}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.name}`}
                      onPress={() => handleRemove(item.id)}
                      hitSlop={8}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        backgroundColor: COLORS.bgElevated,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <IconTrash size={16} color={COLORS.textSecondary} />
                    </Pressable>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
