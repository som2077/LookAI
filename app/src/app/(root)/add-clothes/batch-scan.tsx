import {
  IconArrowLeft,
  IconChevronDown,
  IconShirt,
  IconSquare,
  IconSquareCheck,
} from "@tabler/icons-react-native";
import { FlashList } from "@shopify/flash-list";
import { Image as ExpoImage } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { usePremiumLimits } from "@/features/payments/model/usePremiumLimits";
import { useStreakSync } from "@/features/streaks/api/useStreakSync";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { useAuth } from "@/shared/auth";

import {
  BatchItem,
  usePendingBatchStore,
} from "@/features/wardrobe/model/usePendingBatchStore";

type ViewMode = "detail" | "simple";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function BatchScanScreen() {
  const router = useRouter();
  const { userId } = useAuth();
  const params = useLocalSearchParams<{ uris?: string }>();
  const [viewMode, setViewMode] = useState<ViewMode>("simple");

  const { items, startBatch, updateItem, removeItems, clearBatch } =
    usePendingBatchStore();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const hasStarted = useRef(false);

  const { handleLimitReached, wardrobeCount, isPro } = usePremiumLimits();
  const addItem = useUserWardrobeStore((s) => s.addItem);
  const { syncStreak } = useStreakSync();

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    if (params.uris) {
      try {
        const urisArray = JSON.parse(params.uris) as string[];
        startBatch(urisArray, true);
      } catch (e) {
        console.error("Invalid URIs array", e);
        router.back();
      }
    }
  }, [params.uris]);

  // Keep selectedIds in sync with items (select new items safely)
  useEffect(() => {
    if (items.length === 0) return;
    setSelectedIds((prev) => {
      const existing = new Set(prev);
      const newIds = items.map((i) => i.id).filter((id) => !existing.has(id));
      if (newIds.length === 0) return prev;
      return [...prev, ...newIds];
    });
  }, [items]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const handleDelete = () => {
    const idsToDelete = items
      .filter((i) => selectedIds.includes(i.id))
      .map((i) => i.id);
    removeItems(idsToDelete);

    const newItemsCount = items.length - idsToDelete.length;
    if (newItemsCount === 0) {
      router.back();
      return;
    }

    setSelectedIds([]);
    if (currentIndex >= newItemsCount) {
      setCurrentIndex(Math.max(0, newItemsCount - 1));
    }
  };

  const handleSaveToCloset = async () => {
    if (selectedIds.length === 0) {
      Alert.alert(
        "No items selected",
        "Please select at least one item to add.",
      );
      return;
    }

    const itemsToSave = items.filter(
      (i) => selectedIds.includes(i.id) && i.status === "success" && i.data,
    );

    if (itemsToSave.length === 0) {
      Alert.alert(
        "Hold on",
        "Please wait for analysis to finish for selected items.",
      );
      return;
    }

    if (!isPro && wardrobeCount + itemsToSave.length > 50) {
      handleLimitReached("wardrobe");
      return;
    }

    setSaving(true);
    try {
      for (const item of itemsToSave) {
        const aiData = item.data!;
        addItem({
          userId: userId || undefined,
          customName: item.customName || aiData.name || "Wardrobe Item",
          brand: item.brand || aiData.brand || "",
          category: aiData.category || "Top",
          subCategory: aiData.subCategory || "Item",
          primaryColor: aiData.color || aiData.primaryColor || "Unknown",
          secondaryColors: [],
          pattern: "Solid",
          fabricGuess: "Standard",
          fit: "Regular",
          sleeveType: undefined,
          neckType: undefined,
          season: aiData.season || ["All Season"],
          occasion: aiData.occasion || ["Casual"],
          formalityScore: 5,
          versatilityTags: [],
          careInstructions: aiData.careInstructions || "",
          notes: aiData.notes || "",
          rating: aiData.rating ? parseInt(String(aiData.rating)) : 5,
          colorHex: aiData.colorHex || "#000000",
          imageUrl: item.cloudinaryUrl || item.originalUri,
          originalImageUrl: item.originalUri,
          confidence: 0.95,
          source: "camera",
          isFavorite: false,
          wearCount: 0,
        });
        removeItems([item.id]);
      }

      clearBatch();
      syncStreak("scan_mode");
      router.replace("/(root)/(tabs)/wardrobe");
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to save items to wardrobe");
    } finally {
      setSaving(false);
    }
  };

  if (items.length === 0) {
    return <View style={{ flex: 1, backgroundColor: "#000000" }} />;
  }

  const renderHeader = () => (
    <View style={styles.header}>
      <Pressable onPress={() => router.back()} style={styles.iconBtn}>
        <IconArrowLeft size={24} color="#E7E9EA" />
      </Pressable>

      <View style={{ flex: 1, alignItems: "center", marginLeft: 65 }}>
        {viewMode === "simple" && (
          <View style={[styles.carouselPill, { marginTop: 0 }]}>
            <Text style={styles.carouselText}>
              {currentIndex + 1}/{items.length}
            </Text>
          </View>
        )}
      </View>

      <Pressable
        onPress={() =>
          setViewMode((prev) => (prev === "detail" ? "simple" : "detail"))
        }
        style={[styles.toggleBtn, { paddingHorizontal: 12 }]}
      >
        {/* {viewMode === "detail" && (
          <IconEdit size={14} color="#111827" style={{ marginRight: 6 }} />
        )} */}
        <Text style={styles.toggleText}>
          {viewMode === "detail" ? "Detail view" : "Simple view"}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      {renderHeader()}
      {viewMode === "detail" ? (
        <DetailView
          items={items}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          onDelete={handleDelete}
          onOpenItem={(idx: number) => {
            setCurrentIndex(idx);
            setViewMode("simple");
          }}
        />
      ) : (
        <SimpleView
          items={items}
          currentIndex={currentIndex}
          onIndexChange={(idx: number) => setCurrentIndex(idx)}
          onNext={() => {
            if (currentIndex < items.length - 1) {
              setCurrentIndex(currentIndex + 1);
            } else {
              handleSaveToCloset();
            }
          }}
          isLast={currentIndex === items.length - 1}
          onUpdateItem={updateItem}
        />
      )}

      {viewMode === "detail" && (
        <View style={styles.bottomBar}>
          <Pressable
            style={[
              styles.saveBtn,
              selectedIds.length === 0 && { opacity: 0.5 },
            ]}
            onPress={handleSaveToCloset}
            disabled={saving || selectedIds.length === 0}
          >
            {saving ? (
              <ActivityIndicator color="#0F1419" />
            ) : (
              <Text style={styles.saveBtnText}>Add to Closet</Text>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

function SkeletonRow() {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [opacity]);

  return (
    <Animated.View style={[styles.skeletonRow, { opacity }]}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonDetails}>
        <View style={styles.skeletonLine1} />
        <View style={styles.skeletonLine2} />
      </View>
    </Animated.View>
  );
}

function DetailView({
  items,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onDelete,
  onOpenItem,
}: any) {
  const allSelected = selectedIds.length === items.length && items.length > 0;
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.actionRow}>
        <Pressable onPress={onSelectAll} style={styles.selectAllBtn}>
          {allSelected ? (
            <IconSquareCheck size={24} color="#EFF3F4" />
          ) : (
            <IconSquare size={24} color="#536471" />
          )}
          <Text style={styles.selectAllText}>Select all</Text>
        </Pressable>
        <Pressable onPress={onDelete}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {items.map((item: BatchItem, index: number) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <View key={item.id} style={styles.itemRow}>
              <Pressable
                onPress={() => onToggleSelect(item.id)}
                style={styles.checkbox}
              >
                {isSelected ? (
                  <IconSquareCheck size={24} color="#EFF3F4" />
                ) : (
                  <IconSquare size={24} color="#536471" />
                )}
              </Pressable>

              {item.status === "loading" ? (
                <SkeletonRow />
              ) : item.status === "error" ? (
                <View style={styles.errorRow}>
                  <Text style={{ color: "#F44336" }}>Analysis failed</Text>
                </View>
              ) : (
                <Pressable
                  style={styles.successRow}
                  onPress={() => onOpenItem(index)}
                >
                  <View style={styles.imageContainer}>
                    <ExpoImage
                      source={{ uri: item.cloudinaryUrl || item.originalUri }}
                      style={styles.itemImage}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  </View>
                  <View style={styles.itemDetails}>
                    <View style={styles.categoryBadge}>
                      <IconShirt size={12} color="#E7E9EA" />
                      <Text style={styles.categoryText}>
                        {item.data?.category}
                      </Text>
                    </View>
                    <Text style={styles.itemTitle}>{item.customName}</Text>
                    <Text style={styles.itemSeason}>
                      {item.data?.season?.join(", ")}
                    </Text>
                  </View>
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const SimpleViewSlide = React.memo(function SimpleViewSlide({
  item,
}: {
  item: BatchItem;
}) {
  return (
    <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.carouselImageContainer}>
          <ExpoImage
            source={{ uri: item.cloudinaryUrl || item.originalUri }}
            style={styles.carouselImage}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        </View>

        {item.status === "loading" ? (
          <View style={{ marginTop: 40, alignItems: "center" }}>
            <ActivityIndicator size="large" color="#7C6AFF" />
            <Text style={{ color: "#8B98A5", marginTop: 16 }}>
              Analyzing...
            </Text>
          </View>
        ) : (
          <View style={styles.formContainer}>
            {/* 1. Name */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Item Name</Text>
              <View style={styles.formValueContainer}>
                <Text
                  style={styles.formValue}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.customName || item.data?.name || "—"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 2. Category */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Category</Text>
              <View style={styles.formValueContainer}>
                <Text
                  style={styles.formValue}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.data?.category}{" "}
                  {item.data?.subCategory ? `> ${item.data.subCategory}` : ""}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 3. Brand */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Brand / Design</Text>
              <View style={styles.formValueContainer}>
                <Text style={styles.formValue} numberOfLines={1} ellipsizeMode="tail">
                  {item.data?.brand || "—"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 3.5 Rating */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Rating</Text>
              <View style={styles.formValueContainer}>
                <Text style={styles.formValue}>
                  {item.data?.rating ? "⭐".repeat(item.data.rating) : "⭐⭐⭐⭐⭐"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 4. Color */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Color</Text>
              <View style={styles.formValueContainer}>
                <View
                  style={[
                    styles.colorDot,
                    { backgroundColor: item.data?.colorHex || "#FFFFFF" },
                  ]}
                />
                <Text style={styles.formValue}>
                  {item.data?.primaryColor || "Unknown"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 4. Season */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Season</Text>
              <View style={styles.formValueContainer}>
                <Text style={styles.formValue}>
                  {item.data?.season?.join(", ") || "All Season"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 5. Occasion */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Occasion</Text>
              <View style={styles.formValueContainer}>
                <Text
                  style={styles.formValue}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.data?.occasion?.join(", ") || "Casual"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 6. Care Instructions */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Care Instructions</Text>
              <View style={styles.formValueContainer}>
                <Text
                  style={styles.formValue}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.data?.careInstructions || "—"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
            {/* 7. Notes */}
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Notes</Text>
              <View style={styles.formValueContainer}>
                <Text
                  style={styles.formValue}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.data?.notes || "—"}
                </Text>
                <IconChevronDown size={16} color="#9CA3AF" />
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
});

function SimpleView({
  items,
  currentIndex,
  onIndexChange,
  onNext,
  isLast,
  onUpdateItem,
}: any) {
  const listRef = useRef<any>(null);

  useEffect(() => {
    if (
      listRef.current &&
      items.length > 0 &&
      currentIndex >= 0 &&
      currentIndex < items.length
    ) {
      try {
        listRef.current.scrollToIndex({
          index: currentIndex,
          animated: true,
        });
      } catch {
        // ignore scroll error
      }
    }
  }, [currentIndex]);

  const handleScroll = useCallback(
    (event: any) => {
      const slideSize = event.nativeEvent.layoutMeasurement.width;
      if (!slideSize) return;
      const index = Math.round(event.nativeEvent.contentOffset.x / slideSize);
      if (index !== currentIndex && index >= 0 && index < items.length) {
        onIndexChange(index);
      }
    },
    [currentIndex, items.length, onIndexChange],
  );

  const renderItem = useCallback(
    ({ item }: { item: BatchItem }) => <SimpleViewSlide item={item} />,
    [],
  );

  return (
    <View style={{ flex: 1 }}>
      <FlashList
        ref={listRef}
        data={items}
        keyExtractor={(i) => i.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        renderItem={renderItem}
        style={{ flex: 1 }}
      />

      <View style={styles.bottomBar}>
        <Pressable
          style={[
            styles.saveBtn,
            items[currentIndex]?.status === "loading" && { opacity: 0.5 },
          ]}
          onPress={onNext}
          disabled={items[currentIndex]?.status === "loading"}
        >
          <Text style={styles.saveBtnText}>
            {isLast ? "Add to Closet" : "Next"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconBtn: {
    padding: 8,
  },
  toggleContainer: {
    backgroundColor: "#16181C",
    borderRadius: 8,
    padding: 6,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  toggleText: {
    color: "#E7E9EA",
    fontWeight: "600",
    fontSize: 14,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2F3336",
  },
  selectAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 5,
  },
  selectAllText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  deleteText: {
    color: "#F4212E",
    fontSize: 14,
    fontWeight: "600",
    marginRight: 10,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2F3336",
    gap: 16,
  },
  checkbox: {
    padding: 4,
  },
  skeletonRow: {
    flex: 1,
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
  },
  skeletonImage: {
    width: 60,
    height: 80,
    backgroundColor: "#16181C",
    borderRadius: 8,
  },
  skeletonDetails: {
    flex: 1,
    gap: 8,
  },
  skeletonLine1: {
    height: 16,
    width: "80%",
    backgroundColor: "#202327",
    borderRadius: 4,
  },
  skeletonLine2: {
    height: 16,
    width: "50%",
    backgroundColor: "#202327",
    borderRadius: 4,
  },
  errorRow: {
    flex: 1,
    justifyContent: "center",
  },
  successRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  imageContainer: {
    position: "relative",
  },
  itemImage: {
    width: 60,
    height: 80,
    borderRadius: 8,
    backgroundColor: "#16181C",
  },
  badgeIcon: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: "#7C6AFF",
    padding: 4,
    borderRadius: 12,
  },
  itemDetails: {
    flex: 1,
    gap: 4,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#202327",
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  categoryText: {
    color: "#E7E9EA",
    fontSize: 10,
    fontWeight: "600",
  },
  itemTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  itemSeason: {
    color: "#8B98A5",
    fontSize: 12,
  },
  carouselHeader: {
    alignItems: "center",
    marginBottom: 16,
  },
  carouselPill: {
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "#2F3336",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  carouselText: {
    color: "#E7E9EA",
    fontSize: 12,
    fontWeight: "600",
  },
  carouselImageContainer: {
    alignItems: "center",
    position: "relative",
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "#2F3336",
    borderRadius: 24,
    padding: 20,
    marginBottom: 32,
    height: 360,
  },
  carouselImage: {
    width: "100%",
    height: "100%",
  },
  carouselEditBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#202327",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2F3336",
  },
  carouselBtnText: {
    color: "#E7E9EA",
    fontSize: 12,
    fontWeight: "500",
  },
  formContainer: {
    gap: 24,
  },
  formRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  formLabel: {
    color: "#8B98A5",
    fontSize: 14,
  },
  formValueContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 1,
    paddingLeft: 16,
    gap: 8,
  },
  formValue: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    flexShrink: 1,
    textAlign: "right",
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2F3336",
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#2F3336",
    backgroundColor: "#000000",
  },
  saveBtn: {
    backgroundColor: "#EFF3F4",
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#0F1419",
    fontSize: 16,
    fontWeight: "700",
  },
});
