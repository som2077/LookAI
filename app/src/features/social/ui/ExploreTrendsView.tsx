import {
  CELEBRITY_TRENDS,
  GLOBAL_TRENDS,
  LOCAL_TRENDS,
  TrendCard,
  TrendChartCard,
  type TrendItem,
} from "@/features/social/ui/TrendFeed";
import { FONTS } from "@/shared/constants/fonts";
import { COLORS } from "@/shared/theme/tokens";
import { IconChevronRight, IconFlame, IconMapPin, IconWorld } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

type TrendCategory = "Near you" | "Celebrity" | "Global";

const TREND_SECTIONS: {
  key: string;
  title: string;
  subtitle: string;
  items: TrendItem[];
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  iconColor: string;
}[] = [
  {
    key: "local",
    title: "Trending near you",
    subtitle: "Popular silhouettes in your city",
    items: LOCAL_TRENDS,
    Icon: IconMapPin,
    iconColor: "#10B981",
  },
  {
    key: "celebrity",
    title: "Celebrity & red carpet",
    subtitle: "Most recreated looks this week",
    items: CELEBRITY_TRENDS,
    Icon: IconFlame,
    iconColor: "#EC4899",
  },
  {
    key: "global",
    title: "Global movements",
    subtitle: "Worldwide style aesthetics",
    items: GLOBAL_TRENDS,
    Icon: IconWorld,
    iconColor: COLORS.accentBlue,
  },
];

export function ExploreTrendsView({
  topPadding,
  onScroll,
}: {
  topPadding: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
}) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<TrendCategory>("Near you");

  return (
    <ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: topPadding,
        paddingBottom: 120,
      }}
    >
      <TrendChartCard
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />

      {TREND_SECTIONS.map(({ key, title, subtitle, items, Icon, iconColor }) => (
        <View key={key} style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleGroup}>
              <View style={styles.sectionTitleRow}>
                <Icon size={16} color={iconColor} strokeWidth={2.1} />
                <Text style={styles.sectionTitle}>{title}</Text>
              </View>
              <Text style={styles.sectionSubtitle}>{subtitle}</Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/(root)/(social)/trend-feed" as never)}
              hitSlop={8}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>See all</Text>
              <IconChevronRight
                size={15}
                color={COLORS.textSecondary}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {items.map((trend) => (
              <TrendCard key={trend.id} trend={trend} />
            ))}
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 22,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitleGroup: {
    flex: 1,
    marginRight: 8,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  seeAllText: {
    fontSize: 13,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
  },
  horizontalList: {
    paddingLeft: 20,
    paddingRight: 8,
  },
});
