import {
  IconLock,
  IconMapPin,
  IconTrendingUp,
} from "@tabler/icons-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { IconChevronRight } from "@tabler/icons-react-native";
import React, { useCallback, useState } from "react";
import {
  Dimensions,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Stop,
  LinearGradient as SvgLinearGradient,
  Text as SvgText,
} from "react-native-svg";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TrendItem {
  id: number;
  title: string;
  subtitle: string;
  location: string;
  trendPercent: number;
  rank: number;
  tag: string;
  tagColor: string;
  tagBg: string;
  colorTop: string;
  colorBottom: string;
  isPremium: boolean;
  emoji: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

export const LOCAL_TRENDS: TrendItem[] = [
  {
    id: 101,
    title: "Palazzo Pants",
    subtitle: "Trending near you",
    location: "Indore",
    trendPercent: 84,
    rank: 1,
    tag: "Casual",
    tagColor: "#10B981",
    tagBg: "rgba(16, 185, 129, 0.16)",
    colorTop: "#667EEA",
    colorBottom: "#764BA2",
    isPremium: false,
    emoji: "👖",
  },
  {
    id: 102,
    title: "Kurti Sets",
    subtitle: "Local favourite",
    location: "Indore",
    trendPercent: 78,
    rank: 2,
    tag: "Ethnic",
    tagColor: "#EF4444",
    tagBg: "rgba(239, 68, 68, 0.16)",
    colorTop: "#F093FB",
    colorBottom: "#F5576C",
    isPremium: false,
    emoji: "🎽",
  },
  {
    id: 103,
    title: "Cotton Coords",
    subtitle: "Weekend vibes",
    location: "Indore",
    trendPercent: 65,
    rank: 3,
    tag: "Comfort",
    tagColor: "#6366F1",
    tagBg: "rgba(99, 102, 241, 0.16)",
    colorTop: "#43E97B",
    colorBottom: "#38F9D7",
    isPremium: false,
    emoji: "👗",
  },
  {
    id: 104,
    title: "Linen Shirts",
    subtitle: "Summer essential",
    location: "Indore",
    trendPercent: 60,
    rank: 4,
    tag: "Summer",
    tagColor: "#F59E0B",
    tagBg: "rgba(245, 158, 11, 0.16)",
    colorTop: "#FDB99B",
    colorBottom: "#FF5F6D",
    isPremium: false,
    emoji: "👕",
  },
];

export const CELEBRITY_TRENDS: TrendItem[] = [
  {
    id: 201,
    title: "Deepika's Look",
    subtitle: "Cannes 2024 inspired",
    location: "Bollywood",
    trendPercent: 96,
    rank: 1,
    tag: "Celeb",
    tagColor: "#EC4899",
    tagBg: "rgba(236, 72, 153, 0.16)",
    colorTop: "#FA709A",
    colorBottom: "#FEE140",
    isPremium: true,
    emoji: "💃",
  },
  {
    id: 202,
    title: "Alia's Ethnic",
    subtitle: "Wedding season pick",
    location: "Bollywood",
    trendPercent: 88,
    rank: 2,
    tag: "Ethnic",
    tagColor: "#EF4444",
    tagBg: "rgba(239, 68, 68, 0.16)",
    colorTop: "#F093FB",
    colorBottom: "#F5576C",
    isPremium: true,
    emoji: "🌸",
  },
  {
    id: 203,
    title: "Ranveer Bold",
    subtitle: "Street style king",
    location: "Bollywood",
    trendPercent: 81,
    rank: 3,
    tag: "Bold",
    tagColor: "#8B5CF6",
    tagBg: "rgba(139, 92, 246, 0.16)",
    colorTop: "#4FACFE",
    colorBottom: "#00F2FE",
    isPremium: true,
    emoji: "🕺",
  },
  {
    id: 204,
    title: "Kiara's Glam",
    subtitle: "Red carpet queen",
    location: "Bollywood",
    trendPercent: 75,
    rank: 4,
    tag: "Glam",
    tagColor: "#F59E0B",
    tagBg: "rgba(245, 158, 11, 0.16)",
    colorTop: "#FDDB92",
    colorBottom: "#D1FDFF",
    isPremium: true,
    emoji: "✨",
  },
];

export const GLOBAL_TRENDS: TrendItem[] = [
  {
    id: 301,
    title: "Y2K Revival",
    subtitle: "Going viral worldwide",
    location: "Global",
    trendPercent: 92,
    rank: 1,
    tag: "Retro",
    tagColor: "#EC4899",
    tagBg: "rgba(236, 72, 153, 0.16)",
    colorTop: "#FA709A",
    colorBottom: "#FEE140",
    isPremium: false,
    emoji: "💫",
  },
  {
    id: 302,
    title: "Quiet Luxury",
    subtitle: "Minimalist movement",
    location: "Global",
    trendPercent: 89,
    rank: 2,
    tag: "Minimal",
    tagColor: "#6B7280",
    tagBg: "rgba(156, 163, 175, 0.16)",
    colorTop: "#E0EAF4",
    colorBottom: "#667EEA",
    isPremium: false,
    emoji: "🤍",
  },
  {
    id: 303,
    title: "Gorpcore",
    subtitle: "Outdoor street style",
    location: "Global",
    trendPercent: 74,
    rank: 3,
    tag: "Outdoor",
    tagColor: "#10B981",
    tagBg: "rgba(16, 185, 129, 0.16)",
    colorTop: "#43E97B",
    colorBottom: "#38F9D7",
    isPremium: false,
    emoji: "🏔️",
  },
  {
    id: 304,
    title: "Barbiecore",
    subtitle: "Pink is the new black",
    location: "Global",
    trendPercent: 70,
    rank: 4,
    tag: "Fun",
    tagColor: "#EC4899",
    tagBg: "rgba(236, 72, 153, 0.16)",
    colorTop: "#FF9A9E",
    colorBottom: "#FECFEF",
    isPremium: false,
    emoji: "💕",
  },
];

// ─── Reusable Trend Card ──────────────────────────────────────────────────────

const RANK_COLORS = ["#D97706", "#9B9BAF", "#CD7C46"];

export const TrendCard = React.memo(function TrendCard({
  trend,
  compact = false,
}: {
  trend: TrendItem;
  compact?: boolean;
}) {
  const rankColor = RANK_COLORS[trend.rank - 1] ?? "#9B9BAF";
  const cardWidth = compact ? 130 : 148;
  const imageHeight = compact ? 120 : 140;

  return (
    <Pressable
      style={{
        width: cardWidth,
        marginRight: 12,
        backgroundColor: "rgba(22, 24, 28, 0.85)",
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.12)",
        overflow: "hidden",
      }}
    >
      {/* Visual Area with Diagonal Gradient Background */}
      <LinearGradient
        colors={[trend.colorTop, trend.colorBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          height: imageHeight,
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {/* Rank Number Circle Badge */}
        <View
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: rankColor,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1.5,
            borderColor: "#FFFFFF",
            shadowColor: "#000000",
            shadowOpacity: 0.04,
            shadowRadius: 2,
            shadowOffset: { width: 0, height: 1 },
            elevation: 1,
          }}
        >
          <Text
            style={{
              fontSize: 9,
              fontFamily: "TikTokSans16pt-Bold",
              color: "#FFFFFF",
            }}
          >
            #{trend.rank}
          </Text>
        </View>

        {/* Premium IconLock Badge */}
        {trend.isPremium && (
          <View
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: "rgba(29, 26, 39, 0.45)",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.2)",
            }}
          >
            <IconLock size={11} color="#FFFFFF" />
          </View>
        )}

        {/* Floating Glassmorphic Emoji Center */}
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: "rgba(255, 255, 255, 0.22)",
            borderWidth: 1,
            borderColor: "rgba(255, 255, 255, 0.35)",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000000",
            shadowOpacity: 0.08,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          }}
        >
          <Text style={{ fontSize: 25 }}>{trend.emoji}</Text>
        </View>

        {/* Glassmorphic Trending % Pill Badge */}
        <View
          style={{
            position: "absolute",
            bottom: 8,
            right: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 2.5,
            backgroundColor: "rgba(29, 26, 39, 0.62)",
            borderRadius: 8,
            paddingHorizontal: 6.5,
            paddingVertical: 3,
            borderWidth: 0.5,
            borderColor: "rgba(255, 255, 255, 0.15)",
          }}
        >
          <IconTrendingUp size={9} color="#1D9E75" />
          <Text
            style={{
              fontSize: 9,
              fontFamily: "TikTokSans16pt-Bold",
              color: "#FFFFFF",
            }}
          >
            {trend.trendPercent}%
          </Text>
        </View>
      </LinearGradient>

      {/* Item Metadata */}
      <View style={{ padding: 12 }}>
        <View
          style={{
            alignSelf: "flex-start",
            backgroundColor: trend.tagBg,
            borderRadius: 6,
            borderWidth: 0.5,
            borderColor: trend.tagColor + "28",
            paddingHorizontal: 6.5,
            paddingVertical: 2,
            marginBottom: 6,
          }}
        >
          <Text
            style={{
              fontSize: 8,
              fontFamily: "TikTokSans16pt-Bold",
              color: trend.tagColor,
              letterSpacing: 0.5,
            }}
          >
            {trend.tag.toUpperCase()}
          </Text>
        </View>

        <Text
          numberOfLines={1}
          style={{
            fontSize: 13,
            fontFamily: "TikTokSans16pt-Bold",
            color: "#E7E9EA",
            marginBottom: 4,
          }}
        >
          {trend.title}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 3.5 }}>
          <IconMapPin size={9.5} color="#71767B" />
          <Text
            style={{
              fontSize: 9.5,
              color: "#71767B",
              fontFamily: "TikTokSans16pt-Medium",
            }}
          >
            {trend.location}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

// ─── Trend Chart Card (Crossing Bezier Curves Comparison) ──────────────────────

type CategoryType = "Near you" | "Celebrity" | "Global";

const CATEGORY_CHART_DATA: Record<
  CategoryType,
  {
    title: string;
    subtitle: string;
    points: {
      yStart: number;
      yRedDip: number;
      yRedPeak: number;
      yBlackPeak: number;
      yBlackEnd: number;
    };
    labels: { red: string; black: string };
    caption: string;
  }
> = {
  "Near you": {
    title: "Indore Trend Velocity",
    subtitle: "Palazzo Pants vs Kurti Sets local growth",
    points: {
      yStart: 50,
      yRedDip: 90,
      yRedPeak: 25,
      yBlackPeak: 50,
      yBlackEnd: 110,
    },
    labels: { red: "Palazzo Pants", black: "Kurti Sets" },
    caption: "85% of Indore users styling Palazzo Pants this month.",
  },
  Celebrity: {
    title: "Bollywood Look Adoption",
    subtitle: "Deepika's Cannes Look vs Alia's Wedding season pick",
    points: {
      yStart: 35,
      yRedDip: 75,
      yRedPeak: 15,
      yBlackPeak: 35,
      yBlackEnd: 110,
    },
    labels: { red: "Deepika Cannes", black: "Alia Wedding" },
    caption: "96% velocity spike on Deepika Cannes style replicas.",
  },
  Global: {
    title: "Global Movement Speed",
    subtitle: "Y2K Revival vs Quiet Luxury global velocity",
    points: {
      yStart: 60,
      yRedDip: 85,
      yRedPeak: 30,
      yBlackPeak: 60,
      yBlackEnd: 110,
    },
    labels: { red: "Y2K Revival", black: "Quiet Luxury" },
    caption: "Y2K styles continue viral adoption cycles across global regions.",
  },
};

const CATEGORIES = ["Near you", "Celebrity", "Global"] as const;

interface TrendChartCardProps {
  activeCategory: CategoryType;
  setActiveCategory: (cat: CategoryType) => void;
}

const SCREEN_WIDTH_TREND = Dimensions.get("window").width;

export const TrendChartCard = React.memo(function TrendChartCard({
  activeCategory,
  setActiveCategory,
}: TrendChartCardProps) {
  const containerWidth = SCREEN_WIDTH_TREND - 40; // mx-5 is 20 padding on each side
  const svgHeight = 155;
  const paddingLeft = 24;
  const paddingRight = 24;
  const chartWidth = containerWidth - paddingLeft - paddingRight;

  const xStart = paddingLeft;
  const xEnd = containerWidth - paddingRight;
  const yBaseline = 110;

  const activeChart = CATEGORY_CHART_DATA[activeCategory];
  const { yStart, yRedDip, yRedPeak, yBlackPeak, yBlackEnd } =
    activeChart.points;

  // Red curve coordinates (Starts at yStart, dips to yRedDip, rises to yRedPeak)
  const dRed = `M ${xStart} ${yStart} C ${xStart + chartWidth / 3} ${yStart - 10}, ${xStart + chartWidth / 3} ${yRedDip + 15}, ${xStart + chartWidth / 2} ${yRedDip - 5} C ${xStart + (2 * chartWidth) / 3} ${yRedDip - 25}, ${xStart + (3 * chartWidth) / 4} ${yRedPeak}, ${xEnd} ${yRedPeak}`;
  const dRedClosed = `${dRed} L ${xEnd} ${yBaseline} L ${xStart} ${yBaseline} Z`;

  // Black curve coordinates (Starts at yStart, stays around yBlackPeak, declines to yBlackEnd)
  const dBlack = `M ${xStart} ${yStart} C ${xStart + chartWidth / 2} ${yBlackPeak - 10}, ${xStart + chartWidth / 2} ${yBlackEnd}, ${xEnd} ${yBlackEnd}`;
  const dBlackClosed = `${dBlack} L ${xEnd} ${yBaseline} L ${xStart} ${yBaseline} Z`;

  return (
    <View
      style={{
        backgroundColor: "rgba(22, 24, 28, 0.80)",
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.12)",
        padding: 16,
        marginHorizontal: 20,
        marginBottom: 20,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontFamily: "TikTokSans16pt-Bold",
          color: "#E7E9EA",
          marginBottom: 2,
        }}
      >
        {activeChart.title}
      </Text>
      <Text
        style={{
          fontSize: 11,
          fontFamily: "TikTokSans16pt-Medium",
          color: "#71767B",
          marginBottom: 10,
        }}
        numberOfLines={1}
      >
        {activeChart.subtitle}
      </Text>

      <View
        style={{
          width: containerWidth - 32,
          height: svgHeight,
          marginLeft: -8,
        }}
      >
        <Svg width={containerWidth - 32} height={svgHeight}>
          <Defs>
            <SvgLinearGradient id="redGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#F4212E" stopOpacity={0.22} />
              <Stop offset="100%" stopColor="#F4212E" stopOpacity={0.0} />
            </SvgLinearGradient>
            <SvgLinearGradient id="blackGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#1D9BF0" stopOpacity={0.18} />
              <Stop offset="100%" stopColor="#1D9BF0" stopOpacity={0.0} />
            </SvgLinearGradient>
          </Defs>

          {/* Dotted horizontal helper lines */}
          <Line
            x1={xStart}
            y1={40}
            x2={xEnd}
            y2={40}
            stroke="#2F3336"
            strokeWidth={1}
            strokeDasharray="4,4"
          />
          <Line
            x1={xStart}
            y1={75}
            x2={xEnd}
            y2={75}
            stroke="#2F3336"
            strokeWidth={1}
            strokeDasharray="4,4"
          />

          {/* Baseline axis */}
          <Line
            x1={xStart}
            y1={yBaseline}
            x2={xEnd}
            y2={yBaseline}
            stroke="#2F3336"
            strokeWidth={1}
          />

          {/* Fills */}
          <Path d={dBlackClosed} fill="url(#blackGrad)" />
          <Path d={dRedClosed} fill="url(#redGrad)" />

          {/* Lines */}
          <Path
            d={dBlack}
            fill="none"
            stroke="#1D9BF0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <Path
            d={dRed}
            fill="none"
            stroke="#F4212E"
            strokeWidth={2.5}
            strokeLinecap="round"
          />

          {/* Start and end points */}
          <Circle
            cx={xStart}
            cy={yStart}
            r={4.5}
            fill="#16181C"
            stroke="#1D9BF0"
            strokeWidth={2}
          />
          <Circle
            cx={xEnd}
            cy={yBlackEnd}
            r={4.5}
            fill="#16181C"
            stroke="#1D9BF0"
            strokeWidth={2}
          />

          {/* IconX Axis labels */}
          <SvgText
            x={xStart}
            y={yBaseline + 18}
            textAnchor="start"
            fill="#71767B"
            fontSize={10}
            fontFamily="TikTokSans16pt-Bold"
          >
            Month 1
          </SvgText>
          <SvgText
            x={xEnd}
            y={yBaseline + 18}
            textAnchor="end"
            fill="#71767B"
            fontSize={10}
            fontFamily="TikTokSans16pt-Bold"
          >
            Month 6
          </SvgText>

          {/* In-chart Curve Labels */}
          <SvgText
            x={xEnd - 10}
            y={yRedPeak + 14}
            textAnchor="end"
            fill="#F4212E"
            fontSize={9.5}
            fontFamily="TikTokSans16pt-Bold"
          >
            {activeChart.labels.red}
          </SvgText>
          <SvgText
            x={xEnd - 10}
            y={yBlackEnd - 12}
            textAnchor="end"
            fill="#1D9BF0"
            fontSize={9.5}
            fontFamily="TikTokSans16pt-Bold"
          >
            {activeChart.labels.black}
          </SvgText>
        </Svg>
      </View>

      {/* Horizontal Selector Bar inside Trend Chart Card */}
      <View className="flex-row items-center justify-between bg-white/5 border border-white/10 rounded-[10px] p-1 mt-1 mb-3">
        {CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          return (
            <TouchableOpacity
              key={category}
              onPress={() => setActiveCategory(category)}
              className="flex-1 items-center justify-center py-2"
              style={
                isActive
                  ? {
                      backgroundColor: "rgba(255, 255, 255, 0.14)",
                      borderRadius: 10,
                    }
                  : {}
              }
            >
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: isActive
                    ? "TikTokSans16pt-Bold"
                    : "TikTokSans16pt-Medium",
                  color: isActive ? "#FFFFFF" : "#71767B",
                }}
              >
                {category === "Near you" ? "Near you" : category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Descriptive caption */}
      <Text
        style={{
          fontSize: 11,
          fontFamily: "TikTokSans16pt-SemiBold",
          color: "#8B98A5",
          textAlign: "center",
          lineHeight: 17,
          marginTop: 4,
          paddingHorizontal: 8,
        }}
      >
        {activeChart.caption}
      </Text>
    </View>
  );
});

// ─── Main TrendFeed Component (used on Home screen) ──────────────────────────

export const TrendFeed = React.memo(function TrendFeed() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] =
    useState<CategoryType>("Near you");

  const handleSeeAll = useCallback(() => {
    router.push("/(root)/trend-feed" as never);
  }, [router]);

  return (
    <View style={{ marginTop: 24, marginBottom: 85 }}>
      {/* ── Header ── */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 24,
          marginBottom: 12,
        }}
      >
        <View>
          <Text
            style={{
              fontSize: 20,
              fontFamily: "TikTokSans16pt-Bold",
              color: "#E7E9EA",
            }}
          >
            Trend Feed
          </Text>
        </View>

        <TouchableOpacity onPress={handleSeeAll}>
          <IconChevronRight size={20} color="#E7E9EA" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {/* Trend comparison graph card (Cal AI style with horizontal selector) */}
      <TrendChartCard
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />
    </View>
  );
});
