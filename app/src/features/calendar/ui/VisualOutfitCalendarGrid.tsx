import type { CalendarOutfitEntry } from "@/features/calendar/model/calendar-plan-store";
import { resolveEntryImages } from "@/features/calendar/model/outfit-slots";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { COLORS } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";
import { getStartOfWeek, toLocalDateString } from "@/shared/utils/date";
import {
  IconChevronLeft,
  IconChevronRight,
  IconHanger,
  IconPlus,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo } from "react";
import {
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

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

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const GRID_INNER_WIDTH = SCREEN_WIDTH - 32 - 24;
const CELL_GAP = 5;
const MONTH_CELL_WIDTH = Math.floor((GRID_INNER_WIDTH - CELL_GAP * 6) / 7);
const WEEK_CELL_WIDTH = Math.floor((GRID_INNER_WIDTH - CELL_GAP * 6) / 7);

interface CalendarDayCellData {
  date: Date;
  dateKey: string;
  inCurrentMonth: boolean;
}

function buildMonthGridDays(year: number, month: number): CalendarDayCellData[] {
  const firstOfMonth = new Date(year, month, 1);
  const start = getStartOfWeek(firstOfMonth);
  const lastOfMonth = new Date(year, month + 1, 0);

  // Calculate how many rows (4, 5, or 6) this month needs on a Mon–Sun grid
  const leadingDays = Math.round(
    (firstOfMonth.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  const totalSlots = leadingDays + lastOfMonth.getDate();
  const rowCount = Math.ceil(totalSlots / 7);
  const cellCount = rowCount * 7;

  return Array.from({ length: cellCount }, (_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return {
      date: d,
      dateKey: toLocalDateString(d),
      inCurrentMonth: d.getMonth() === month && d.getFullYear() === year,
    };
  });
}

function getDayPreviewInfo(
  entries: CalendarOutfitEntry[],
  wardrobeItems: UserClothingItem[],
) {
  const hasLogged = entries.some((e) => !e.isPlanned);
  const hasPlanned = entries.some((e) => e.isPlanned);

  let thumbnailUri: string | undefined;
  let totalPhotos = 0;

  // Prefer planned entry for upcoming/visual planning, otherwise logged entry
  const ordered = [
    ...entries.filter((e) => e.isPlanned),
    ...entries.filter((e) => !e.isPlanned),
  ];

  for (const entry of ordered) {
    const imgs = resolveEntryImages(entry, wardrobeItems);
    totalPhotos += imgs.length;
    if (!thumbnailUri && imgs.length > 0) {
      thumbnailUri = imgs[0];
    }
  }

  return {
    hasEntries: entries.length > 0,
    hasLogged,
    hasPlanned,
    thumbnailUri,
    extraCount: Math.max(0, entries.length - 1),
    totalPhotos,
  };
}

export interface VisualOutfitCalendarGridProps {
  viewMode: "month" | "week";
  viewYear: number;
  viewMonth: number;
  selectedDateKey: string;
  todayKey: string;
  entriesByDate: Record<string, CalendarOutfitEntry[]>;
  wardrobeItems: UserClothingItem[];
  onSelectDateKey: (dateKey: string) => void;
  onShiftMonth: (deltaMonths: number) => void;
  onShiftWeek: (deltaDays: number) => void;
  onQuickAddForDate?: (dateKey: string) => void;
}

export function VisualOutfitCalendarGrid({
  viewMode,
  viewYear,
  viewMonth,
  selectedDateKey,
  todayKey,
  entriesByDate,
  wardrobeItems,
  onSelectDateKey,
  onShiftMonth,
  onShiftWeek,
  onQuickAddForDate,
}: VisualOutfitCalendarGridProps) {
  const monthDays = useMemo(
    () => buildMonthGridDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const monthRows = useMemo(() => {
    const rows: CalendarDayCellData[][] = [];
    for (let i = 0; i < monthDays.length; i += 7) {
      rows.push(monthDays.slice(i, i + 7));
    }
    return rows;
  }, [monthDays]);

  const weekDays = useMemo(() => {
    const [y, m, d] = selectedDateKey.split("-").map(Number);
    const ref = y && m && d ? new Date(y, m - 1, d) : new Date();
    const start = getStartOfWeek(ref);
    return Array.from({ length: 7 }, (_, i) => {
      const next = new Date(start);
      next.setDate(start.getDate() + i);
      return next;
    });
  }, [selectedDateKey]);

  if (viewMode === "week") {
    return (
      <GlassSurface
        variant="card"
        intensity={46}
        borderRadius={22}
        overlayColor="rgba(22, 24, 28, 0.54)"
        style={styles.card}
      >
        <View style={styles.navHeader}>
          <TouchableOpacity
            onPress={() => onShiftWeek(-7)}
            hitSlop={8}
            accessibilityLabel="Previous week"
            style={styles.navArrow}
          >
            <IconChevronLeft size={16} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>
            {SHORT_MONTHS[weekDays[0].getMonth()]} {weekDays[0].getDate()} –{" "}
            {SHORT_MONTHS[weekDays[6].getMonth()]} {weekDays[6].getDate()}
          </Text>
          <TouchableOpacity
            onPress={() => onShiftWeek(7)}
            hitSlop={8}
            accessibilityLabel="Next week"
            style={styles.navArrow}
          >
            <IconChevronRight size={16} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekRow}>
          {weekDays.map((date) => {
            const key = toLocalDateString(date);
            const isSelected = key === selectedDateKey;
            const isToday = key === todayKey;
            const preview = getDayPreviewInfo(
              entriesByDate[key] ?? [],
              wardrobeItems,
            );

            return (
              <Pressable
                key={key}
                onPress={() => {
                  if (isSelected && !preview.hasEntries && onQuickAddForDate) {
                    onQuickAddForDate(key);
                  } else {
                    onSelectDateKey(key);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={`Select ${key}`}
                style={[
                  styles.weekCell,
                  { width: WEEK_CELL_WIDTH },
                  isToday && !isSelected && styles.cellToday,
                  isSelected && styles.cellSelected,
                ]}
              >
                {preview.thumbnailUri ? (
                  <>
                    <ExpoImage
                      source={{ uri: preview.thumbnailUri }}
                      style={StyleSheet.absoluteFillObject}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <LinearGradient
                      colors={["rgba(0,0,0,0.72)", "rgba(0,0,0,0.18)", "rgba(0,0,0,0.72)"]}
                      locations={[0, 0.5, 1]}
                      style={StyleSheet.absoluteFillObject}
                    />
                  </>
                ) : null}

                <View style={styles.weekTopMeta}>
                  <Text
                    style={[
                      styles.weekDayName,
                      isToday && { color: COLORS.accentBlue },
                    ]}
                  >
                    {WEEKDAY_HEADERS[(date.getDay() + 6) % 7]}
                  </Text>
                  <Text
                    style={[
                      styles.weekDayNum,
                      isToday && { color: COLORS.accentBlue },
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                </View>

                <View style={styles.weekBottomMeta}>
                  {preview.hasEntries ? (
                    <View style={styles.statusDotsRow}>
                      {!preview.thumbnailUri ? (
                        <IconHanger size={14} color="#9CA3AF" strokeWidth={1.7} />
                      ) : null}
                      {preview.hasLogged ? (
                        <View
                          style={[styles.dot, { backgroundColor: COLORS.accentBlue }]}
                        />
                      ) : null}
                      {preview.hasPlanned ? (
                        <View
                          style={[styles.dot, { backgroundColor: COLORS.success }]}
                        />
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.emptyWeekHint}>
                      <IconPlus size={12} color="#536471" strokeWidth={2} />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>
    );
  }

  return (
    <GlassSurface
      variant="card"
      intensity={46}
      borderRadius={22}
      overlayColor="rgba(22, 24, 28, 0.54)"
      style={styles.card}
    >
      {/* Month Navigation Header */}
      <View style={styles.navHeader}>
        <TouchableOpacity
          onPress={() => onShiftMonth(-1)}
          hitSlop={8}
          accessibilityLabel="Previous month"
          style={styles.navArrow}
        >
          <IconChevronLeft size={16} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <Text style={styles.navTitle}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>

        <TouchableOpacity
          onPress={() => onShiftMonth(1)}
          hitSlop={8}
          accessibilityLabel="Next month"
          style={styles.navArrow}
        >
          <IconChevronRight size={16} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Mon–Sun Weekday Header */}
      <View style={styles.weekdayRow}>
        {WEEKDAY_HEADERS.map((label) => (
          <View key={label} style={{ width: MONTH_CELL_WIDTH, alignItems: "center" }}>
            <Text style={styles.weekdayText}>{label}</Text>
          </View>
        ))}
      </View>

      {/* Visual Thumbnail Month Grid */}
      <View style={styles.monthGrid}>
        {monthRows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.monthRow}>
            {row.map(({ date, dateKey, inCurrentMonth }) => {
              const isSelected = dateKey === selectedDateKey;
              const isToday = dateKey === todayKey;
              const entries = entriesByDate[dateKey] ?? [];
              const preview = getDayPreviewInfo(entries, wardrobeItems);

              return (
                <Pressable
                  key={dateKey}
                  onPress={() => onSelectDateKey(dateKey)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${dateKey}`}
                  style={[
                    styles.monthCell,
                    { width: MONTH_CELL_WIDTH },
                    !inCurrentMonth && styles.monthCellMuted,
                    preview.hasEntries && !preview.thumbnailUri && styles.monthCellHasTextEntry,
                    isToday && !isSelected && styles.cellToday,
                    isSelected && styles.cellSelected,
                  ]}
                >
                  {preview.thumbnailUri ? (
                    <>
                      <ExpoImage
                        source={{ uri: preview.thumbnailUri }}
                        style={StyleSheet.absoluteFillObject}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                      <LinearGradient
                        colors={[
                          "rgba(0, 0, 0, 0.68)",
                          "rgba(0, 0, 0, 0.14)",
                          "rgba(0, 0, 0, 0.65)",
                        ]}
                        locations={[0, 0.52, 1]}
                        style={StyleSheet.absoluteFillObject}
                      />
                    </>
                  ) : null}

                  <View style={styles.cellTopRow}>
                    <Text
                      style={[
                        styles.monthDayNum,
                        !inCurrentMonth && styles.monthDayNumMuted,
                        isToday && styles.monthDayNumToday,
                        preview.thumbnailUri && styles.monthDayNumOverPhoto,
                      ]}
                    >
                      {date.getDate()}
                    </Text>

                    {preview.hasEntries ? (
                      <View style={styles.cellDotsWrap}>
                        {preview.hasLogged ? (
                          <View
                            style={[styles.dot, { backgroundColor: COLORS.accentBlue }]}
                          />
                        ) : null}
                        {preview.hasPlanned ? (
                          <View
                            style={[styles.dot, { backgroundColor: COLORS.success }]}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cellBottomRow}>
                    {preview.hasEntries && !preview.thumbnailUri ? (
                      <IconHanger size={13} color="#71767B" strokeWidth={1.7} />
                    ) : null}
                    {preview.extraCount > 0 ? (
                      <View style={styles.extraBadge}>
                        <Text style={styles.extraBadgeText}>
                          +{preview.extraCount}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  navArrow: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.14)",
  },
  navTitle: {
    fontSize: 15.5,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  weekdayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  weekdayText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#71767B",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  monthGrid: {
    gap: CELL_GAP,
  },
  monthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  monthCell: {
    height: Math.round(MONTH_CELL_WIDTH * 1.18),
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.06)",
    padding: 5,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  monthCellMuted: {
    opacity: 0.3,
  },
  monthCellHasTextEntry: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.14)",
  },
  cellToday: {
    borderColor: "rgba(29, 155, 240, 0.75)",
    borderWidth: 1.4,
  },
  cellSelected: {
    borderColor: "#EFF3F4",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1.8,
  },
  cellTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthDayNum: {
    fontSize: 11.5,
    fontFamily: "Inter_700Bold",
    color: "#E7E9EA",
  },
  monthDayNumMuted: {
    color: "#71767B",
  },
  monthDayNumToday: {
    color: "#1D9BF0",
  },
  monthDayNumOverPhoto: {
    color: "#FFFFFF",
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cellDotsWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2.5,
  },
  dot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  cellBottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  extraBadge: {
    marginLeft: "auto",
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.22)",
  },
  extraBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekCell: {
    height: 112,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.10)",
    paddingVertical: 8,
    paddingHorizontal: 4,
    justifyContent: "space-between",
    alignItems: "center",
    overflow: "hidden",
  },
  weekTopMeta: {
    alignItems: "center",
    gap: 2,
  },
  weekDayName: {
    fontSize: 10.5,
    fontFamily: "Inter_600SemiBold",
    color: "#9CA3AF",
    textTransform: "uppercase",
  },
  weekDayNum: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  weekBottomMeta: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 18,
  },
  statusDotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 999,
  },
  emptyWeekHint: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
});
