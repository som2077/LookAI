import {
  type CalendarOutfitEntry,
  useCalendarPlanStore,
} from "@/features/calendar/model/calendar-plan-store";
import {
  type SlotSelectionMap,
  buildSlotMapFromItemIds,
  resolveEntryWardrobeItems,
} from "@/features/calendar/model/outfit-slots";
import { EditorialDayLookCard } from "@/features/calendar/ui/EditorialDayLookCard";
import {
  SlotOutfitBuilderSheet,
  type SlotOutfitBuilderResult,
} from "@/features/calendar/ui/SlotOutfitBuilderSheet";
import { VisualOutfitCalendarGrid } from "@/features/calendar/ui/VisualOutfitCalendarGrid";
import { useLogWears } from "@/features/wardrobe/api/useLogWears";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { useWeatherStore } from "@/features/weather/model/weather-store";
import { useAuth } from "@/shared/auth";
import type { Occasion } from "@/shared/constants/occasions";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { COLORS } from "@/shared/theme/tokens";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { GlassSurface } from "@/shared/ui/GlassSurface";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { showToast } from "@/shared/ui/toast-store";
import { toLocalDateString } from "@/shared/utils/date";
import {
  IconArrowLeft,
  IconCalendarPlus,
  IconCamera,
  IconChevronRight,
  IconPlus,
} from "@tabler/icons-react-native";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const parseLocalDateKey = (dateKey: string): Date => {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
};

const formatReadableDate = (dateKey: string): string => {
  const date = parseLocalDateKey(dateKey);
  const todayKey = toLocalDateString(new Date());
  const prefix = dateKey === todayKey ? "Today" : SHORT_DAYS[date.getDay()];
  return `${prefix}, ${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
};

export default function CalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ selectedImages?: string }>();
  const { supabase } = useSupabase();
  const { userId } = useAuth();
  const { logWears } = useLogWears();

  const [headerHeight, setHeaderHeight] = useState(insets.top + 104);

  const selectedDateKey = useCalendarPlanStore((s) => s.selectedDateKey);
  const setSelectedDateKey = useCalendarPlanStore((s) => s.setSelectedDateKey);
  const entriesByDate = useCalendarPlanStore((s) => s.entriesByDate);
  const isLoadingMonth = useCalendarPlanStore((s) => s.isLoadingMonth);
  const isSavingEntry = useCalendarPlanStore((s) => s.isSavingEntry);
  const loadMonthEntries = useCalendarPlanStore((s) => s.loadMonthEntries);
  const seedFakeCalendarIfEmpty = useCalendarPlanStore(
    (s) => s.seedFakeCalendarIfEmpty,
  );
  const upsertPlannedEntry = useCalendarPlanStore((s) => s.upsertPlannedEntry);
  const deleteEntry = useCalendarPlanStore((s) => s.deleteEntry);
  const markAsWorn = useCalendarPlanStore((s) => s.markAsWorn);

  const wardrobeItems = useUserWardrobeStore((s) => s.items);
  const syncWithDatabase = useUserWardrobeStore((s) => s.syncWithDatabase);
  const weatherData = useWeatherStore((s) => s.data);

  const initialDate = useMemo(
    () => parseLocalDateKey(selectedDateKey),
    [selectedDateKey],
  );
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [viewMode, setViewMode] = useState<"month" | "week">("month");

  // Builder sheet draft state
  const [isBuilderVisible, setIsBuilderVisible] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [draftSlotMap, setDraftSlotMap] = useState<SlotSelectionMap>({});
  const [draftExtraImages, setDraftExtraImages] = useState<string[]>([]);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftOccasions, setDraftOccasions] = useState<Occasion[]>(["Casual"]);
  const [draftTime, setDraftTime] = useState(new Date());
  const [draftIsPlanned, setDraftIsPlanned] = useState(true);

  const todayKey = useMemo(() => toLocalDateString(new Date()), []);

  useEffect(() => {
    if (!supabase || !userId) {
      seedFakeCalendarIfEmpty();
      return;
    }
    void loadMonthEntries(supabase, userId, viewYear, viewMonth);
  }, [
    loadMonthEntries,
    seedFakeCalendarIfEmpty,
    supabase,
    userId,
    viewYear,
    viewMonth,
  ]);

  useEffect(() => {
    if (userId && wardrobeItems.length === 0) {
      void syncWithDatabase(userId);
    }
  }, [syncWithDatabase, userId, wardrobeItems.length]);

  useEffect(() => {
    if (!params.selectedImages) return;
    try {
      const imgs = JSON.parse(params.selectedImages);
      if (Array.isArray(imgs) && imgs.length > 0) {
        setEditingEntryId(null);
        setDraftSlotMap({});
        setDraftExtraImages(imgs.slice(0, 3));
        setDraftCaption("");
        setDraftOccasions(["Casual"]);
        setDraftTime(new Date());
        setDraftIsPlanned(true);
        setIsBuilderVisible(true);
      }
    } catch (e) {
      console.error("Failed to parse selectedImages", e);
    }
  }, [params.selectedImages]);

  const handleSelectDateKey = useCallback(
    (dateKey: string) => {
      setSelectedDateKey(dateKey);
      const parsed = parseLocalDateKey(dateKey);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    },
    [setSelectedDateKey],
  );

  const jumpToToday = useCallback(() => {
    const now = new Date();
    setSelectedDateKey(toLocalDateString(now));
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  }, [setSelectedDateKey]);

  const shiftMonth = useCallback(
    (deltaMonths: number) => {
      const next = new Date(viewYear, viewMonth + deltaMonths, 1);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    },
    [viewMonth, viewYear],
  );

  const shiftWeek = useCallback(
    (deltaDays: number) => {
      const next = parseLocalDateKey(selectedDateKey);
      next.setDate(next.getDate() + deltaDays);
      handleSelectDateKey(toLocalDateString(next));
    },
    [handleSelectDateKey, selectedDateKey],
  );

  const openAddPlanModal = useCallback(
    (dateKeyOverride?: string) => {
      if (dateKeyOverride) {
        handleSelectDateKey(dateKeyOverride);
      }
      setEditingEntryId(null);
      setDraftSlotMap({});
      setDraftExtraImages([]);
      setDraftCaption("");
      setDraftOccasions(["Casual"]);
      setDraftTime(new Date());
      setDraftIsPlanned(true);
      setIsBuilderVisible(true);
    },
    [handleSelectDateKey],
  );

  const openEditPlanModal = useCallback(
    (entry: CalendarOutfitEntry) => {
      const linkedSlotMap = buildSlotMapFromItemIds(
        entry.itemIds,
        wardrobeItems,
      );
      const linkedUrls = new Set(
        resolveEntryWardrobeItems(entry, wardrobeItems)
          .map((item) => item.imageUrl || item.originalImageUrl)
          .filter(Boolean) as string[],
      );
      const nonSlotImages = (
        entry.images.length > 0
          ? entry.images
          : entry.imageUri
            ? [entry.imageUri]
            : []
      ).filter((uri) => !linkedUrls.has(uri));

      const parsedOccasions = entry.occasion
        ? (entry.occasion
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean) as Occasion[])
        : (["Casual"] as Occasion[]);

      setEditingEntryId(entry.id);
      setDraftSlotMap(linkedSlotMap);
      setDraftExtraImages(nonSlotImages.slice(0, 3));
      setDraftCaption(entry.description || entry.title || "");
      setDraftOccasions(
        parsedOccasions.length > 0 ? parsedOccasions : ["Casual"],
      );
      setDraftTime(entry.wornTime ? new Date(entry.wornTime) : new Date());
      setDraftIsPlanned(entry.isPlanned);
      setIsBuilderVisible(true);
    },
    [wardrobeItems],
  );

  const handlePickGalleryPhotos = useCallback(async (): Promise<string[]> => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 3,
    });
    if (!result.canceled && result.assets.length > 0) {
      return result.assets.map((asset) => asset.uri);
    }
    return [];
  }, []);

  const handleSaveLook = useCallback(
    async (result: SlotOutfitBuilderResult) => {
      const weatherSnapshot =
        selectedDateKey === todayKey && weatherData
          ? {
              condition: weatherData.condition,
              temp: String(Math.round(weatherData.temperatureCelsius)),
            }
          : undefined;

      try {
        await upsertPlannedEntry(
          supabase,
          userId,
          selectedDateKey,
          {
            ...result,
            weather: weatherSnapshot,
          },
          editingEntryId ?? undefined,
        );

        // Auto-update wear counts if logged directly as already worn (skip non-UUID fake items)
        const trackableItemIds = result.itemIds.filter(
          (id) => !id.startsWith("fake-"),
        );
        if (
          !result.isPlanned &&
          trackableItemIds.length > 0 &&
          !editingEntryId
        ) {
          await logWears(trackableItemIds, parseLocalDateKey(selectedDateKey));
        }

        mixpanelAnalytics.captureEvent("outfit_plan_created", {
          occasion: result.occasion,
        });

        setIsBuilderVisible(false);
        setEditingEntryId(null);
        showToast(
          "success",
          editingEntryId
            ? "Look updated"
            : result.isPlanned
              ? "Outfit planned on calendar"
              : "Look logged & wears updated",
        );
      } catch (err: any) {
        Alert.alert("Could not save look", err?.message || "Please try again.");
      }
    },
    [
      editingEntryId,
      logWears,
      selectedDateKey,
      supabase,
      todayKey,
      upsertPlannedEntry,
      userId,
      weatherData,
    ],
  );

  const handleMarkAsWorn = useCallback(
    async (entry: CalendarOutfitEntry) => {
      try {
        const updated = await markAsWorn(
          supabase,
          userId,
          selectedDateKey,
          entry.id,
        );
        const trackableItemIds = (updated?.itemIds ?? []).filter(
          (id) => !id.startsWith("fake-"),
        );
        if (trackableItemIds.length > 0) {
          await logWears(trackableItemIds, parseLocalDateKey(selectedDateKey));
        }
        showToast(
          "success",
          updated && updated.itemIds.length > 0
            ? `Marked worn · ${updated.itemIds.length} piece wear count updated`
            : "Marked as worn",
        );
      } catch (err: any) {
        Alert.alert(
          "Could not update look",
          err?.message || "Please try again.",
        );
      }
    },
    [logWears, markAsWorn, selectedDateKey, supabase, userId],
  );

  const handleDeleteEntry = useCallback(
    (entry: CalendarOutfitEntry) => {
      Alert.alert(
        "Remove Outfit?",
        `Remove "${entry.title}" from ${formatReadableDate(selectedDateKey)}?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              try {
                await deleteEntry(supabase, userId, selectedDateKey, entry.id);
                showToast("info", "Removed from calendar");
              } catch (err: any) {
                Alert.alert(
                  "Error",
                  err?.message || "Could not remove outfit.",
                );
              }
            },
          },
        ],
      );
    },
    [deleteEntry, selectedDateKey, supabase, userId],
  );

  const selectedDayEntries = useMemo(
    () => entriesByDate[selectedDateKey] ?? [],
    [entriesByDate, selectedDateKey],
  );
  const plannedEntries = useMemo(
    () => selectedDayEntries.filter((e) => e.isPlanned),
    [selectedDayEntries],
  );
  const loggedEntries = useMemo(
    () => selectedDayEntries.filter((e) => !e.isPlanned),
    [selectedDayEntries],
  );

  return (
    <AppGradientBackground>
      <SafeAreaView style={styles.root} edges={["bottom"]}>
        <StatusBar style="light" />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: headerHeight + 12,
            paddingBottom: 44,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Minimal Glass Calendar Grid */}
          <VisualOutfitCalendarGrid
            viewMode={viewMode}
            viewYear={viewYear}
            viewMonth={viewMonth}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            entriesByDate={entriesByDate}
            wardrobeItems={wardrobeItems}
            onSelectDateKey={handleSelectDateKey}
            onShiftMonth={shiftMonth}
            onShiftWeek={shiftWeek}
            onQuickAddForDate={(dateKey) => openAddPlanModal(dateKey)}
          />

          {/* Settings-style section divider */}
          <View style={styles.sectionDivider} />

          {/* Selected Day Header (Settings & activity style) */}
          <View style={styles.agendaHeader}>
            <View>
              <Text style={styles.agendaSectionLabel}>
                {formatReadableDate(selectedDateKey)}
              </Text>
              <Text style={styles.agendaSubtitle}>
                {selectedDayEntries.length === 0
                  ? "Nothing planned yet"
                  : `${plannedEntries.length} planned · ${loggedEntries.length} worn`}
              </Text>
            </View>

            <View style={styles.agendaActions}>
              <TouchableOpacity
                onPress={() => openAddPlanModal()}
                style={styles.planBtn}
              >
                <IconPlus size={14} color="#0F1419" strokeWidth={2.4} />
                <Text style={styles.planBtnText}>Plan</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  router.push("/(root)/log-outfit/camera" as never)
                }
                style={styles.logBtn}
              >
                <IconCamera size={14} color="#E7E9EA" strokeWidth={2} />
                <Text style={styles.logBtnText}>Fit Check</Text>
              </TouchableOpacity>
            </View>
          </View>

          {isLoadingMonth && selectedDayEntries.length === 0 ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <InstagramLoader size={34} />
            </View>
          ) : selectedDayEntries.length === 0 ? (
            <GlassSurface
              variant="card"
              intensity={42}
              borderRadius={20}
              overlayColor="rgba(22, 24, 28, 0.54)"
              style={styles.emptyGlassCard}
            >
              <TouchableOpacity
                onPress={() => openAddPlanModal()}
                activeOpacity={0.7}
                style={styles.settingStyleRow}
              >
                <View style={styles.settingRowIcon}>
                  <IconCalendarPlus size={21} color="#FFFFFF" strokeWidth={1.7} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingRowTitle}>Plan a look</Text>
                  <Text style={styles.settingRowSubtitle}>
                    Pick pieces from your wardrobe for this day
                  </Text>
                </View>
                <IconChevronRight size={18} color="#9CA3AF" strokeWidth={1.8} />
              </TouchableOpacity>

              <View style={styles.rowHairline} />

              <TouchableOpacity
                onPress={() =>
                  router.push("/(root)/log-outfit/camera" as never)
                }
                activeOpacity={0.7}
                style={styles.settingStyleRow}
              >
                <View style={styles.settingRowIcon}>
                  <IconCamera size={21} color="#FFFFFF" strokeWidth={1.7} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingRowTitle}>Snap a fit check</Text>
                  <Text style={styles.settingRowSubtitle}>
                    Log what you wore and track piece wears
                  </Text>
                </View>
                <IconChevronRight size={18} color="#9CA3AF" strokeWidth={1.8} />
              </TouchableOpacity>
            </GlassSurface>
          ) : (
            <View style={{ gap: 12 }}>
              {plannedEntries.map((entry) => (
                <EditorialDayLookCard
                  key={entry.id}
                  entry={entry}
                  wardrobeItems={wardrobeItems}
                  onEdit={() => openEditPlanModal(entry)}
                  onDelete={() => handleDeleteEntry(entry)}
                  onMarkAsWorn={() => handleMarkAsWorn(entry)}
                  onPressPiece={(itemId) =>
                    router.push(`/(root)/cloth-details/${itemId}` as never)
                  }
                />
              ))}

              {loggedEntries.map((entry) => (
                <EditorialDayLookCard
                  key={entry.id}
                  entry={entry}
                  wardrobeItems={wardrobeItems}
                  onEdit={() => openEditPlanModal(entry)}
                  onDelete={() => handleDeleteEntry(entry)}
                  onPressPiece={(itemId) =>
                    router.push(`/(root)/cloth-details/${itemId}` as never)
                  }
                />
              ))}
            </View>
          )}
        </ScrollView>

        {/* Sticky Frosted-Glass Header (matches Settings and activity) */}
        <View
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - headerHeight) > 1) {
              setHeaderHeight(h);
            }
          }}
          style={[styles.stickyHeader, { paddingTop: insets.top }]}
        >
          <BlurView
            intensity={Platform.OS === "ios" ? 80 : 22}
            tint={
              Platform.OS === "ios" ? "systemUltraThinMaterialDark" : "dark"
            }
            blurReductionFactor={Platform.OS === "android" ? 2 : 1}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: "rgba(0, 0, 0, 0.44)" },
            ]}
          />

          {/* Top Action Bar */}
          <View style={styles.topBar}>
            <View style={styles.topLeft}>
              <Pressable
                onPress={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.navigate("/(root)/(tabs)" as never);
                  }
                }}
                hitSlop={10}
                accessibilityLabel="Back"
                style={{ paddingRight: 10, paddingVertical: 4 }}
              >
                <IconArrowLeft size={23} color="#FFFFFF" strokeWidth={2} />
              </Pressable>
              <View>
                <Text style={styles.headerTitle}>Calendar</Text>
                <Text style={styles.headerSubtitle}>
                  {MONTH_NAMES[viewMonth]} {viewYear}
                  {weatherData && selectedDateKey === todayKey
                    ? ` · ${Math.round(weatherData.temperatureCelsius)}°C`
                    : ""}
                </Text>
              </View>
            </View>

            <View style={styles.topActions}>
              {selectedDateKey !== todayKey ? (
                <TouchableOpacity onPress={jumpToToday} style={styles.todayChip}>
                  <Text style={styles.todayChipText}>Today</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={() => openAddPlanModal()}
                accessibilityLabel="Plan outfit"
                style={styles.addCircle}
              >
                <IconPlus size={18} color="#0F1419" strokeWidth={2.4} />
              </TouchableOpacity>
            </View>
          </View>

          {/* View Switcher & Minimal Legend */}
          <View style={styles.controlsRow}>
            <View style={styles.segmented}>
              <Pressable
                onPress={() => setViewMode("month")}
                style={[
                  styles.segmentBtn,
                  viewMode === "month" && styles.segmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    viewMode === "month" && styles.segmentTextActive,
                  ]}
                >
                  Month
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode("week")}
                style={[
                  styles.segmentBtn,
                  viewMode === "week" && styles.segmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    viewMode === "week" && styles.segmentTextActive,
                  ]}
                >
                  Week
                </Text>
              </Pressable>
            </View>

            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: COLORS.accentBlue },
                  ]}
                />
                <Text style={styles.legendText}>Worn</Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: COLORS.success }]}
                />
                <Text style={styles.legendText}>Planned</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Slot-Wise Outfit Builder Sheet */}
        <SlotOutfitBuilderSheet
          visible={isBuilderVisible}
          isSaving={isSavingEntry}
          editingEntryId={editingEntryId}
          selectedDateKey={selectedDateKey}
          readableDate={formatReadableDate(selectedDateKey)}
          wardrobeItems={wardrobeItems}
          initialSlotMap={draftSlotMap}
          initialExtraImages={draftExtraImages}
          initialCaption={draftCaption}
          initialOccasions={draftOccasions}
          initialTime={draftTime}
          initialIsPlanned={draftIsPlanned}
          onClose={() => setIsBuilderVisible(false)}
          onPickGalleryPhotos={handlePickGalleryPhotos}
          onSave={handleSaveLook}
        />
      </SafeAreaView>
    </AppGradientBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    overflow: "hidden",
    backgroundColor: "transparent",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.14)",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerTitle: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#9CA3AF",
    marginTop: 1,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  todayChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  todayChipText: {
    fontSize: 12.5,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
  },
  addCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EFF3F4",
    alignItems: "center",
    justifyContent: "center",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    borderRadius: 999,
    padding: 3,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  segmentBtn: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  segmentBtnActive: {
    backgroundColor: "#EFF3F4",
  },
  segmentText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#9CA3AF",
  },
  segmentTextActive: {
    color: "#0F1419",
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#9CA3AF",
  },
  sectionDivider: {
    height: 5,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    marginTop: 18,
  },
  agendaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  agendaSectionLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
  },
  agendaSubtitle: {
    fontSize: 12.5,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },
  agendaActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  planBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFF3F4",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  planBtnText: {
    fontSize: 12.5,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.14)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  logBtnText: {
    fontSize: 12.5,
    fontFamily: "Inter_600SemiBold",
    color: "#E7E9EA",
  },
  emptyGlassCard: {
    marginHorizontal: 16,
  },
  settingStyleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  settingRowIcon: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  settingRowTitle: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: "#FFFFFF",
  },
  settingRowSubtitle: {
    fontSize: 12.5,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },
  rowHairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255, 255, 255, 0.09)",
    marginLeft: 58,
  },
});
