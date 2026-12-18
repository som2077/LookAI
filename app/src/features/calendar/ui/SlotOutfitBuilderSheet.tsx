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
import type { UserClothingItem, UserOutfit } from "@/features/wardrobe/model/user-wardrobe-store";
import type { CalendarForecast } from "@/features/calendar/model/calendar-weather";
import type { CalendarReminderMode } from "@/features/calendar/model/calendar-reminders";
import type { CalendarOutfitEntry } from "@/features/calendar/model/calendar-plan-store";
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
  Alert,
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
  reminderMode: CalendarReminderMode;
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
  initialReminderMode: CalendarReminderMode;
  forecast: CalendarForecast | null;
  savedOutfits: UserOutfit[];
  recentLook: CalendarOutfitEntry | null;
  onScheduleSavedOutfit: (outfit: UserOutfit) => void;
  unavailableItemIds: ReadonlySet<string>;
  onToggleLaundry: (item: UserClothingItem) => void;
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
  initialReminderMode,
  forecast,
  savedOutfits,
  recentLook,
  onScheduleSavedOutfit,
  unavailableItemIds,
  onToggleLaundry,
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
  const [reminderMode, setReminderMode] = useState<CalendarReminderMode>(initialReminderMode);
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const [isOccasionVisible, setIsOccasionVisible] = useState(false);
  const [isReminderVisible, setIsReminderVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showSavedOutfits, setShowSavedOutfits] = useState(false);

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
    setReminderMode(initialReminderMode);
    setActiveSlot("top");
    setShowDetails(Boolean(editingEntryId));
    setShowSavedOutfits(false);
  }, [
    visible,
    initialSlotMap,
    initialExtraImages,
    initialCaption,
    initialOccasions,
    initialTime,
    initialIsPlanned,
    initialReminderMode,
    editingEntryId,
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
      forecast,
      unavailableItemIds,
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
    const selectedUnavailable = Object.values(slotMap).filter(
      (id): id is string => Boolean(id) && unavailableItemIds.has(id!),
    );
    const selectedLaundry = Object.values(slotMap).filter((id) =>
      wardrobeItems.some((item) => item.id === id && item.annotations?.laundryStatus === "in_laundry"),
    );
    if (selectedUnavailable.length || selectedLaundry.length) {
      Alert.alert(
        "Check your pieces",
        `${selectedLaundry.length} in laundry · ${selectedUnavailable.length} already planned for this day. Save anyway?`,
        [
          { text: "Review", style: "cancel" },
          { text: "Save anyway", onPress: submitLook },
        ],
      );
      return;
    }
    submitLook();
  };

  const submitLook = () => {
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
      reminderMode: isPlanned ? reminderMode : "off",
    });
  };

  const selectedSlotCount = Object.values(slotMap).filter(Boolean).length;
  const cannotSave = selectedSlotCount === 0 && extraImages.length === 0;

  return (
    <GlassBottomSheet
      visible={visible}
      onClose={onClose}
      title={editingEntryId ? "Edit outfit" : "Plan outfit"}
      subtitle={readableDate}
      keyboardAvoiding
      surface="solid"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.sheetScroll}
      >
        {forecast ? (
          <Text style={styles.forecastLine}>
            {forecast.lowC}–{forecast.highC}° · {forecast.condition} · {forecast.rainChance}% rain
          </Text>
        ) : null}
        <View style={styles.quickStartRow}>
          <Pressable onPress={handleAutoStyle} accessibilityRole="button" style={styles.quickStartPrimary}>
            <IconSparkles size={14} color="#0F1419" strokeWidth={2} />
            <Text style={styles.quickStartPrimaryText}>Auto style</Text>
          </Pressable>
          {recentLook ? (
            <Pressable
              onPress={() => {
                onScheduleSavedOutfit({ id: recentLook.id, name: recentLook.title, itemIds: recentLook.itemIds, occasion: recentLook.occasion, createdAt: recentLook.wornTime });
                onClose();
              }}
              accessibilityRole="button"
              style={styles.quickStartSecondary}
            >
              <Text style={styles.quickStartSecondaryText}>Repeat last</Text>
            </Pressable>
          ) : null}
          {savedOutfits.length > 0 ? (
            <Pressable onPress={() => setShowSavedOutfits((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: showSavedOutfits }} style={styles.quickStartSecondary}>
              <Text style={styles.quickStartSecondaryText}>Saved looks</Text>
            </Pressable>
          ) : null}
        </View>
        {showSavedOutfits ? (
          <View style={styles.savedList}>
            {savedOutfits.map((outfit) => (
              <Pressable key={outfit.id} onPress={() => { onScheduleSavedOutfit(outfit); onClose(); }} style={styles.savedListRow} accessibilityRole="button">
                <Text numberOfLines={1} style={styles.savedListText}>{outfit.name}</Text>
                <Text style={styles.savedListMeta}>Schedule</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.boardHeader}>
          <Text style={styles.sectionTitle}>Your outfit</Text>
          <Text style={styles.sectionHint}>{selectedSlotCount} selected</Text>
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

        <View style={styles.wardrobeHeading}>
          <Text style={styles.wardrobeHeadingText}>
            {activeSlot === "all" ? "All pieces" : OUTFIT_SLOTS.find((slot) => slot.id === activeSlot)?.label}
          </Text>
          <Pressable onPress={() => setActiveSlot(activeSlot === "all" ? "top" : "all")} accessibilityRole="button">
            <Text style={styles.browseAllText}>{activeSlot === "all" ? "Show selected slot" : "Browse all"}</Text>
          </Pressable>
        </View>

        {/* Wardrobe Picker Strip */}
        <View style={styles.wardrobeTray}>
          {filteredWardrobe.length === 0 ? (
            <View style={styles.wardrobeEmpty}>
              <IconHanger size={20} color="#71767B" strokeWidth={1.6} />
              <Text style={styles.wardrobeEmptyText}>
                No pieces in this category yet.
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
                    onLongPress={() => onToggleLaundry(item)}
                    accessibilityHint="Long press to change laundry status"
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
                    {item.annotations?.laundryStatus === "in_laundry" || unavailableItemIds.has(item.id) ? (
                      <Text style={{ color: "#FBBF24", fontSize: 10, paddingHorizontal: 5 }}>
                        {item.annotations?.laundryStatus === "in_laundry" ? "In laundry" : "Already planned"}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <Text style={styles.laundryHint}>Hold a piece to change its laundry status</Text>

        <Pressable onPress={() => setShowDetails((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: showDetails }} style={styles.detailsToggle}>
          <View>
            <Text style={styles.detailsTitle}>Details</Text>
            <Text style={styles.detailsSummary}>
              {selectedOccasions[0] || "Casual"} · {formatTimeShort(selectedTime)}{isPlanned && reminderMode !== "off" ? " · Reminder on" : ""}
            </Text>
          </View>
          <IconChevronDown size={18} color="#8B98A5" style={{ transform: [{ rotate: showDetails ? "180deg" : "0deg" }] }} />
        </Pressable>

        {showDetails ? <>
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

        {isPlanned ? (
          <TouchableOpacity onPress={() => setIsReminderVisible(true)} style={styles.sheetRow} accessibilityRole="button">
            <View style={styles.sheetRowLeft}>
              <IconClock size={18} color={COLORS.textPrimary} strokeWidth={1.8} />
              <Text style={styles.sheetRowLabel}>Reminder</Text>
            </View>
            <View style={styles.sheetRowRight}>
              <Text style={styles.sheetRowValue}>
                {reminderMode === "off" ? "Off" : reminderMode === "evening" ? "Evening before" : "Morning of"}
              </Text>
              <IconChevronDown size={16} color="#8B98A5" />
            </View>
          </TouchableOpacity>
        ) : null}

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
        </> : null}

        {/* Save Action */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isSaving || cannotSave}
          accessibilityState={{ disabled: isSaving || cannotSave }}
          style={[styles.saveBtn, (isSaving || cannotSave) && { opacity: 0.45 }]}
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

      <GlassBottomSheet
        visible={isReminderVisible}
        onClose={() => setIsReminderVisible(false)}
        title="Outfit reminder"
        subtitle="Choose when to get a reminder"
      >
        <View style={{ paddingHorizontal: 20, paddingBottom: 25 }}>
          {([
            ["off", "Off"],
            ["evening", "Evening before"],
            ["morning", "Morning of"],
          ] as const).map(([mode, label]) => (
            <Pressable
              key={mode}
              onPress={() => { setReminderMode(mode); setIsReminderVisible(false); }}
              accessibilityRole="radio"
              accessibilityState={{ selected: reminderMode === mode }}
              style={styles.reminderOption}
            >
              <Text style={styles.reminderOptionText}>{label}</Text>
              {reminderMode === mode ? <IconCheck size={18} color={COLORS.textPrimary} /> : null}
            </Pressable>
          ))}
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
  forecastLine: {
    color: "#9CA3AF",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 16,
  },
  quickStartRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  quickStartPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFF3F4",
    borderRadius: 12,
    paddingHorizontal: 11,
    minHeight: 38,
  },
  quickStartPrimaryText: {
    color: "#0F1419",
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  quickStartSecondary: {
    justifyContent: "center",
    borderRadius: 12,
    paddingHorizontal: 11,
    minHeight: 38,
    backgroundColor: "#202327",
  },
  quickStartSecondaryText: {
    color: "#E7E9EA",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  savedList: {
    backgroundColor: "#1A1D22",
    borderRadius: 14,
    marginBottom: 18,
    overflow: "hidden",
  },
  savedListRow: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#30343B",
  },
  savedListText: { flex: 1, color: "#E7E9EA", fontSize: 13 },
  savedListMeta: { color: "#9CA3AF", fontSize: 11 },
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
    borderColor: "#EFF3F4",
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
  wardrobeHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
    marginBottom: 8,
  },
  wardrobeHeadingText: { color: "#E7E9EA", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  browseAllText: { color: "#9CA3AF", fontSize: 12, fontFamily: "Inter_500Medium" },
  wardrobeTray: {
    marginTop: 0,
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
  laundryHint: {
    color: "#71767B",
    fontSize: 10.5,
    marginTop: 7,
    marginBottom: 15,
  },
  detailsToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 58,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#2F3336",
    marginBottom: 15,
  },
  detailsTitle: { color: "#E7E9EA", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  detailsSummary: { color: "#8B98A5", fontSize: 11.5, marginTop: 3 },
  reminderOption: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#2F3336",
  },
  reminderOptionText: { color: "#E7E9EA", fontSize: 14 },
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
