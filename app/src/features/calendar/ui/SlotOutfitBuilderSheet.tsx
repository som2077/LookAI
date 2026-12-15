import {
  OUTFIT_SLOTS,
  type OutfitSlotId,
  type SlotSelectionMap,
  getWardrobeItemImage,
  getWardrobeItemLabel,
  isRecentlyWorn,
  pickAutoStyledSlots,
  resolveItemSlot,
} from "@/features/calendar/model/outfit-slots";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { OCCASIONS, type Occasion, getOccasionIcon } from "@/shared/constants/occasions";
import { COLORS } from "@/shared/theme/tokens";
import { GlassBottomSheet } from "@/shared/ui/GlassBottomSheet";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { formatTimeShort } from "@/shared/utils/date";
import {
  IconCalendarPlus,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconHanger,
  IconPhoto,
  IconPlus,
  IconSparkles,
  IconTag,
  IconX,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DatePicker from "react-native-date-picker";

export interface SlotOutfitBuilderResult {
  title: string;
  description: string;
  wornTimeIso: string;
  images: string[];
  itemIds: string[];
  occasion: string;
  isPlanned: boolean;
}

export interface SlotOutfitBuilderSheetProps {
  visible: boolean;
  isSaving: boolean;
  editingEntryId: string | null;
  selectedDateKey: string;
  readableDate: string;
  wardrobeItems: UserClothingItem[];
  initialSlotMap: SlotSelectionMap;
  initialExtraImages: string[];
  initialCaption: string;
  initialOccasions: Occasion[];
  initialTime: Date;
  initialIsPlanned: boolean;
  onClose: () => void;
  onPickGalleryPhotos: () => Promise<string[]>;
  onSave: (result: SlotOutfitBuilderResult) => void;
}

export function SlotOutfitBuilderSheet({
  visible,
  isSaving,
  editingEntryId,
  selectedDateKey,
  readableDate,
  wardrobeItems,
  initialSlotMap,
  initialExtraImages,
  initialCaption,
  initialOccasions,
  initialTime,
  initialIsPlanned,
  onClose,
  onPickGalleryPhotos,
  onSave,
}: SlotOutfitBuilderSheetProps) {
  const [activeSlot, setActiveSlot] = useState<OutfitSlotId | "all">("top");
  const [slotMap, setSlotMap] = useState<SlotSelectionMap>(initialSlotMap);
  const [extraImages, setExtraImages] = useState<string[]>(initialExtraImages);
  const [caption, setCaption] = useState(initialCaption);
  const [selectedOccasions, setSelectedOccasions] =
    useState<Occasion[]>(initialOccasions);
  const [selectedTime, setSelectedTime] = useState<Date>(initialTime);
  const [isPlanned, setIsPlanned] = useState<boolean>(initialIsPlanned);
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const [isOccasionVisible, setIsOccasionVisible] = useState(false);

  // Sync draft state whenever sheet opens for a new or edited entry
  useEffect(() => {
    if (!visible) return;
    setSlotMap(initialSlotMap);
    setExtraImages(initialExtraImages);
    setCaption(initialCaption);
    setSelectedOccasions(
      initialOccasions.length > 0 ? initialOccasions : ["Casual"],
    );
    setSelectedTime(initialTime);
    setIsPlanned(initialIsPlanned);
    setActiveSlot("top");
  }, [
    visible,
    initialSlotMap,
    initialExtraImages,
    initialCaption,
    initialOccasions,
    initialTime,
    initialIsPlanned,
  ]);

  const itemsById = useMemo(
    () => new Map(wardrobeItems.map((item) => [item.id, item])),
    [wardrobeItems],
  );

  const selectedIdsSet = useMemo(
    () => new Set(Object.values(slotMap).filter(Boolean) as string[]),
    [slotMap],
  );

  const filteredWardrobe = useMemo(() => {
    const withImage = wardrobeItems.filter((item) =>
      Boolean(getWardrobeItemImage(item)),
    );
    if (activeSlot === "all") return withImage;
    return withImage.filter(
      (item) => resolveItemSlot(item.category) === activeSlot,
    );
  }, [activeSlot, wardrobeItems]);

  const handleToggleItem = (item: UserClothingItem) => {
    const slot = resolveItemSlot(item.category);
    setSlotMap((prev) => {
      if (prev[slot] === item.id) {
        const next = { ...prev };
        delete next[slot];
        return next;
      }
      return { ...prev, [slot]: item.id };
    });
  };

  const handleClearSlot = (slot: OutfitSlotId) => {
    setSlotMap((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const handleAutoStyle = () => {
    const auto = pickAutoStyledSlots(
      wardrobeItems,
      selectedDateKey,
      selectedOccasions[0],
    );
    if (Object.keys(auto).length > 0) {
      setSlotMap(auto);
    }
  };

  const handleAddGallery = async () => {
    const uris = await onPickGalleryPhotos();
    if (uris.length > 0) {
      setExtraImages((prev) => Array.from(new Set([...prev, ...uris])).slice(0, 3));
    }
  };

  const handleSubmit = () => {
    const orderedIds: string[] = [];
    const slotImages: string[] = [];

    for (const slot of OUTFIT_SLOTS) {
      const id = slotMap[slot.id];
      if (!id) continue;
      orderedIds.push(id);
      const item = itemsById.get(id);
      const uri = item ? getWardrobeItemImage(item) : undefined;
      if (uri) slotImages.push(uri);
    }

    const mergedImages = Array.from(
      new Set([...slotImages, ...extraImages]),
    ).slice(0, 5);

    const [y, m, d] = selectedDateKey.split("-").map(Number);
    const baseDate = y && m && d ? new Date(y, m - 1, d) : new Date();
    const combinedTime = new Date(baseDate);
    combinedTime.setHours(
      selectedTime.getHours(),
      selectedTime.getMinutes(),
      0,
      0,
    );

    const autoTitle =
      orderedIds.length > 0
        ? `${selectedOccasions[0] || "Styled"} Look (${orderedIds.length})`
        : isPlanned
          ? "Planned Outfit"
          : "Logged Fit";

    onSave({
      title: caption.trim() || autoTitle,
      description: caption.trim(),
      wornTimeIso: combinedTime.toISOString(),
      images: mergedImages,
      itemIds: orderedIds,
      occasion:
        selectedOccasions.length > 0 ? selectedOccasions.join(", ") : "Casual",
      isPlanned,
    });
  };

  const selectedSlotCount = Object.values(slotMap).filter(Boolean).length;

  return (
    <GlassBottomSheet
      visible={visible}
      onClose={onClose}
      title={editingEntryId ? "Edit Look" : "Build Day Look"}
      subtitle={readableDate}
      keyboardAvoiding
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.sheetScroll}
      >
        {/* Editorial Slot Board Header + Auto-Style */}
        <View style={styles.boardHeader}>
          <View>
            <Text style={styles.sectionTitle}>Outfit Board</Text>
            <Text style={styles.sectionHint}>
              {selectedSlotCount === 0
                ? "Tap a slot below to assemble pieces"
                : `${selectedSlotCount} ${selectedSlotCount === 1 ? "piece" : "pieces"} linked · wear count tracked`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleAutoStyle}
            accessibilityLabel="Auto-Style Look"
            style={styles.autoStyleBtn}
          >
            <IconSparkles size={14} color="#0F1419" strokeWidth={2.2} />
            <Text style={styles.autoStyleText}>Auto-Style</Text>
          </TouchableOpacity>
        </View>

        {/* 5-Slot Horizontal Collage Board */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.slotBoardRow}
        >
          {OUTFIT_SLOTS.map((slot) => {
            const itemId = slotMap[slot.id];
            const item = itemId ? itemsById.get(itemId) : undefined;
            const img = item ? getWardrobeItemImage(item) : undefined;
            const isSlotFocused = activeSlot === slot.id;

            return (
              <Pressable
                key={slot.id}
                onPress={() => setActiveSlot(slot.id)}
                style={[
                  styles.slotTile,
                  isSlotFocused && styles.slotTileFocused,
                  Boolean(img) && styles.slotTileFilled,
                ]}
              >
                {img ? (
                  <>
                    <ExpoImage
                      source={{ uri: img }}
                      style={styles.slotImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <Pressable
                      onPress={() => handleClearSlot(slot.id)}
                      hitSlop={6}
                      accessibilityLabel={`Clear ${slot.shortLabel}`}
                      style={styles.clearSlotBtn}
                    >
                      <IconX size={11} color="#FFFFFF" strokeWidth={2.5} />
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.slotEmptyInner}>
                    <IconPlus size={15} color="#71767B" strokeWidth={2} />
                  </View>
                )}
                <View style={styles.slotLabelBar}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.slotLabelText,
                      isSlotFocused && { color: "#FFFFFF" },
                    ]}
                  >
                    {slot.shortLabel}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Slot Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          {OUTFIT_SLOTS.map((slot) => {
            const active = activeSlot === slot.id;
            return (
              <Pressable
                key={slot.id}
                onPress={() => setActiveSlot(slot.id)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {slot.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setActiveSlot("all")}
            style={[
              styles.filterPill,
              activeSlot === "all" && styles.filterPillActive,
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                activeSlot === "all" && styles.filterPillTextActive,
              ]}
            >
              All ({wardrobeItems.length})
            </Text>
          </Pressable>
        </ScrollView>

        {/* Wardrobe Picker Strip */}
        <View style={styles.wardrobeTray}>
          {filteredWardrobe.length === 0 ? (
            <View style={styles.wardrobeEmpty}>
              <IconHanger size={20} color="#71767B" strokeWidth={1.6} />
              <Text style={styles.wardrobeEmptyText}>
                No pieces in this category yet — tap All or attach a photo.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {filteredWardrobe.map((item) => {
                const uri = getWardrobeItemImage(item)!;
                const picked = selectedIdsSet.has(item.id);
                const recentlyWorn = isRecentlyWorn(item, selectedDateKey, 2);

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleToggleItem(item)}
                    style={[
                      styles.wardrobeCard,
                      picked && styles.wardrobeCardPicked,
                    ]}
                  >
                    <ExpoImage
                      source={{ uri }}
                      style={styles.wardrobeThumb}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <View style={styles.wardrobeTopBadges}>
                      <View style={styles.wearPill}>
                        <Text style={styles.wearPillText}>
                          {item.wearCount ?? 0}x
                        </Text>
                      </View>
                      {picked ? (
                        <View style={styles.pickedCheck}>
                          <IconCheck size={11} color="#0F1419" strokeWidth={3} />
                        </View>
                      ) : recentlyWorn ? (
                        <View
                          style={styles.recentDot}
                          accessibilityLabel="Recently worn"
                        />
                      ) : null}
                    </View>
                    <View style={styles.wardrobeCaptionWrap}>
                      <Text numberOfLines={1} style={styles.wardrobeCaption}>
                        {getWardrobeItemLabel(item)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Optional Extra Photo + Status Switch */}
        <View style={styles.quickToolsRow}>
          <TouchableOpacity
            onPress={handleAddGallery}
            style={styles.galleryChip}
          >
            <IconPhoto size={15} color={COLORS.textPrimary} strokeWidth={1.9} />
            <Text style={styles.galleryChipText}>
              Add Photo{extraImages.length > 0 ? ` (${extraImages.length})` : ""}
            </Text>
          </TouchableOpacity>

          <View style={styles.statusSegmented}>
            <Pressable
              onPress={() => setIsPlanned(true)}
              style={[styles.statusBtn, isPlanned && styles.statusBtnPlanned]}
            >
              <Text
                style={[
                  styles.statusBtnText,
                  isPlanned && { color: "#0F1419" },
                ]}
              >
                Planned
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setIsPlanned(false)}
              style={[styles.statusBtn, !isPlanned && styles.statusBtnWorn]}
            >
              <Text
                style={[
                  styles.statusBtnText,
                  !isPlanned && { color: "#FFFFFF" },
                ]}
              >
                Already Worn
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Extra Gallery Previews */}
        {extraImages.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.extraPreviewRow}
          >
            {extraImages.map((uri) => (
              <View key={uri} style={styles.extraThumbWrap}>
                <ExpoImage
                  source={{ uri }}
                  style={styles.extraThumb}
                  contentFit="cover"
                />
                <Pressable
                  onPress={() =>
                    setExtraImages((prev) => prev.filter((item) => item !== uri))
                  }
                  style={styles.removeExtraBtn}
                >
                  <IconX size={11} color="#FFFFFF" strokeWidth={2.5} />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : null}

        {/* Wear Time & Occasion Rows */}
        <TouchableOpacity
          onPress={() => setIsTimePickerVisible(true)}
          style={styles.sheetRow}
        >
          <View style={styles.sheetRowLeft}>
            <IconClock size={18} color={COLORS.textPrimary} strokeWidth={1.8} />
            <Text style={styles.sheetRowLabel}>Wear time</Text>
          </View>
          <View style={styles.sheetRowRight}>
            <Text style={styles.sheetRowValue}>
              {formatTimeShort(selectedTime)}
            </Text>
            <IconChevronDown size={16} color="#8B98A5" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setIsOccasionVisible(true)}
          style={styles.sheetRow}
        >
          <View style={styles.sheetRowLeft}>
            <IconTag size={18} color={COLORS.textPrimary} strokeWidth={1.8} />
            <Text style={styles.sheetRowLabel}>Occasion</Text>
          </View>
          <View style={styles.sheetRowRight}>
            <Text style={styles.sheetRowValue}>
              {selectedOccasions.length > 0
                ? selectedOccasions.join(", ")
                : "Casual"}
            </Text>
            <IconChevronDown size={16} color="#8B98A5" />
          </View>
        </TouchableOpacity>

        {/* Notes */}
        <Text style={styles.fieldLabel}>Notes / Look Name</Text>
        <TextInput
          placeholder="e.g., Gallery opening · monochrome trench..."
          placeholderTextColor="#71767B"
          value={caption}
          onChangeText={setCaption}
          multiline
          style={styles.captionInput}
        />

        {/* Save Action */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isSaving}
          style={[styles.saveBtn, isSaving && { opacity: 0.7 }]}
        >
          {isSaving ? (
            <InstagramLoader size={22} color="#0F1419" />
          ) : (
            <>
              <IconCalendarPlus size={18} color="#0F1419" strokeWidth={2.2} />
              <Text style={styles.saveBtnText}>
                {editingEntryId
                  ? "Save Changes"
                  : isPlanned
                    ? "Save to Calendar"
                    : "Log Worn Look"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Occasion Sub-sheet */}
      <GlassBottomSheet
        visible={isOccasionVisible}
        onClose={() => setIsOccasionVisible(false)}
        title="Select Occasion"
        subtitle="Pick up to 2 occasions"
      >
        <View style={{ paddingHorizontal: 20, paddingBottom: 24 }}>
          <View style={styles.occasionGrid}>
            {OCCASIONS.map((o) => {
              const picked = selectedOccasions.includes(o);
              return (
                <Pressable
                  key={o}
                  onPress={() => {
                    if (picked) {
                      setSelectedOccasions(
                        selectedOccasions.filter((x) => x !== o),
                      );
                    } else if (selectedOccasions.length < 2) {
                      setSelectedOccasions([...selectedOccasions, o]);
                    }
                  }}
                  style={[
                    styles.occasionChip,
                    picked && styles.occasionChipPicked,
                  ]}
                >
                  {getOccasionIcon(o, picked ? "#0F1419" : "#8B98A5")}
                  <Text
                    style={[
                      styles.occasionText,
                      picked && { color: "#0F1419" },
                    ]}
                  >
                    {o}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => setIsOccasionVisible(false)}
            style={styles.saveBtn}
          >
            <Text style={styles.saveBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </GlassBottomSheet>

      {/* Time Picker Modal */}
      <Modal
        visible={isTimePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsTimePickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.timeOverlay}
          activeOpacity={1}
          onPress={() => setIsTimePickerVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.timeCard}>
            <View style={styles.timeHeader}>
              <Text style={styles.timeTitle}>Choose Time</Text>
              <TouchableOpacity onPress={() => setIsTimePickerVisible(false)}>
                <IconX size={20} color="#8B98A5" />
              </TouchableOpacity>
            </View>
            <View style={{ alignItems: "center", paddingVertical: 6 }}>
              <DatePicker
                date={selectedTime}
                onDateChange={setSelectedTime}
                mode="time"
                theme="dark"
                locale="en-US"
                is24hourSource="locale"
              />
            </View>
            <View style={styles.timeFooter}>
              <TouchableOpacity
                onPress={() => setIsTimePickerVisible(false)}
                style={styles.timeDoneBtn}
              >
                <Text style={styles.timeDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </GlassBottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetScroll: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  boardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  sectionHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#8B98A5",
    marginTop: 2,
  },
  autoStyleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFF3F4",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  autoStyleText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
  slotBoardRow: {
    gap: 8,
    paddingTop: 12,
    paddingBottom: 4,
  },
  slotTile: {
    width: 68,
    height: 86,
    borderRadius: 14,
    backgroundColor: "#14161A",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255, 255, 255, 0.16)",
    overflow: "hidden",
    justifyContent: "space-between",
  },
  slotTileFocused: {
    borderStyle: "solid",
    borderColor: "#7C6AFF",
    borderWidth: 1.5,
  },
  slotTileFilled: {
    borderStyle: "solid",
    borderColor: "rgba(255, 255, 255, 0.22)",
  },
  slotImg: {
    width: "100%",
    height: 64,
  },
  clearSlotBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  slotEmptyInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  slotLabelBar: {
    height: 22,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  slotLabelText: {
    fontSize: 10.5,
    fontFamily: "Inter_600SemiBold",
    color: "#8B98A5",
  },
  filterPillsRow: {
    gap: 7,
    paddingTop: 12,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  filterPillActive: {
    backgroundColor: "#EFF3F4",
    borderColor: "#EFF3F4",
  },
  filterPillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#8B98A5",
  },
  filterPillTextActive: {
    color: "#0F1419",
  },
  wardrobeTray: {
    marginTop: 10,
    padding: 10,
    borderRadius: 16,
    backgroundColor: "#101216",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  wardrobeEmpty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 6,
  },
  wardrobeEmptyText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#8B98A5",
    textAlign: "center",
  },
  wardrobeCard: {
    width: 82,
    height: 104,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
  },
  wardrobeCardPicked: {
    borderColor: "#EFF3F4",
    borderWidth: 2,
  },
  wardrobeThumb: {
    width: "100%",
    height: 80,
  },
  wardrobeTopBadges: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wearPill: {
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  wearPillText: {
    fontSize: 9.5,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  pickedCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EFF3F4",
    alignItems: "center",
    justifyContent: "center",
  },
  recentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F59E0B",
    borderWidth: 1,
    borderColor: "#000000",
  },
  wardrobeCaptionWrap: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 5,
    backgroundColor: "#16181C",
  },
  wardrobeCaption: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: "#D1D5DB",
  },
  quickToolsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 14,
  },
  galleryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
  },
  galleryChipText: {
    fontSize: 12.5,
    fontFamily: "Inter_600SemiBold",
    color: "#E7E9EA",
  },
  statusSegmented: {
    flexDirection: "row",
    backgroundColor: "#14161A",
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  statusBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBtnPlanned: {
    backgroundColor: "#00BA7C",
  },
  statusBtnWorn: {
    backgroundColor: "#1D9BF0",
  },
  statusBtnText: {
    fontSize: 11.5,
    fontFamily: "Inter_700Bold",
    color: "#8B98A5",
  },
  extraPreviewRow: {
    gap: 8,
    paddingTop: 10,
  },
  extraThumbWrap: {
    width: 58,
    height: 58,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#16181C",
  },
  extraThumb: {
    width: "100%",
    height: "100%",
  },
  removeExtraBtn: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    marginTop: 4,
  },
  sheetRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheetRowLabel: {
    fontSize: 14.5,
    fontFamily: "Inter_500Medium",
    color: "#E7E9EA",
  },
  sheetRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sheetRowValue: {
    fontSize: 13.5,
    fontFamily: "Inter_600SemiBold",
    color: "#8B98A5",
  },
  fieldLabel: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#8B98A5",
  },
  captionInput: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    fontFamily: "Inter_500Medium",
    color: "#FFFFFF",
    textAlignVertical: "top",
  },
  saveBtn: {
    marginTop: 18,
    backgroundColor: "#EFF3F4",
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
  occasionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 8,
  },
  occasionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
  },
  occasionChipPicked: {
    backgroundColor: "#EFF3F4",
    borderColor: "#EFF3F4",
  },
  occasionText: {
    fontSize: 13.5,
    fontFamily: "Inter_600SemiBold",
    color: "#8B98A5",
  },
  timeOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  timeCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#121418",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  timeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.10)",
  },
  timeTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  timeFooter: {
    padding: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.10)",
  },
  timeDoneBtn: {
    backgroundColor: "#EFF3F4",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  timeDoneText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
});
