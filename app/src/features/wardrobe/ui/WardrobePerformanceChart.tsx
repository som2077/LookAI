import { useCalendarPlanStore } from "@/features/calendar/model/calendar-plan-store";
import { useAuth } from "@/shared/auth";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { fetchSupabaseRows } from "@/shared/supabase/use-supabase-query";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";

type TimeTab = "Day" | "Week" | "Month";
type ChartPoint = { label: string; count: number };
type LoggedOutfitRow = { id: string; date: string; is_planned: boolean | null };

const TABS: TimeTab[] = ["Day", "Week", "Month"];
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ACCENT = "#AB88EC";
const CHART_HEIGHT = 140;

const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const mondayOf = (date: Date) => {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
};

const buildLinePath = (points: { x: number; y: number }[]) => {
  if (!points.length) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const current = points[index];
    const next = points[index + 1];
    const middle = (current.x + next.x) / 2;
    path += ` C ${middle} ${current.y}, ${middle} ${next.y}, ${next.x} ${next.y}`;
  }
  return path;
};

export const WardrobePerformanceChart = React.memo(function WardrobePerformanceChart() {
  const { supabase } = useSupabase();
  const { userId } = useAuth();
  const calendarEntries = useCalendarPlanStore((state) => state.entriesByDate);
  const [loggedOutfits, setLoggedOutfits] = useState<LoggedOutfitRow[]>([]);
  const [activeTab, setActiveTab] = useState<TimeTab>("Day");
  const [selectedIndex, setSelectedIndex] = useState(() => (new Date().getDay() + 6) % 7);
  const [chartWidth, setChartWidth] = useState(0);

  useEffect(() => {
    let mounted = true;
    setLoggedOutfits([]);
    if (!supabase || !userId) return;

    const today = new Date();
    const firstMonth = new Date(today.getFullYear(), today.getMonth() - 6, 1);
    void fetchSupabaseRows<LoggedOutfitRow>({
      supabase,
      table: "logged_outfits",
      select: "id, date, is_planned",
      userId,
      cacheKeySuffix: "home-activity-7m",
      apply: (query) => query
        .eq("user_id", userId)
        .gte("date", toDateKey(firstMonth))
        .order("date", { ascending: false })
        .limit(500),
    })
      .then((rows) => { if (mounted) setLoggedOutfits(rows); })
      .catch((error) => console.warn("Outfit activity load failed:", error));

    return () => { mounted = false; };
  }, [supabase, userId]);

  const dailyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    const fetchedIds = new Set(loggedOutfits.map((outfit) => outfit.id));
    for (const outfit of loggedOutfits) {
      if (outfit.is_planned || !outfit.date) continue;
      const key = outfit.date.slice(0, 10);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, entries] of Object.entries(calendarEntries)) {
      for (const entry of entries) {
        if (entry.isPlanned || fetchedIds.has(entry.id)) continue;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  }, [calendarEntries, loggedOutfits]);

  const data = useMemo<ChartPoint[]>(() => {
    const today = new Date();
    if (activeTab === "Day") {
      const monday = mondayOf(today);
      return DAY_NAMES.map((label, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        return { label, count: dailyCounts.get(toDateKey(date)) ?? 0 };
      });
    }
    if (activeTab === "Week") {
      const thisMonday = mondayOf(today);
      return Array.from({ length: 7 }, (_, index) => {
        const monday = new Date(thisMonday);
        monday.setDate(thisMonday.getDate() - (6 - index) * 7);
        let count = 0;
        for (let day = 0; day < 7; day++) {
          const date = new Date(monday);
          date.setDate(monday.getDate() + day);
          count += dailyCounts.get(toDateKey(date)) ?? 0;
        }
        return { label: index === 6 ? "Now" : `${6 - index}w`, count };
      });
    }
    return Array.from({ length: 7 }, (_, index) => {
      const month = new Date(today.getFullYear(), today.getMonth() - (6 - index), 1);
      const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-`;
      let count = 0;
      for (const [key, value] of dailyCounts) {
        if (key.startsWith(prefix)) count += value;
      }
      return { label: MONTH_NAMES[month.getMonth()], count };
    });
  }, [activeTab, dailyCounts]);

  const selected = data[selectedIndex];
  const hasLooks = data.some((point) => point.count > 0);
  const maxCount = Math.max(1, ...data.map((point) => point.count));
  const columnWidth = chartWidth / data.length;
  const baseY = CHART_HEIGHT - 14;
  const topY = 16;
  const points = data.map((point, index) => ({
    x: columnWidth * (index + 0.5),
    y: baseY - (point.count / maxCount) * (baseY - topY),
  }));
  const linePath = buildLinePath(points);
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`
    : "";

  const changeTab = (tab: TimeTab) => {
    setActiveTab(tab);
    setSelectedIndex(tab === "Day" ? (new Date().getDay() + 6) % 7 : 6);
  };

  return (
    <View style={{ marginHorizontal: 20, marginTop: 12, marginBottom: 14, padding: 18,
      borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "#101010" }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          <Text style={{ color: "#FFFFFF", fontSize: 17, fontFamily: "Inter_700Bold" }}>Outfit activity</Text>
          <Text style={{ color: "#8B98A5", fontSize: 11, marginTop: 3 }}>Looks worn over time</Text>
        </View>
        <View style={{ flexDirection: "row", padding: 3, borderRadius: 18, backgroundColor: "#202124" }}>
          {TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Pressable key={tab} onPress={() => changeTab(tab)} accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 15,
                  backgroundColor: active ? "#34363B" : "transparent" }}>
                <Text style={{ color: active ? "#FFFFFF" : "#8B98A5", fontSize: 11,
                  fontFamily: active ? "Inter_700Bold" : "Inter_500Medium" }}>{tab}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between",
        marginTop: 20, marginBottom: 12 }}>
        <Text style={{ color: "#8B98A5", fontSize: 12, fontFamily: "Inter_600SemiBold" }}>{selected.label}</Text>
        <Text style={{ color: "#FFFFFF", fontSize: 20, fontFamily: "Inter_700Bold" }}>
          {selected.count} <Text style={{ color: "#8B98A5", fontSize: 12, fontFamily: "Inter_500Medium" }}>
            {selected.count === 1 ? "look" : "looks"}
          </Text>
        </Text>
      </View>

      <View onLayout={(event) => {
        const width = event.nativeEvent.layout.width;
        if (width > 0 && Math.abs(width - chartWidth) > 1) setChartWidth(width);
      }} style={{ height: CHART_HEIGHT, justifyContent: "center" }}>
        {chartWidth > 0 && (
          <Svg width={chartWidth} height={CHART_HEIGHT} pointerEvents="none">
            <Defs>
              <LinearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={ACCENT} stopOpacity={0.24} />
                <Stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {[0.5, 1].map((fraction) => (
              <Line key={fraction} x1={0} x2={chartWidth}
                y1={baseY - fraction * (baseY - topY)} y2={baseY - fraction * (baseY - topY)}
                stroke="rgba(255,255,255,0.07)" strokeWidth={1} strokeDasharray="3 5" />
            ))}
            <Line x1={0} x2={chartWidth} y1={baseY} y2={baseY}
              stroke="rgba(255,255,255,0.14)" strokeWidth={1} />
            {hasLooks && (
              <>
                <Path d={areaPath} fill="url(#activityFill)" />
                <Path d={linePath} fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" />
                <Line x1={points[selectedIndex].x} x2={points[selectedIndex].x} y1={topY} y2={baseY}
                  stroke="rgba(255,255,255,0.15)" strokeWidth={1} strokeDasharray="3 4" />
                <Circle cx={points[selectedIndex].x} cy={points[selectedIndex].y} r={7} fill={ACCENT} opacity={0.25} />
                <Circle cx={points[selectedIndex].x} cy={points[selectedIndex].y} r={4} fill="#FFFFFF" stroke={ACCENT} strokeWidth={2} />
              </>
            )}
          </Svg>
        )}
        {!hasLooks && (
          <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, alignItems: "center" }}>
            <Text style={{ color: "#E7E9EA", fontSize: 13, fontFamily: "Inter_600SemiBold" }}>No looks logged yet</Text>
            <Text style={{ color: "#71767B", fontSize: 11, marginTop: 4 }}>Log a look to see your activity</Text>
          </View>
        )}
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, flexDirection: "row" }}>
          {data.map((point, index) => (
            <Pressable key={`${activeTab}-${index}`} onPress={() => setSelectedIndex(index)}
              accessibilityRole="button"
              accessibilityLabel={`${point.label}: ${point.count} ${point.count === 1 ? "look" : "looks"}`}
              style={{ flex: 1 }} />
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", marginTop: 2 }}>
        {data.map((point, index) => (
          <Text key={`${activeTab}-${index}`}
            style={{ flex: 1, textAlign: "center", color: index === selectedIndex ? "#FFFFFF" : "#71767B",
              fontSize: 10, fontFamily: index === selectedIndex ? "Inter_700Bold" : "Inter_500Medium" }}>
            {point.label}
          </Text>
        ))}
      </View>
    </View>
  );
});
