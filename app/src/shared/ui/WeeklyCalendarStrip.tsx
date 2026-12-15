import { useCalendarPlanStore } from "@/features/calendar/model/calendar-plan-store";
import { useAuth } from "@/shared/auth";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { startOfDay, toLocalDateString } from "@/shared/utils/date";
import { IconChevronRight } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

const SHORT_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const SHORT_MONTH_NAMES = [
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

const DAYS_BEFORE = 23;
const DAYS_AFTER = 7;
const TOTAL_DAYS = DAYS_BEFORE + 1 + DAYS_AFTER;

const SCREEN_WIDTH = Dimensions.get("window").width;
// HomeScreen wraps header with paddingHorizontal: 20
const STRIP_WIDTH = SCREEN_WIDTH - 20 * 2;
const CELL_WIDTH = Math.floor(STRIP_WIDTH / 7);

const CIRCLE_SIZE = 38;
const STROKE_WIDTH = 1.8;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;

const parseLocalDateKey = (dateKey: string): Date => {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return startOfDay(new Date());
  return new Date(y, m - 1, d);
};

interface DayCellProps {
  date: Date;
  dayName: string;
  isActive: boolean;
  isToday: boolean;
  isFuture: boolean;
  hasLogged: boolean;
  hasPlanned: boolean;
  onPress: (date: Date) => void;
}

const DayCell = React.memo(function DayCell({
  date,
  dayName,
  isActive,
  isToday,
  isFuture,
  hasLogged,
  hasPlanned,
  onPress,
}: DayCellProps) {
  const handlePress = useCallback(() => onPress(date), [onPress, date]);

  const strokeColor = isToday
    ? "#1D9BF0"
    : isFuture
      ? "rgba(255, 255, 255, 0.20)"
      : "rgba(255, 255, 255, 0.34)";

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`Select ${date.toDateString()}`}
      style={[styles.cell, { width: CELL_WIDTH }, isActive && styles.cellActive]}
    >
      <Text
        style={[
          styles.dayName,
          isActive && styles.dayNameActive,
          !isActive && isFuture && styles.dayNameFuture,
        ]}
      >
        {dayName}
      </Text>

      <View style={styles.circleWrap}>
        {isActive ? (
          <View style={styles.activeRing} />
        ) : (
          <Svg
            width={CIRCLE_SIZE}
            height={CIRCLE_SIZE}
            style={StyleSheet.absoluteFillObject}
          >
            <Circle
              cx={CIRCLE_SIZE / 2}
              cy={CIRCLE_SIZE / 2}
              r={RADIUS}
              fill="transparent"
              stroke={strokeColor}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={isToday ? undefined : "1.8 4.4"}
              strokeLinecap="round"
            />
          </Svg>
        )}

        <Text
          style={[
            styles.dateText,
            isActive && styles.dateTextActive,
            !isActive && isFuture && styles.dateTextFuture,
          ]}
        >
          {String(date.getDate())}
        </Text>
      </View>

      <View style={styles.dotsRow}>
        {hasLogged ? <View style={[styles.dot, styles.dotLogged]} /> : null}
        {hasPlanned ? <View style={[styles.dot, styles.dotPlanned]} /> : null}
      </View>
    </Pressable>
  );
});

export function WeeklyCalendarStrip() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const { userId } = useAuth();

  const today = useMemo(() => startOfDay(new Date()), []);
  const selectedDateKey = useCalendarPlanStore((s) => s.selectedDateKey);
  const setSelectedDateKey = useCalendarPlanStore((s) => s.setSelectedDateKey);
  const entriesByDate = useCalendarPlanStore((s) => s.entriesByDate);
  const loadMonthEntries = useCalendarPlanStore((s) => s.loadMonthEntries);

  const selectedDate = useMemo(
    () => parseLocalDateKey(selectedDateKey),
    [selectedDateKey],
  );
  const listRef = useRef<FlatList<Date>>(null);

  useEffect(() => {
    if (!supabase || !userId) return;
    void loadMonthEntries(supabase, userId, today.getFullYear(), today.getMonth());
  }, [loadMonthEntries, supabase, today, userId]);

  const dates = useMemo(() => {
    return Array.from({ length: TOTAL_DAYS }, (_, index) => {
      const d = new Date(today);
      d.setDate(today.getDate() - DAYS_BEFORE + index);
      return d;
    });
  }, [today]);

  // Center around today while leaving upcoming days easy to see
  const initialIndex = Math.max(0, DAYS_BEFORE - 4);

  const handleSelectDate = useCallback(
    (date: Date) => {
      const key = toLocalDateString(date);
      if (key === selectedDateKey) {
        router.push("/(root)/calendar" as never);
        return;
      }
      setSelectedDateKey(key);
    },
    [router, selectedDateKey, setSelectedDateKey],
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<Date> | null | undefined, index: number) => ({
      length: CELL_WIDTH,
      offset: CELL_WIDTH * index,
      index,
    }),
    [],
  );

  const renderItem = useCallback(
    ({ item: date }: { item: Date }) => {
      const key = toLocalDateString(date);
      const dayEntries = entriesByDate[key] ?? [];
      const hasPlanned = dayEntries.some((entry) => entry.isPlanned);
      const hasLogged = dayEntries.some((entry) => !entry.isPlanned);
      const isFuture = startOfDay(date).getTime() > today.getTime();
      const dayName = SHORT_DAY_NAMES[date.getDay()];

      return (
        <DayCell
          date={date}
          dayName={dayName}
          isActive={key === selectedDateKey}
          isToday={key === toLocalDateString(today)}
          isFuture={isFuture}
          hasLogged={hasLogged}
          hasPlanned={hasPlanned}
          onPress={handleSelectDate}
        />
      );
    },
    [entriesByDate, handleSelectDate, selectedDateKey, today],
  );

  const keyExtractor = useCallback((date: Date) => toLocalDateString(date), []);

  const dayEntriesCount = (entriesByDate[selectedDateKey] ?? []).length;
  const selectedLabel = `${selectedDate.getDate()} ${SHORT_MONTH_NAMES[selectedDate.getMonth()]}`;

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={dates}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        initialScrollIndex={initialIndex}
        decelerationRate="fast"
        nestedScrollEnabled
      />

      <Pressable
        onPress={() => router.push("/(root)/calendar" as never)}
        accessibilityRole="button"
        accessibilityLabel="Open full calendar"
        style={styles.footerLink}
      >
        <Text style={styles.selectedDateLabel}>
          {selectedLabel}
          {dayEntriesCount > 0
            ? ` · ${dayEntriesCount} ${dayEntriesCount === 1 ? "look" : "looks"}`
            : " · Open Calendar"}
        </Text>
        <IconChevronRight size={13} color="#8B98A5" strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 0,
    paddingTop: 10,
    paddingBottom: 6,
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
  },
  cellActive: {
    backgroundColor: "#1D1E22",
  },
  dayName: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#8B98A5",
  },
  dayNameActive: {
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  dayNameFuture: {
    color: "#71767B",
  },
  circleWrap: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  activeRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "transparent",
  },
  dateText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#8B98A5",
  },
  dateTextActive: {
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  dateTextFuture: {
    color: "#71767B",
  },
  dotsRow: {
    height: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  dot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  dotLogged: {
    backgroundColor: "#1D9BF0",
  },
  dotPlanned: {
    backgroundColor: "#00BA7C",
  },
  footerLink: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  selectedDateLabel: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#8B98A5",
  },
});
