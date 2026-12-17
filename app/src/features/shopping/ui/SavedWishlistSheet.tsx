import { COLORS } from "@/shared/theme/tokens";
import {
  IconBell,
  IconBookmark,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconX,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  checkPriceDropsForUser,
  deleteCollectionFromSupabase,
  deleteSavedProductFromSupabase,
  syncCollectionToSupabase,
} from "../api/shopping-api";
import { useShoppingStore } from "../model/shopping-store";
import type { SavedShoppingProduct } from "../model/thrift-schema";

interface SavedWishlistSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectProduct: (product: SavedShoppingProduct) => void;
}

/**
 * Simple Saved Wishlist, Collections & Price Drop Alerts sheet surfaced
 * directly from the Store tab without leaving the main shopping flow.
 */
export function SavedWishlistSheet({
  visible,
  onClose,
  onSelectProduct,
}: SavedWishlistSheetProps) {
  const savedProducts = useShoppingStore((s) => s.savedProducts);
  const collections = useShoppingStore((s) => s.collections);
  const removeSavedProduct = useShoppingStore((s) => s.removeSavedProduct);
  const createCollection = useShoppingStore((s) => s.createCollection);
  const deleteCollection = useShoppingStore((s) => s.deleteCollection);

  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("all");
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [checkingDrops, setCheckingDrops] = useState(false);
  const [dropStatusText, setDropStatusText] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    if (selectedCollectionId === "all") return savedProducts;
    return savedProducts.filter((p) => p.collectionId === selectedCollectionId);
  }, [savedProducts, selectedCollectionId]);

  const handleCheckDrops = async () => {
    setCheckingDrops(true);
    setDropStatusText(null);
    try {
      const { drops } = await checkPriceDropsForUser();
      setDropStatusText(
        drops.length > 0
          ? `${drops.length} item${drops.length > 1 ? "s" : ""} hit your target price!`
          : "All tracked prices checked — no new drops yet.",
      );
    } finally {
      setCheckingDrops(false);
    }
  };

  const handleCreateCollection = async () => {
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    const created = createCollection(trimmed);
    setSelectedCollectionId(created.id);
    setNewCollectionName("");
    setShowNewCollection(false);
    const remoteId = await syncCollectionToSupabase(created);
    if (remoteId) {
      setSelectedCollectionId(remoteId);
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
            borderTopWidth: 1,
            borderColor: COLORS.borderGlass,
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
                    backgroundColor: COLORS.accentBlueSoft,
                    borderWidth: 1,
                    borderColor: COLORS.accentBlue,
                  }}
                >
                  {checkingDrops ? (
                    <ActivityIndicator size="small" color={COLORS.accentBlue} />
                  ) : (
                    <IconRefresh size={15} color={COLORS.accentBlue} />
                  )}
                  <Text
                    style={{
                      color: COLORS.accentBlue,
                      fontSize: 12,
                      fontWeight: "700",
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

          {/* Collections Filter Row */}
          <View style={{ paddingTop: 12, paddingBottom: 4 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              <Pressable
                onPress={() => setSelectedCollectionId("all")}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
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
                        ? COLORS.textPure
                        : COLORS.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  All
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
                      paddingVertical: 6,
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
                        color: active ? COLORS.textPure : COLORS.textSecondary,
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
                onPress={() => setShowNewCollection((v) => !v)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: COLORS.bgSubtle,
                  borderWidth: 1,
                  borderColor: COLORS.borderHairline,
                }}
              >
                <IconPlus size={13} color={COLORS.textPrimary} />
                <Text
                  style={{
                    color: COLORS.textPrimary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  List
                </Text>
              </Pressable>
            </ScrollView>

            {showNewCollection ? (
              <View
                style={{
                  flexDirection: "row",
                  gap: 8,
                  paddingHorizontal: 20,
                  marginTop: 10,
                }}
              >
                <TextInput
                  value={newCollectionName}
                  onChangeText={setNewCollectionName}
                  onSubmitEditing={() => void handleCreateCollection()}
                  placeholder="New list name (e.g. Summer)..."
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
                    fontSize: 13,
                  }}
                />
                <Pressable
                  onPress={() => void handleCreateCollection()}
                  style={{
                    backgroundColor: COLORS.accentViolet,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: COLORS.textPure, fontSize: 13, fontWeight: "700" }}>
                    Add
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {dropStatusText ? (
            <View
              style={{
                marginHorizontal: 20,
                marginTop: 8,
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
            {filteredProducts.length === 0 ? (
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
                  {savedProducts.length === 0
                    ? "No saved items yet"
                    : "No items in this list"}
                </Text>
                <Text
                  style={{
                    color: COLORS.textSecondary,
                    fontSize: 13,
                    textAlign: "center",
                    lineHeight: 19,
                  }}
                >
                  Tap the bookmark icon on any product or paste a store link to
                  save it and track price drops.
                </Text>
              </View>
            ) : (
              filteredProducts.map((item) => {
                const isDropHit =
                  typeof item.priceUsd === "number" &&
                  typeof item.targetPriceUsd === "number" &&
                  item.priceUsd <= item.targetPriceUsd;

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`Inspect ${item.name}`}
                    onPress={() => {
                      onClose();
                      onSelectProduct(item);
                    }}
                    style={{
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
                    }}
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
                                ? `Drop ≤ $${item.targetPriceUsd}`
                                : `Alert @ $${item.targetPriceUsd}`}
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
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
