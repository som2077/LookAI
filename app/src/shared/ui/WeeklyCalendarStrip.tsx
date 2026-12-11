import { startOfDay, toLocalDateString } from "@/shared/utils/date";
import React, { useCallback, useMemo, useRef, useState } from "react";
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

const DAYS_BEFORE = 30; // Past 1 month
const DAYS_AFTER = 0; // Up to today / present
const TOTAL_DAYS = DAYS_BEFORE + 1 + DAYS_AFTER;

const SCREEN_WIDTH = Dimensions.get("window").width;
// HomeScreen wraps header with paddingHorizontal: 28, container has paddingHorizontal: 4
const STRIP_WIDTH = SCREEN_WIDTH - 28 * 2 - 4 * 2;
const CELL_WIDTH = Math.floor(STRIP_WIDTH / 7);

const CIRCLE_SIZE = 38;
const STROKE_WIDTH = 1.8;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;

const isSameDay = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

interface DayCellProps {
  date: Date;
  dayName: string;
  isActive: boolean;
  isFuture: boolean;
  onPress: (date: Date) => void;
}

const DayCell = React.memo(function DayCell({
  date,
  dayName,
  isActive,
  isFuture,
  onPress,
}: DayCellProps) {
  const handlePress = useCallback(() => onPress(date), [onPress, date]);

  const strokeColor = isFuture
    ? "rgba(255, 255, 255, 0.2)"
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
              strokeDasharray="1.8 4.4"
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
    </Pressable>
  );
});

export function WeeklyCalendarStrip() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);
  const listRef = useRef<FlatList<Date>>(null);

  const dates = useMemo(() => {
    return Array.from({ length: TOTAL_DAYS }, (_, index) => {
      const d = new Date(today);
      d.setDate(today.getDate() - DAYS_BEFORE + index);
      return d;
    });
  }, [today]);

  // Show the latest 7 days ending at today on initial render
  const initialIndex = Math.max(0, TOTAL_DAYS - 7);

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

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
      const isFuture = startOfDay(date).getTime() > today.getTime();
      const dayName = SHORT_DAY_NAMES[date.getDay()];

      return (
        <DayCell
          date={date}
          dayName={dayName}
          isActive={isSameDay(date, selectedDate)}
          isFuture={isFuture}
          onPress={handleSelectDate}
        />
      );
    },
    [today, selectedDate, handleSelectDate],
  );

  const keyExtractor = useCallback((date: Date) => toLocalDateString(date), []);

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

      <Text style={styles.selectedDateLabel}>{selectedLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 4,
    paddingTop: 10,
    paddingBottom: 6,
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 16,
    gap: 8,
  },
  cellActive: {
    backgroundColor: "#1D1E22",
  },
  dayName: {
    fontSize: 12,
    fontFamily: "TikTokSans16pt-Medium",
    color: "#8B98A5",
  },
  dayNameActive: {
    fontFamily: "TikTokSans16pt-Bold",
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
    fontFamily: "TikTokSans16pt-Medium",
    color: "#8B98A5",
  },
  dateTextActive: {
    fontFamily: "TikTokSans16pt-Bold",
    color: "#FFFFFF",
  },
  dateTextFuture: {
    color: "#71767B",
  },
  selectedDateLabel: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 12,
    fontFamily: "TikTokSans16pt-Medium",
    color: "#8B98A5",
  },
});
