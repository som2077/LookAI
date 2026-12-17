import { OutfitAnalyzingCard } from "@/features/ai-styling/ui/OutfitAnalyzingCard";
import { useCalendarPlanStore } from "@/features/calendar/model/calendar-plan-store";
import { usePremiumLimits } from "@/features/payments/model/usePremiumLimits";
import { PendingBatchBanner } from "@/features/wardrobe/ui/PendingBatchBanner";
import {
  EmptyStyleBanner,
  NotifyBanner,
  RecentlyUploadedHeading,
} from "@/features/wardrobe/ui/RecentlyUploadedCard";
import { WardrobePerformanceChart } from "@/features/wardrobe/ui/WardrobePerformanceChart";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { AddClothesCTA } from "@/widgets/home/ui/AddClothesCTA";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { CalendarPlanBanner } from "@/widgets/home/ui/CalendarPlanBanner";
import { HomeHeader } from "@/widgets/home/ui/HomeHeader";
import { WeeklyCalendarStrip } from "@/widgets/home/ui/WeeklyCalendarStrip";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import { IconAlertTriangle } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React, { useRef } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const H_PADDING = 20;

// Approximate height of HomeHeader + WeeklyCalendarStrip combined
const HEADER_HEIGHT = 140;

export default function HomeScreen() {
  React.useEffect(() => {
    mixpanelAnalytics.captureEvent("home_viewed");
  }, []);

  const router = useRouter();
  const { canAddWardrobe, wardrobeCount, wardrobeLimit } = usePremiumLimits();
  const scrollY = useRef(new Animated.Value(0)).current;
  const { plannedOutfit, setPlannedOutfit } = useCalendarPlanStore();

  // Header stays in place (translateY counteracts scroll), clamped to HEADER_HEIGHT
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT],
    outputRange: [0, HEADER_HEIGHT],
    extrapolate: "clamp",
  });

  // Fade out header as content scrolls over it
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT * 0.6, HEADER_HEIGHT],
    outputRange: [1, 0.6, 0],
    extrapolate: "clamp",
  });

  const { onScroll: hideTabBarOnScroll } = useScrollToHideTabBar();

  return (
    <SwipeTabWrapper tabIndex={0}>
      <AppGradientBackground>
        <SafeAreaView className="flex-1">
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 140 }}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true, listener: hideTabBarOnScroll },
            )}
            scrollEventThrottle={16}
          >
            {/* Header & calendar — parallax: stays in place, content scrolls over */}
            <Animated.View
              style={{
                paddingHorizontal: H_PADDING,
                transform: [{ translateY: headerTranslateY }],
                opacity: headerOpacity,
                zIndex: 0,
              }}
            >
              <HomeHeader />
              <WeeklyCalendarStrip />
            </Animated.View>

            {/* Scrollable content — scrolls over the header */}
            <View style={{ zIndex: 1, position: "relative" }}>
              {!canAddWardrobe && (
                <View style={{ paddingHorizontal: H_PADDING }}>
                  <Pressable
                    onPress={() =>
                      router.push(
                        "/(root)/(subscription)/subscription" as never,
                      )
                    }
                    className="mt-4 flex-row border border-[#F4212E]/40 items-center bg-[#F4212E]/15 rounded-[16px] px-4 py-3"
                  >
                    <IconAlertTriangle
                      size={20}
                      color="#F4212E"
                      strokeWidth={1.5}
                    />
                    <Text
                      className="ml-3 text-[#FCA5A5] font-sans"
                      style={{ fontSize: 13, flex: 1, fontWeight: "600" }}
                    >
                      Wardrobe limit reached ({wardrobeCount}/{wardrobeLimit}).
                      Upgrade to Pro to add more items.
                    </Text>
                  </Pressable>
                </View>
              )}

              <WardrobePerformanceChart />

              <RecentlyUploadedHeading />
              <PendingBatchBanner />
              <NotifyBanner />
              <EmptyStyleBanner />
              <OutfitAnalyzingCard />
              {plannedOutfit && (
                <CalendarPlanBanner
                  title="Upcoming event"
                  plan={plannedOutfit as any}
                  onEdit={() => router.push("/(root)/calendar" as never)}
                  onRemove={() => setPlannedOutfit(null)}
                />
              )}
              <AddClothesCTA />
            </View>
          </Animated.ScrollView>
        </SafeAreaView>
      </AppGradientBackground>
    </SwipeTabWrapper>
  );
}
