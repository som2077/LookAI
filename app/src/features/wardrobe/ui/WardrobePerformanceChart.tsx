import { useUserOutfitsStore } from "@/features/outfits/model/user-outfits-store";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { useUser } from "@/shared/auth";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { fetchSupabaseRows } from "@/shared/supabase/use-supabase-query";
import { IconChartBar, IconChartLine } from "@tabler/icons-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from "react-native-svg";

type TimeTab = "Day" | "Week" | "Month";
type MetricFilter = "Both" | "Usage" | "Outfits" | "Items";

const CATEGORIES = ["All", "Tops", "Bottoms", "Shoes", "Outerwear"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

interface ChartItem {
  label: string;
  usageRate: number; // %
  outfitsCount: number;
  itemsCount: number;
  hasActivity: boolean;
}

const BAR_MAX_HEIGHT = 132;
const CHART_AREA_HEIGHT = 168;

const COLOR_USAGE = "#04B2F1"; // Cyan
const COLOR_OUTFITS = "#AB88EC"; // Lavender
const COLOR_ITEMS = "#10B981"; // Emerald

const toDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

interface Point {
  x: number;
  y: number;
}

const buildSmoothLinePath = (pts: Point[]): string => {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
};

const buildSmoothAreaPath = (pts: Point[], baselineY: number): string => {
  if (pts.length === 0) return "";
  const line = buildSmoothLinePath(pts);
  const last = pts[pts.length - 1];
  const first = pts[0];
  return `${line} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
};

export const WardrobePerformanceChart = React.memo(
  function WardrobePerformanceChart() {
    const { supabase } = useSupabase();
    const { user } = useUser();
    const userOutfits = useUserOutfitsStore((s) => s.outfits);
    const wardrobeItems = useUserWardrobeStore((s) => s.items);
    const wardrobeOutfits = useUserWardrobeStore((s) => s.outfits);

    const [activeTimeTab, setActiveTimeTab] = useState<TimeTab>("Day");
    const [metricFilter, setMetricFilter] = useState<MetricFilter>("Both");
    const [chartMode, setChartMode] = useState<"graph" | "bars">("graph");
    const [chartWidth, setChartWidth] = useState(0);
    const [categoryIdx, setCategoryIdx] = useState(0);
    const [selectedIndex, setSelectedIndex] = useState<number>(() => {
      const day = new Date().getDay();
      return day === 0 ? 6 : day - 1;
    });
    const [wearLogs, setWearLogs] = useState<
      { item_id: string; worn_at: string }[]
    >([]);

    const selectedCategory: CategoryFilter = CATEGORIES[categoryIdx];

    useEffect(() => {
      let mounted = true;
      async function loadLogs() {
        if (!supabase || !user) return;
        try {
          const since = new Date();
          since.setMonth(since.getMonth() - 7);
          const rows = await fetchSupabaseRows<{
            item_id: string;
            worn_at: string;
          }>({
            supabase,
            table: "wear_logs",
            select: "item_id, worn_at",
            userId: user.id,
            cacheKeySuffix: "perf-7m",
            apply: (q) =>
              q
                .eq("user_id", user.id)
                .gte("worn_at", since.toISOString())
                .limit(500),
          });
          if (mounted) setWearLogs(rows || []);
        } catch (err) {
          console.warn("WardrobePerformanceChart wear_logs error:", err);
        }
      }
      loadLogs();
      return () => {
        mounted = false;
      };
    }, [supabase, user]);

    const filteredItemIds = useMemo(() => {
      if (selectedCategory === "All") return null;
      const needle = selectedCategory.toLowerCase();
      return new Set(
        wardrobeItems
          .filter((it) => (it.category || "").toLowerCase().includes(needle))
          .map((it) => it.id),
      );
    }, [wardrobeItems, selectedCategory]);

    const totalWardrobeCount = Math.max(
      filteredItemIds ? filteredItemIds.size : wardrobeItems.length,
      1,
    );

    // Build daily buckets: dateKey -> { itemIds: Set, outfits: number }
    const dailyMap = useMemo(() => {
      const map: Record<
        string,
        { itemIds: Set<string>; outfits: number }
      > = {};

      const ensure = (key: string) => {
        if (!map[key]) {
          map[key] = { itemIds: new Set<string>(), outfits: 0 };
        }
        return map[key];
      };

      wearLogs.forEach((log) => {
        if (!log.worn_at) return;
        if (filteredItemIds && !filteredItemIds.has(log.item_id)) return;
        const key = toDateKey(new Date(log.worn_at));
        ensure(key).itemIds.add(log.item_id);
      });

      userOutfits.forEach((o) => {
        const rawDate = o.scheduledDate || o.createdAt;
        if (!rawDate) return;
        const key = o.scheduledDate
          ? o.scheduledDate.slice(0, 10)
          : toDateKey(new Date(rawDate));
        const bucket = ensure(key);
        bucket.outfits += 1;
        (o.items || []).forEach((itemId) => {
          if (!filteredItemIds || filteredItemIds.has(itemId)) {
            bucket.itemIds.add(itemId);
          }
        });
      });

      wardrobeOutfits.forEach((o: any) => {
        const rawDate = o.created_at || o.createdAt;
        if (!rawDate) return;
        const key = toDateKey(new Date(rawDate));
        ensure(key).outfits += 1;
      });

      return map;
    }, [wearLogs, userOutfits, wardrobeOutfits, filteredItemIds]);

    const data: ChartItem[] = useMemo(() => {
      const summarizeRange = (keys: string[]) => {
        const itemSet = new Set<string>();
        let outfitsCount = 0;
        keys.forEach((k) => {
          const b = dailyMap[k];
          if (!b) return;
          b.itemIds.forEach((id) => itemSet.add(id));
          outfitsCount += b.outfits;
        });
        const itemsCount = itemSet.size;
        const hasActivity = itemsCount > 0 || outfitsCount > 0;
        const usageRate = hasActivity
          ? Math.min(100, Math.round((itemsCount / totalWardrobeCount) * 100))
          : 0;
        return { usageRate, outfitsCount, itemsCount, hasActivity };
      };

      let result: ChartItem[];

      if (activeTimeTab === "Day") {
        const now = new Date();
        const nowDay = now.getDay();
        const mondayDiff = now.getDate() - nowDay + (nowDay === 0 ? -6 : 1);
        const monday = new Date(now);
        monday.setDate(mondayDiff);
        const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

        result = dayLabels.map((label, i) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          return { label, ...summarizeRange([toDateKey(d)]) };
        });

        if (result.every((item) => !item.hasActivity)) {
          const mockDay = [
            { usageRate: 64, outfitsCount: 2, itemsCount: 5 },
            { usageRate: 48, outfitsCount: 1, itemsCount: 3 },
            { usageRate: 82, outfitsCount: 3, itemsCount: 7 },
            { usageRate: 35, outfitsCount: 1, itemsCount: 2 },
            { usageRate: 76, outfitsCount: 2, itemsCount: 6 },
            { usageRate: 92, outfitsCount: 4, itemsCount: 9 },
            { usageRate: 58, outfitsCount: 2, itemsCount: 4 },
          ];
          const factor = categoryIdx === 0 ? 1 : Math.max(0.45, 1 - categoryIdx * 0.14);
          result = dayLabels.map((label, i) => ({
            label,
            usageRate: Math.round(mockDay[i].usageRate * factor),
            outfitsCount: Math.max(1, Math.round(mockDay[i].outfitsCount * factor)),
            itemsCount: Math.max(1, Math.round(mockDay[i].itemsCount * factor)),
            hasActivity: true,
          }));
        }
        return result;
      }

      if (activeTimeTab === "Week") {
        const now = new Date();
        const nowDay = now.getDay();
        const thisMonday = new Date(now);
        thisMonday.setDate(now.getDate() - nowDay + (nowDay === 0 ? -6 : 1));
        const weeks: ChartItem[] = [];

        for (let w = 6; w >= 0; w--) {
          const weekMon = new Date(thisMonday);
          weekMon.setDate(thisMonday.getDate() - w * 7);
          const keys: string[] = [];
          for (let d = 0; d < 7; d++) {
            const dayDate = new Date(weekMon);
            dayDate.setDate(weekMon.getDate() + d);
            keys.push(toDateKey(dayDate));
          }
          weeks.push({
            label: w === 0 ? "Now" : `${w}w`,
            ...summarizeRange(keys),
          });
        }

        if (weeks.every((item) => !item.hasActivity)) {
          const mockWeek = [
            { usageRate: 52, outfitsCount: 6, itemsCount: 14 },
            { usageRate: 68, outfitsCount: 9, itemsCount: 19 },
            { usageRate: 44, outfitsCount: 5, itemsCount: 11 },
            { usageRate: 79, outfitsCount: 11, itemsCount: 24 },
            { usageRate: 85, outfitsCount: 13, itemsCount: 27 },
            { usageRate: 61, outfitsCount: 8, itemsCount: 17 },
            { usageRate: 90, outfitsCount: 14, itemsCount: 29 },
          ];
          const factor = categoryIdx === 0 ? 1 : Math.max(0.45, 1 - categoryIdx * 0.14);
          return weeks.map((w, i) => ({
            label: w.label,
            usageRate: Math.round(mockWeek[i].usageRate * factor),
            outfitsCount: Math.max(1, Math.round(mockWeek[i].outfitsCount * factor)),
            itemsCount: Math.max(1, Math.round(mockWeek[i].itemsCount * factor)),
            hasActivity: true,
          }));
        }
        return weeks;
      }

      const now = new Date();
      const monthNames = [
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
      ];
      const months: ChartItem[] = [];
      for (let m = 6; m >= 0; m--) {
        const target = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const year = target.getFullYear();
        const month = target.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const keys: string[] = [];
        for (let d = 1; d <= daysInMonth; d++) {
          keys.push(toDateKey(new Date(year, month, d)));
        }
        months.push({
          label: monthNames[month],
          ...summarizeRange(keys),
        });
      }

      if (months.every((item) => !item.hasActivity)) {
        const mockMonth = [
          { usageRate: 46, outfitsCount: 18, itemsCount: 42 },
          { usageRate: 58, outfitsCount: 22, itemsCount: 51 },
          { usageRate: 72, outfitsCount: 29, itemsCount: 64 },
          { usageRate: 64, outfitsCount: 25, itemsCount: 57 },
          { usageRate: 81, outfitsCount: 33, itemsCount: 73 },
          { usageRate: 76, outfitsCount: 30, itemsCount: 68 },
          { usageRate: 88, outfitsCount: 36, itemsCount: 81 },
        ];
        const factor = categoryIdx === 0 ? 1 : Math.max(0.45, 1 - categoryIdx * 0.14);
        return months.map((m, i) => ({
          label: m.label,
          usageRate: Math.round(mockMonth[i].usageRate * factor),
          outfitsCount: Math.max(1, Math.round(mockMonth[i].outfitsCount * factor)),
          itemsCount: Math.max(1, Math.round(mockMonth[i].itemsCount * factor)),
          hasActivity: true,
        }));
      }
      return months;
    }, [activeTimeTab, dailyMap, totalWardrobeCount, categoryIdx]);

    const activeItems = data.filter((d) => d.hasActivity);
    const maxOutfits =
      activeItems.length > 0
        ? Math.max(...activeItems.map((d) => d.outfitsCount), 1)
        : 1;
    const maxItems =
      activeItems.length > 0
        ? Math.max(...activeItems.map((d) => d.itemsCount), 1)
        : 1;

    const handleTabChange = (tab: TimeTab) => {
      setActiveTimeTab(tab);
      if (tab === "Day") {
        const day = new Date().getDay();
        setSelectedIndex(day === 0 ? 6 : day - 1);
      } else {
        setSelectedIndex(6);
      }
    };

    const timeTabs: TimeTab[] = ["Day", "Week", "Month"];

    return (
      <View
        style={{
          marginHorizontal: 20,
          marginTop: 12,
          marginBottom: 6,
          backgroundColor: "#101010",
          borderRadius: 24,
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.10)",
          padding: 16,
          height: 320,
          justifyContent: "space-between",
        }}
      >
        {/* Header Row: Title & Day | Week | Month switcher */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text
              style={{
                fontSize: 17,
                fontFamily: "Inter_700Bold",
                color: "#E7E9EA",
                marginLeft: 2,
              }}
            >
              Performance
            </Text>

            <TouchableOpacity
              onPress={() =>
                setChartMode((m) => (m === "graph" ? "bars" : "graph"))
              }
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Toggle graph or bar view"
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {chartMode === "graph" ? (
                <IconChartBar size={14} color="#E7E9EA" strokeWidth={2} />
              ) : (
                <IconChartLine size={14} color="#E7E9EA" strokeWidth={2} />
              )}
            </TouchableOpacity>
          </View>

          <View
            style={{
              flexDirection: "row",
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              borderRadius: 20,
              padding: 3,
            }}
          >
            {timeTabs.map((tab) => {
              const active = activeTimeTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => handleTabChange(tab)}
                  activeOpacity={0.75}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 16,
                    backgroundColor: active ? "#202327" : "transparent",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: active
                        ? "Inter_700Bold"
                        : "Inter_400Regular",
                      color: active ? "#FFFFFF" : "#71767B",
                    }}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Filter Pills */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginBottom: 12,
            flexWrap: "wrap",
          }}
        >
          {/* Category Cycle Pill */}
          <TouchableOpacity
            onPress={() =>
              setCategoryIdx((prev) => (prev + 1) % CATEGORIES.length)
            }
            activeOpacity={0.7}
            style={{
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 12,
              backgroundColor: "rgba(255, 255, 255, 0.08)",
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontFamily: "Inter_600SemiBold",
                color: "#E7E9EA",
              }}
            >
              {selectedCategory === "All" ? "All Cat" : selectedCategory}
            </Text>
          </TouchableOpacity>

          {/* All */}
          <TouchableOpacity
            onPress={() => setMetricFilter("Both")}
            activeOpacity={0.7}
            style={{
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 12,
              backgroundColor:
                metricFilter === "Both" ? "#EFF3F4" : "transparent",
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontFamily:
                  metricFilter === "Both"
                    ? "Inter_700Bold"
                    : "Inter_500Medium",
                color: metricFilter === "Both" ? "#0F1419" : "#71767B",
              }}
            >
              All
            </Text>
          </TouchableOpacity>

          {/* Usage (%) */}
          <TouchableOpacity
            onPress={() => setMetricFilter("Usage")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 12,
              backgroundColor:
                metricFilter === "Usage" ? `${COLOR_USAGE}22` : "transparent",
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: COLOR_USAGE,
                opacity: metricFilter === "Usage" ? 1 : 0.6,
              }}
            />
            <Text
              style={{
                fontSize: 11,
                fontFamily:
                  metricFilter === "Usage"
                    ? "Inter_700Bold"
                    : "Inter_500Medium",
                color: metricFilter === "Usage" ? COLOR_USAGE : "#71767B",
              }}
            >
              Usage (%)
            </Text>
          </TouchableOpacity>

          {/* Outfits */}
          <TouchableOpacity
            onPress={() => setMetricFilter("Outfits")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 12,
              backgroundColor:
                metricFilter === "Outfits"
                  ? `${COLOR_OUTFITS}22`
                  : "transparent",
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: COLOR_OUTFITS,
                opacity: metricFilter === "Outfits" ? 1 : 0.6,
              }}
            />
            <Text
              style={{
                fontSize: 11,
                fontFamily:
                  metricFilter === "Outfits"
                    ? "Inter_700Bold"
                    : "Inter_500Medium",
                color: metricFilter === "Outfits" ? COLOR_OUTFITS : "#71767B",
              }}
            >
              Outfits
            </Text>
          </TouchableOpacity>

          {/* Items */}
          <TouchableOpacity
            onPress={() => setMetricFilter("Items")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 12,
              backgroundColor:
                metricFilter === "Items" ? `${COLOR_ITEMS}22` : "transparent",
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: COLOR_ITEMS,
                opacity: metricFilter === "Items" ? 1 : 0.6,
              }}
            />
            <Text
              style={{
                fontSize: 11,
                fontFamily:
                  metricFilter === "Items"
                    ? "Inter_700Bold"
                    : "Inter_500Medium",
                color: metricFilter === "Items" ? COLOR_ITEMS : "#71767B",
              }}
            >
              Items
            </Text>
          </TouchableOpacity>
        </View>

        {/* Chart / Bars Container */}
        <View
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - chartWidth) > 1) {
              setChartWidth(w);
            }
          }}
          style={{ position: "relative" }}
        >
          {chartMode === "graph" && chartWidth > 0 && (() => {
            const svgH = CHART_AREA_HEIGHT;
            const topPad = 34;
            const bottomPad = 8;
            const plotH = svgH - topPad - bottomPad;
            const count = data.length;
            const colW = chartWidth / Math.max(count, 1);

            const showUsage = metricFilter === "Both" || metricFilter === "Usage";
            const showOutfits = metricFilter === "Both" || metricFilter === "Outfits";
            const showItems = metricFilter === "Items";

            const toY = (ratio: number) =>
              topPad + plotH * (1 - Math.max(0, Math.min(1, ratio)));

            const usagePts: Point[] = data.map((d, i) => ({
              x: colW * i + colW / 2,
              y: toY(d.hasActivity ? d.usageRate / 100 : 0),
            }));
            const outfitsPts: Point[] = data.map((d, i) => ({
              x: colW * i + colW / 2,
              y: toY(d.hasActivity ? d.outfitsCount / maxOutfits : 0),
            }));
            const itemsPts: Point[] = data.map((d, i) => ({
              x: colW * i + colW / 2,
              y: toY(d.hasActivity ? d.itemsCount / maxItems : 0),
            }));

            const baseLineY = topPad + plotH;
            const selX = colW * selectedIndex + colW / 2;

            return (
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: svgH,
                }}
              >
                <Svg width={chartWidth} height={svgH}>
                  <Defs>
                    <SvgLinearGradient id="usageGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={COLOR_USAGE} stopOpacity={0.28} />
                      <Stop offset="100%" stopColor={COLOR_USAGE} stopOpacity={0} />
                    </SvgLinearGradient>
                    <SvgLinearGradient id="outfitsGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={COLOR_OUTFITS} stopOpacity={0.24} />
                      <Stop offset="100%" stopColor={COLOR_OUTFITS} stopOpacity={0} />
                    </SvgLinearGradient>
                    <SvgLinearGradient id="itemsGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={COLOR_ITEMS} stopOpacity={0.28} />
                      <Stop offset="100%" stopColor={COLOR_ITEMS} stopOpacity={0} />
                    </SvgLinearGradient>
                  </Defs>

                  {/* Subtle horizontal guide lines */}
                  {[0.25, 0.5, 0.75, 1].map((frac) => {
                    const gy = toY(frac);
                    return (
                      <Line
                        key={frac}
                        x1={0}
                        y1={gy}
                        x2={chartWidth}
                        y2={gy}
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth={1}
                        strokeDasharray="3 4"
                      />
                    );
                  })}

                  {/* Active vertical indicator */}
                  <Line
                    x1={selX}
                    y1={topPad}
                    x2={selX}
                    y2={baseLineY}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />

                  {showItems && (
                    <>
                      <Path d={buildSmoothAreaPath(itemsPts, baseLineY)} fill="url(#itemsGrad)" />
                      <Path
                        d={buildSmoothLinePath(itemsPts)}
                        fill="none"
                        stroke={COLOR_ITEMS}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      {itemsPts[selectedIndex] && (
                        <>
                          <Circle cx={itemsPts[selectedIndex].x} cy={itemsPts[selectedIndex].y} r={7} fill={COLOR_ITEMS} opacity={0.25} />
                          <Circle cx={itemsPts[selectedIndex].x} cy={itemsPts[selectedIndex].y} r={4} fill="#FFFFFF" stroke={COLOR_ITEMS} strokeWidth={2} />
                        </>
                      )}
                    </>
                  )}

                  {showOutfits && !showItems && (
                    <>
                      <Path d={buildSmoothAreaPath(outfitsPts, baseLineY)} fill="url(#outfitsGrad)" />
                      <Path
                        d={buildSmoothLinePath(outfitsPts)}
                        fill="none"
                        stroke={COLOR_OUTFITS}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      {outfitsPts[selectedIndex] && (
                        <>
                          <Circle cx={outfitsPts[selectedIndex].x} cy={outfitsPts[selectedIndex].y} r={7} fill={COLOR_OUTFITS} opacity={0.25} />
                          <Circle cx={outfitsPts[selectedIndex].x} cy={outfitsPts[selectedIndex].y} r={4} fill="#FFFFFF" stroke={COLOR_OUTFITS} strokeWidth={2} />
                        </>
                      )}
                    </>
                  )}

                  {showUsage && !showItems && (
                    <>
                      <Path d={buildSmoothAreaPath(usagePts, baseLineY)} fill="url(#usageGrad)" />
                      <Path
                        d={buildSmoothLinePath(usagePts)}
                        fill="none"
                        stroke={COLOR_USAGE}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      {usagePts[selectedIndex] && (
                        <>
                          <Circle cx={usagePts[selectedIndex].x} cy={usagePts[selectedIndex].y} r={7} fill={COLOR_USAGE} opacity={0.25} />
                          <Circle cx={usagePts[selectedIndex].x} cy={usagePts[selectedIndex].y} r={4} fill="#FFFFFF" stroke={COLOR_USAGE} strokeWidth={2} />
                        </>
                      )}
                    </>
                  )}
                </Svg>
              </View>
            );
          })()}

        <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
          {data.map((item, index) => {
            const isSelected = index === selectedIndex;
            const hasData =
              item.hasActivity &&
              (item.usageRate > 0 ||
                item.outfitsCount > 0 ||
                item.itemsCount > 0);

            const usageHeight =
              hasData && item.usageRate > 0
                ? Math.max(12, (item.usageRate / 100) * BAR_MAX_HEIGHT)
                : 4;
            const outfitsHeight =
              hasData && item.outfitsCount > 0
                ? Math.max(12, (item.outfitsCount / maxOutfits) * BAR_MAX_HEIGHT)
                : 4;
            const itemsHeight =
              hasData && item.itemsCount > 0
                ? Math.max(12, (item.itemsCount / maxItems) * BAR_MAX_HEIGHT)
                : 4;

            const showUsage =
              metricFilter === "Both" || metricFilter === "Usage";
            const showOutfits =
              metricFilter === "Both" || metricFilter === "Outfits";
            const showItems = metricFilter === "Items";

            const isSingle = !showUsage || !showOutfits || showItems;
            const barWidth = isSingle ? 32 : 18;

            const targetBarHeight = !hasData
              ? 4
              : showItems
                ? itemsHeight
                : isSingle
                  ? showUsage
                    ? usageHeight
                    : outfitsHeight
                  : Math.max(usageHeight, outfitsHeight);

            return (
              <TouchableOpacity
                key={`${activeTimeTab}-${index}`}
                activeOpacity={0.8}
                onPress={() => setSelectedIndex(index)}
                style={{
                  alignItems: "center",
                  flex: 1,
                  zIndex: isSelected ? 99 : 1,
                }}
              >
                <View
                  style={{
                    height: CHART_AREA_HEIGHT,
                    width: "100%",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    position: "relative",
                  }}
                >
                  {/* Floating Tooltip */}
                  {isSelected && (
                    <View
                      style={{
                        position: "absolute",
                        bottom: targetBarHeight + 6,
                        alignItems: "center",
                        zIndex: 100,
                      }}
                      pointerEvents="none"
                    >
                      <View
                        style={{
                          backgroundColor: "#202327",
                          borderWidth: 1,
                          borderColor: "rgba(255, 255, 255, 0.14)",
                          borderRadius: 8,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          alignItems: "center",
                        }}
                      >
                        {!hasData ? (
                          <Text
                            style={{
                              color: "#8B98A5",
                              fontSize: 9.5,
                              fontFamily: "Inter_600SemiBold",
                              textAlign: "center",
                            }}
                          >
                            No{"\n"}activity
                          </Text>
                        ) : isSingle ? (
                          <Text
                            style={{
                              color: "#FFFFFF",
                              fontSize: 10,
                              fontFamily: "Inter_700Bold",
                            }}
                          >
                            {showItems
                              ? `${item.itemsCount}`
                              : showUsage
                                ? `${item.usageRate}%`
                                : `${item.outfitsCount}`}
                          </Text>
                        ) : (
                          <View
                            style={{
                              flexDirection: "row",
                              gap: 5,
                              alignItems: "center",
                            }}
                          >
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 3,
                              }}
                            >
                              <View
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: 2.5,
                                  backgroundColor: COLOR_USAGE,
                                }}
                              />
                              <Text
                                style={{
                                  color: "#FFFFFF",
                                  fontSize: 9,
                                  fontFamily: "Inter_700Bold",
                                }}
                              >
                                {item.usageRate}%
                              </Text>
                            </View>
                            <Text style={{ color: "#536471", fontSize: 8 }}>
                              |
                            </Text>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 3,
                              }}
                            >
                              <View
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: 2.5,
                                  backgroundColor: COLOR_OUTFITS,
                                }}
                              />
                              <Text
                                style={{
                                  color: "#FFFFFF",
                                  fontSize: 9,
                                  fontFamily: "Inter_700Bold",
                                }}
                              >
                                {item.outfitsCount}
                              </Text>
                            </View>
                          </View>
                        )}
                      </View>

                      {/* Caret Arrow */}
                      <View
                        style={{
                          width: 0,
                          height: 0,
                          borderLeftWidth: 4,
                          borderRightWidth: 4,
                          borderTopWidth: 4,
                          borderLeftColor: "transparent",
                          borderRightColor: "transparent",
                          borderTopColor: "#202327",
                        }}
                      />
                    </View>
                  )}

                  {/* Bars or Baseline (hidden in graph mode since SVG renders curve) */}
                  {chartMode === "graph" ? null : !hasData ? (
                    <View
                      style={{
                        width: isSingle ? 26 : 32,
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: isSelected
                          ? "#71767B"
                          : "rgba(255, 255, 255, 0.14)",
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "flex-end",
                        gap: 3,
                      }}
                    >
                      {showItems && (
                        <View
                          style={{
                            width: barWidth,
                            height: itemsHeight,
                            borderRadius: 4,
                            backgroundColor: COLOR_ITEMS,
                            opacity: isSelected ? 1 : 0.65,
                          }}
                        />
                      )}
                      {showUsage && !showItems && (
                        <View
                          style={{
                            width: barWidth,
                            height: usageHeight,
                            borderRadius: 4,
                            backgroundColor: COLOR_USAGE,
                            opacity: isSelected ? 1 : 0.65,
                          }}
                        />
                      )}
                      {showOutfits && !showItems && (
                        <View
                          style={{
                            width: barWidth,
                            height: outfitsHeight,
                            borderRadius: 4,
                            backgroundColor: COLOR_OUTFITS,
                            opacity: isSelected ? 1 : 0.65,
                          }}
                        />
                      )}
                    </View>
                  )}
                </View>

                <Text
                  style={{
                    fontSize: 10,
                    fontFamily: isSelected
                      ? "Inter_700Bold"
                      : "Inter_400Regular",
                    color: isSelected ? "#FFFFFF" : "#71767B",
                    marginTop: 6,
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        </View>
      </View>
    );
  },
);
