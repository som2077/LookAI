import type { CalendarOutfitEntry } from "@/features/calendar/model/calendar-plan-store";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { COLORS } from "@/shared/theme/tokens";
import { getStartOfWeek, toLocalDateString } from "@/shared/utils/date";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react-native";
import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const SHORT_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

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
}

export function VisualOutfitCalendarGrid({
  viewMode,
  viewYear,
  viewMonth,
  selectedDateKey,
  todayKey,
  entriesByDate,
  onSelectDateKey,
  onShiftMonth,
  onShiftWeek,
}: VisualOutfitCalendarGridProps) {
  const { width } = useWindowDimensions();
  const calendarWidth = Math.min(width - 32, 480);
  const weekStart = useMemo(() => {
    const [year, month, day] = selectedDateKey.split("-").map(Number);
    return getStartOfWeek(new Date(year, month - 1, day));
  }, [selectedDateKey]);
  const days = useMemo(() => {
    const start = viewMode === "week"
      ? weekStart
      : getStartOfWeek(new Date(viewYear, viewMonth, 1));
    const count = viewMode === "week"
      ? 7
      : Math.ceil((((new Date(viewYear, viewMonth, 1).getDay() + 6) % 7)
          + new Date(viewYear, viewMonth + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length: count }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [viewMode, viewYear, viewMonth, weekStart]);
  const weekEnd = days[days.length - 1];
  const title = viewMode === "week"
    ? `${weekStart.getDate()} ${MONTHS[weekStart.getMonth()].slice(0, 3)} – ${weekEnd.getDate()} ${MONTHS[weekEnd.getMonth()].slice(0, 3)}`
    : `${MONTHS[viewMonth]} ${viewYear}`;
  const shift = viewMode === "week" ? onShiftWeek : onShiftMonth;
  const step = viewMode === "week" ? 7 : 1;

  return (
    <View style={[styles.root, { width: calendarWidth }]}>
      <View style={styles.heading}>
        <Text style={styles.headingText}>{title}</Text>
        <View style={styles.navigation}>
          <Pressable onPress={() => shift(-step)} hitSlop={10} accessibilityRole="button" accessibilityLabel={viewMode === "week" ? "Previous week" : "Previous month"} style={styles.navButton}>
            <IconChevronLeft size={20} color={COLORS.textPrimary} strokeWidth={1.8} />
          </Pressable>
          <Pressable onPress={() => shift(step)} hitSlop={10} accessibilityRole="button" accessibilityLabel={viewMode === "week" ? "Next week" : "Next month"} style={styles.navButton}>
            <IconChevronRight size={20} color={COLORS.textPrimary} strokeWidth={1.8} />
          </Pressable>
        </View>
      </View>
      {viewMode === "month" ? (
        <View style={styles.weekdays}>
          {WEEKDAYS.map((day, index) => (
            <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>
          ))}
        </View>
      ) : null}
      <View style={styles.days}>
        {days.map((date, index) => {
          const key = toLocalDateString(date);
          const selected = key === selectedDateKey;
          const today = key === todayKey;
          const inMonth = date.getMonth() === viewMonth;
          const hasEntry = (entriesByDate[key]?.length ?? 0) > 0;
          return (
            <Pressable
              key={key}
              onPress={() => onSelectDateKey(key)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${key}${hasEntry ? ", outfit planned or worn" : ""}`}
              accessibilityState={{ selected }}
              style={[styles.day, viewMode === "week" && styles.weekDay, selected && styles.selected]}
            >
              {viewMode === "week" ? (
                <Text style={[styles.weekLabel, selected && styles.selectedText]}>{SHORT_WEEKDAYS[index]}</Text>
              ) : null}
              <Text style={[
                styles.dayNumber,
                viewMode === "month" && !inMonth && styles.outsideMonth,
                today && !selected && styles.todayText,
                selected && styles.selectedText,
              ]}>{date.getDate()}</Text>
              <View style={[styles.dot, hasEntry && styles.dotVisible, selected && hasEntry && styles.dotSelected]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "center", paddingHorizontal: 4, paddingBottom: 2 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 5, marginBottom: 15 },
  headingText: { color: COLORS.textPrimary, fontSize: 17, fontFamily: "Inter_700Bold", letterSpacing: -0.25 },
  navigation: { flexDirection: "row", gap: 8 },
  navButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18 },
  weekdays: { flexDirection: "row", marginBottom: 5 },
  weekday: { flex: 1, textAlign: "center", color: COLORS.textSecondary, fontSize: 11, fontFamily: "Inter_600SemiBold" },
  days: { flexDirection: "row", flexWrap: "wrap", rowGap: 3 },
  day: { width: "14.2857%", height: 49, alignItems: "center", justifyContent: "center", borderRadius: 14 },
  weekDay: { height: 74 },
  selected: { backgroundColor: COLORS.ctaWhite },
  dayNumber: { color: COLORS.textPrimary, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  outsideMonth: { color: COLORS.textMuted },
  todayText: { color: COLORS.accentViolet },
  selectedText: { color: COLORS.textInverse },
  weekLabel: { color: COLORS.textSecondary, fontSize: 10, fontFamily: "Inter_500Medium", marginBottom: 5 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 4, backgroundColor: "transparent" },
  dotVisible: { backgroundColor: COLORS.textSecondary },
  dotSelected: { backgroundColor: COLORS.textInverse },
});
