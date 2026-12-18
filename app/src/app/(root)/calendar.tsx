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
import { fetchCalendarForecast, type CalendarForecast } from "@/features/calendar/model/calendar-weather";
import {
  getCalendarReminderMode,
  removeCalendarReminder,
  saveCalendarReminder,
  type CalendarReminderMode,
} from "@/features/calendar/model/calendar-reminders";
import { useLogWears } from "@/features/wardrobe/api/useLogWears";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import type { UserOutfit } from "@/features/wardrobe/model/user-wardrobe-store";
import { useWeatherStore } from "@/features/weather/model/weather-store";
import { useAuth } from "@/shared/auth";
import type { Occasion } from "@/shared/constants/occasions";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { COLORS } from "@/shared/theme/tokens";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { showToast } from "@/shared/ui/toast-store";
import { toLocalDateString } from "@/shared/utils/date";
import {
  IconArrowLeft,
  IconPlus,
} from "@tabler/icons-react-native";
import * as ImagePicker from "expo-image-picker";
import DatePicker from "react-native-date-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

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
  const savedOutfits = useUserWardrobeStore((s) => s.outfits);
  const updateWardrobeItem = useUserWardrobeStore((s) => s.updateItem);
  const syncWithDatabase = useUserWardrobeStore((s) => s.syncWithDatabase);
  const weatherData = useWeatherStore((s) => s.data);
  const fetchWeather = useWeatherStore((s) => s.fetchWeather);
  const [forecastByDate, setForecastByDate] = useState<Record<string, CalendarForecast>>({});
  const [draftReminderMode, setDraftReminderMode] = useState<CalendarReminderMode>("off");
  const [copySource, setCopySource] = useState<CalendarOutfitEntry | null>(null);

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
  const selectedForecast = forecastByDate[selectedDateKey] ?? null;

  useEffect(() => {
    if (!weatherData) void fetchWeather();
  }, [weatherData, fetchWeather]);

  useEffect(() => {
    if (weatherData?.latitude == null || weatherData.longitude == null) return;
    let active = true;
    void fetchCalendarForecast(weatherData.latitude, weatherData.longitude)
      .then((forecast) => { if (active) setForecastByDate(forecast); })
      .catch(() => { if (active) setForecastByDate({}); });
    return () => { active = false; };
  }, [weatherData?.latitude, weatherData?.longitude]);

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
        setDraftReminderMode("off");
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
      const selectedDay = parseLocalDateKey(selectedDateKey).getDate();
      const lastDay = new Date(
        next.getFullYear(),
        next.getMonth() + 1,
        0,
      ).getDate();
      next.setDate(Math.min(selectedDay, lastDay));
      handleSelectDateKey(toLocalDateString(next));
    },
    [handleSelectDateKey, selectedDateKey, viewMonth, viewYear],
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
      setDraftReminderMode("off");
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
      setDraftReminderMode("off");
      void getCalendarReminderMode(entry.id).then(setDraftReminderMode);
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
      const weatherSnapshot = selectedForecast
        ? { condition: selectedForecast.condition, temp: String(selectedForecast.highC) }
        : selectedDateKey === todayKey && weatherData
          ? {
              condition: weatherData.condition,
              temp: String(Math.round(weatherData.temperatureCelsius)),
            }
          : undefined;

      try {
        const savedEntry = await upsertPlannedEntry(
          supabase,
          userId,
          selectedDateKey,
          {
            ...result,
            weather: weatherSnapshot,
          },
          editingEntryId ?? undefined,
        );

        if (savedEntry) {
          try {
            const reminderResult = result.isPlanned
              ? await saveCalendarReminder(
                  savedEntry.id, result.reminderMode, selectedDateKey,
                  savedEntry.title, savedEntry.wornTime,
                )
              : (await removeCalendarReminder(savedEntry.id), "off");
            if (reminderResult === "permission_denied") {
              showToast("info", "Outfit saved. Enable notifications for reminders.");
            } else if (reminderResult === "past") {
              showToast("info", "Outfit saved. Reminder time has passed.");
            }
          } catch {
            showToast("info", "Outfit saved, but reminder could not be set.");
          }
        }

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
      selectedForecast,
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
        await removeCalendarReminder(entry.id).catch(() => {});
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
                await removeCalendarReminder(entry.id).catch(() => {});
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
  const unavailableItemIds = useMemo(() => new Set(
    selectedDayEntries
      .filter((entry) => entry.isPlanned && entry.id !== editingEntryId)
      .flatMap((entry) => entry.itemIds),
  ), [selectedDayEntries, editingEntryId]);
  const lastLook = useMemo(() => Object.entries(entriesByDate)
    .filter(([date]) => date < selectedDateKey)
    .sort(([a], [b]) => b.localeCompare(a))
    .flatMap(([, entries]) => entries)
    .find((entry) => entry.itemIds.length > 0 && !entry.id.startsWith("fake-")), [entriesByDate, selectedDateKey]);

  const handleScheduleSavedOutfit = useCallback((outfit: UserOutfit) => {
    const availableIds = outfit.itemIds.filter((id) => wardrobeItems.some((item) => item.id === id));
    if (availableIds.length === 0) {
      Alert.alert("Outfit unavailable", "Its wardrobe pieces are no longer available.");
      return;
    }
    const schedule = async () => {
      const wearTime = parseLocalDateKey(selectedDateKey);
      wearTime.setHours(9, 0, 0, 0);
      try {
        await upsertPlannedEntry(supabase, userId, selectedDateKey, {
          title: outfit.name,
          description: outfit.name,
          wornTimeIso: wearTime.toISOString(),
          images: wardrobeItems.filter((item) => availableIds.includes(item.id)).map((item) => item.imageUrl || item.originalImageUrl || "").filter(Boolean),
          itemIds: availableIds,
          occasion: outfit.occasion || "Casual",
          isPlanned: true,
          weather: selectedForecast ? { condition: selectedForecast.condition, temp: String(selectedForecast.highC) } : undefined,
        });
        showToast("success", "Saved outfit planned");
      } catch (error: any) {
        Alert.alert("Could not plan outfit", error?.message || "Please try again.");
      }
    };
    const conflicts = availableIds.filter((id) => unavailableItemIds.has(id) || wardrobeItems.some((item) => item.id === id && item.annotations?.laundryStatus === "in_laundry"));
    if (conflicts.length > 0) {
      Alert.alert("Check your pieces", `${conflicts.length} piece(s) are in laundry or already planned today. Schedule anyway?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Schedule", onPress: () => void schedule() },
      ]);
    } else {
      void schedule();
    }
  }, [wardrobeItems, selectedDateKey, upsertPlannedEntry, supabase, userId, selectedForecast, unavailableItemIds]);

  const handleCopyToDate = useCallback(async (date: Date) => {
    if (!copySource) return;
    const source = copySource;
    setCopySource(null);
    const dateKey = toLocalDateString(date);
    const originalTime = new Date(source.wornTime);
    const wearTime = new Date(date);
    wearTime.setHours(originalTime.getHours(), originalTime.getMinutes(), 0, 0);
    const saveCopy = async () => {
      try {
        await upsertPlannedEntry(supabase, userId, dateKey, {
          title: source.title,
          description: source.description,
          wornTimeIso: wearTime.toISOString(),
          images: source.images,
          itemIds: source.itemIds,
          occasion: source.occasion,
          isPlanned: true,
          weather: forecastByDate[dateKey]
            ? {
                condition: forecastByDate[dateKey].condition,
                temp: String(forecastByDate[dateKey].highC),
              }
            : undefined,
        });
        handleSelectDateKey(dateKey);
        showToast("success", "Outfit copied to calendar");
      } catch (error: any) {
        Alert.alert("Could not copy outfit", error?.message || "Please try again.");
      }
    };
    const existingIds = new Set((entriesByDate[dateKey] ?? []).filter((entry) => entry.isPlanned).flatMap((entry) => entry.itemIds));
    const conflictCount = source.itemIds.filter((id) => existingIds.has(id) || wardrobeItems.some((item) => item.id === id && item.annotations?.laundryStatus === "in_laundry")).length;
    if (conflictCount > 0) {
      Alert.alert("Check your pieces", `${conflictCount} piece(s) are in laundry or already planned for this day. Copy anyway?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Copy", onPress: () => void saveCopy() },
      ]);
    } else {
      await saveCopy();
    }
  }, [copySource, upsertPlannedEntry, supabase, userId, forecastByDate, handleSelectDateKey, entriesByDate, wardrobeItems]);

  const handleToggleLaundry = useCallback((item: (typeof wardrobeItems)[number]) => {
    const inLaundry = item.annotations?.laundryStatus === "in_laundry";
    void updateWardrobeItem(item.id, {
      annotations: { ...(item.annotations || {}), laundryStatus: inLaundry ? "available" : "in_laundry" },
    });
    showToast("info", inLaundry ? "Piece marked available" : "Piece marked in laundry");
  }, [updateWardrobeItem]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bgCanvas }}>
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
          <View style={styles.contentColumn}>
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
            />

            <View style={styles.sectionDivider} />

            <View style={styles.agendaHeader}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.agendaSectionLabel}>
                  {formatReadableDate(selectedDateKey)}
                </Text>
                <Text numberOfLines={1} style={styles.agendaSubtitle}>
                  {selectedForecast
                    ? `${selectedForecast.lowC}–${selectedForecast.highC}° · ${selectedForecast.condition} · ${selectedForecast.rainChance}% rain`
                    : selectedDayEntries.length === 0
                      ? "No outfit planned"
                      : `${plannedEntries.length} planned · ${loggedEntries.length} worn`}
                </Text>
              </View>

              <View style={styles.agendaActions}>
                <TouchableOpacity
                  onPress={() => openAddPlanModal()}
                  style={styles.planBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Plan a look for ${formatReadableDate(selectedDateKey)}`}
                >
                  <IconPlus size={14} color="#0F1419" strokeWidth={2.4} />
                  <Text style={styles.planBtnText}>Plan look</Text>
                </TouchableOpacity>
              </View>
            </View>

            {isLoadingMonth && selectedDayEntries.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: "center" }}>
                <InstagramLoader size={34} />
              </View>
            ) : selectedDayEntries.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptySubtitle}>Plan an outfit from your wardrobe for this day.</Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {plannedEntries.map((entry) => (
                  <EditorialDayLookCard
                    key={entry.id}
                    entry={entry}
                    wardrobeItems={wardrobeItems}
                    onEdit={() => openEditPlanModal(entry)}
                    onCopy={() => setCopySource(entry)}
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
                    onCopy={() => setCopySource(entry)}
                    onDelete={() => handleDeleteEntry(entry)}
                    onPressPiece={(itemId) =>
                      router.push(`/(root)/cloth-details/${itemId}` as never)
                    }
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Sticky calendar navigation */}
        <View
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - headerHeight) > 1) {
              setHeaderHeight(h);
            }
          }}
          style={[styles.stickyHeader, { paddingTop: insets.top }]}
        >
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
              </View>
            </View>

            <View style={styles.topActions}>
              {selectedDateKey !== todayKey ? (
                <TouchableOpacity onPress={jumpToToday} style={styles.todayChip}>
                  <Text style={styles.todayChipText}>Today</Text>
                </TouchableOpacity>
              ) : null}

            </View>
          </View>

          <View style={styles.controlsRow}>
            <View style={styles.segmented}>
              <Pressable
                onPress={() => setViewMode("month")}
                accessibilityRole="button"
                accessibilityState={{ selected: viewMode === "month" }}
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
                accessibilityRole="button"
                accessibilityState={{ selected: viewMode === "week" }}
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
          initialReminderMode={draftReminderMode}
          forecast={selectedForecast}
          savedOutfits={savedOutfits}
          recentLook={lastLook ?? null}
          onScheduleSavedOutfit={handleScheduleSavedOutfit}
          unavailableItemIds={unavailableItemIds}
          onToggleLaundry={handleToggleLaundry}
          onClose={() => setIsBuilderVisible(false)}
          onPickGalleryPhotos={handlePickGalleryPhotos}
          onSave={handleSaveLook}
        />
        <DatePicker
          modal
          open={Boolean(copySource)}
          date={parseLocalDateKey(selectedDateKey)}
          mode="date"
          title="Copy outfit to"
          onConfirm={handleCopyToDate}
          onCancel={() => setCopySource(null)}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  contentColumn: {
    width: "100%",
    maxWidth: 512,
    alignSelf: "center",
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    overflow: "hidden",
    backgroundColor: COLORS.bgCanvas,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.14)",
  },
  topBar: {
    width: "100%",
    maxWidth: 512,
    alignSelf: "center",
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
  controlsRow: {
    width: "100%",
    maxWidth: 512,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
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
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.borderHairline,
    marginTop: 16,
    marginHorizontal: 16,
  },
  agendaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 16,
  },
  agendaSectionLabel: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  agendaSubtitle: {
    fontSize: 11.5,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 4,
  },
  agendaActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  planBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#EFF3F4",
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 13,
  },
  planBtnText: {
    fontSize: 12.5,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
  emptyState: { marginHorizontal: 16, paddingVertical: 40, alignItems: "center" },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { color: COLORS.textSecondary, fontSize: 12.5, marginTop: 6, textAlign: "center" },
});
