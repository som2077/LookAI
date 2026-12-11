import {
  getStartOfWeek,
  startOfDay,
  toLocalDateString,
} from "@/shared/utils/date";
import React, { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

const DAY_LABELS: readonly string[] = ["M", "T", "W", "T", "F", "S", "S"];

const isSameDay = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

interface DayCellProps {
  date: Date;
  dayLabel: string;
  isActive: boolean;
  isFuture: boolean;
  onPress: (date: Date) => void;
}

const DayCell = React.memo(function DayCell({
  date,
  dayLabel,
  isActive,
  isFuture,
  onPress,
}: DayCellProps) {
  const handlePress = useCallback(() => onPress(date), [onPress, date]);

  let borderColor = "#2F3336";
  if (isFuture) borderColor = "rgba(255, 255, 255, 0.08)";
  else if (isActive) borderColor = "#EFF3F4";

  return (
    <Pressable
      style={{ alignItems: "center", gap: 6, width: 40 }}
      accessibilityRole="button"
      accessibilityLabel={`Select ${date.toDateString()}`}
      onPress={handlePress}
    >
      <Text
        style={{
          fontSize: 14,
          fontFamily: isActive
            ? "TikTokSans16pt-Bold"
            : "TikTokSans16pt-Medium",
          color: isActive ? "#FFFFFF" : isFuture ? "#536471" : "#8B98A5",
        }}
      >
        {String(date.getDate())}
      </Text>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 30,
          backgroundColor: isActive ? "#EFF3F4" : "rgba(22, 24, 28, 0.72)",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: isActive ? 0 : 1.5,
          borderStyle: isFuture ? "solid" : "dashed",
          borderColor,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontFamily: isActive
              ? "TikTokSans16pt-Bold"
              : "TikTokSans16pt-Medium",
            color: isActive ? "#0F1419" : isFuture ? "#536471" : "#E7E9EA",
          }}
        >
          {dayLabel}
        </Text>
      </View>
    </Pressable>
  );
});

export function WeeklyCalendarStrip() {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const weekDates = useMemo(() => {
    const startOfWeek = getStartOfWeek(selectedDate);
    return Array.from({ length: DAY_LABELS.length }, (_, index) => {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + index);
      return day;
    });
  }, [selectedDate]);

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const today = useMemo(() => startOfDay(new Date()), []);

  return (
    <View className="px-[5px] py-1 mt-3">
      <View className="flex-row items-center justify-between">
        {weekDates.map((date, index) => {
          const dateAtMidnight = startOfDay(date);
          const isFuture = dateAtMidnight.getTime() > today.getTime();

          return (
            <DayCell
              key={toLocalDateString(date)}
              date={date}
              dayLabel={DAY_LABELS[index]}
              isActive={isSameDay(date, selectedDate)}
              isFuture={isFuture}
              onPress={handleSelectDate}
            />
          );
        })}
      </View>
    </View>
  );
}
