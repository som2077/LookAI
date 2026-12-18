import { useUser } from "@/shared/auth";
import type { MaterialTopTabBarProps } from "@react-navigation/material-top-tabs";
import { IconHanger, IconPlus } from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import { useRouter, type Href } from "expo-router";
import LottieView, { type AnimationObject } from "lottie-react-native";
import React, { ReactNode, useCallback, useEffect, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUIStore } from "@/shared/ui/ui-store";
import { AddActionMenu } from "./AddActionMenu";

const ACTIVE_TAB_COLOR = "#FFFFFF";
const TAB_ICON_SIZE = 25;
const LOTTIE_ICON_SIZE = 25;

const LOTTIE_TAB_ICONS: Record<string, AnimationObject> = {
  index: require("@/assets/icons/home.json"),
  explore: require("@/assets/icons/explore.json"),
};

const TAB_ICON_COMPONENTS: Record<
  string,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  wardrobe: IconHanger,
};

const TabButton = React.memo(function TabButton({
  onPress,
  focused,
  children,
  testID,
  accessibilityLabel,
}: {
  onPress: () => void;
  focused: boolean;
  children: ReactNode;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const handlePressIn = useCallback(() => {
    Haptics.selectionAsync();
  }, []);

  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={handlePressIn}
      style={styles.tabItem}
    >
      <View style={styles.iconWrapper}>
        {focused ? (
          <View pointerEvents="none" style={styles.activePill} />
        ) : null}
        {children}
      </View>
    </Pressable>
  );
});

export function CustomTabBar({
  state,
  descriptors,
  navigation,
}: MaterialTopTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUser();
  const [menuVisible, setMenuVisible] = useState(false);
  const isTabBarVisible = useUIStore((state) => state.isTabBarVisible);
  const hideProgress = useSharedValue(isTabBarVisible ? 0 : 1);

  const bottomPadding = Math.max(insets.bottom, 10);
  const barHeight = 52 + bottomPadding;
  const barHideDistance = barHeight + 12;

  useEffect(() => {
    hideProgress.value = withTiming(isTabBarVisible ? 0 : 1, {
      duration: isTabBarVisible ? 260 : 280,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [isTabBarVisible, hideProgress]);

  const animatedBarStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          hideProgress.value,
          [0, 1],
          [0, barHideDistance],
        ),
      },
    ],
    opacity: interpolate(hideProgress.value, [0, 0.75, 1], [1, 0.25, 0]),
  }));

  const animatedFabStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          hideProgress.value,
          [0, 1],
          [0, barHideDistance],
        ),
      },
      {
        scale: interpolate(hideProgress.value, [0, 1], [1, 0.85]),
      },
    ],
    opacity: interpolate(hideProgress.value, [0, 0.65, 1], [1, 0.2, 0]),
  }));

  const handleNavigate = useCallback(
    (route: string) => {
      router.push(route as Href);
    },
    [router],
  );

  const renderRouteTab = (
    route: (typeof state.routes)[number],
    index: number,
  ) => {
    const focused = state.index === index;
    const options = descriptors[route.key]?.options;
    const onPress = () => {
      const event = navigation.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
      });
      if (!focused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
      }
    };

    const label = options?.title ?? route.name;
    const lottieSource = LOTTIE_TAB_ICONS[route.name];

    if (lottieSource) {
      return (
        <TabButton
          key={route.key}
          onPress={onPress}
          focused={focused}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <LottieView
            source={lottieSource}
            autoPlay={false}
            loop={false}
            progress={0}
            renderMode="SOFTWARE"
            style={{
              width: LOTTIE_ICON_SIZE,
              height: LOTTIE_ICON_SIZE,
            }}
            colorFilters={[
              {
                keypath: "**",
                color: ACTIVE_TAB_COLOR,
              },
            ]}
          />
        </TabButton>
      );
    }

    if (route.name === "style-chat") {
      return (
        <TabButton
          key={route.key}
          onPress={onPress}
          focused={focused}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <Image
            source={require("@/assets/images/wing-logo.png")}
            style={styles.appIcon}
            resizeMode="contain"
          />
        </TabButton>
      );
    }

    if (route.name === "profile") {
      return (
        <TabButton
          key={route.key}
          onPress={onPress}
          focused={focused}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <View
            style={[
              styles.avatarRing,
              {
                borderColor: ACTIVE_TAB_COLOR,
                borderWidth: 2,
              },
            ]}
          >
            <ExpoImage
              source={
                user?.imageUrl
                  ? { uri: user.imageUrl }
                  : require("@/assets/images/kribb.png")
              }
              style={styles.avatarImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          </View>
        </TabButton>
      );
    }

    const TabIcon = TAB_ICON_COMPONENTS[route.name];

    if (TabIcon) {
      return (
        <TabButton
          key={route.key}
          onPress={onPress}
          focused={focused}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <TabIcon
            size={TAB_ICON_SIZE}
            color={ACTIVE_TAB_COLOR}
            strokeWidth={2.15}
          />
        </TabButton>
      );
    }

    return null;
  };

  const activeRouteName = state.routes[state.index]?.name;
  const showAddFab = activeRouteName === "index";

  return (
    <View
      pointerEvents={isTabBarVisible ? "box-none" : "none"}
      style={styles.wrapper}
    >
      {/* Floating Twitter-style Blue (+) FAB — hidden on wardrobe, explore, and profile */}
      {showAddFab && (
        <Animated.View
          style={[
            styles.fabButtonWrapper,
            { bottom: barHeight + 16 },
            animatedFabStyle,
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setMenuVisible(true);
            }}
            style={styles.fabButton}
          >
            <IconPlus size={26} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Twitter / X Full-Width Frosted Glass Bottom Bar */}
      <Animated.View
        style={[
          styles.barContainer,
          { paddingBottom: bottomPadding },
          animatedBarStyle,
        ]}
      >
        <BlurView
          intensity={Platform.OS === "ios" ? 80 : 20}
          tint={Platform.OS === "ios" ? "systemUltraThinMaterialDark" : "dark"}
          blurReductionFactor={Platform.OS === "android" ? 2 : 1}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0, 0, 0, 0.42)" },
          ]}
        />

        <View style={styles.tabRow}>
          {state.routes.map((route, i) => renderRouteTab(route, i))}
        </View>
      </Animated.View>

      <AddActionMenu
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        onNavigate={handleNavigate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "transparent",
  },
  fabButtonWrapper: {
    position: "absolute",
    right: 16,
    zIndex: 10,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#1D9BF0",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  barContainer: {
    width: "100%",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.14)",
    paddingTop: 6,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
    height: 36,
    borderRadius: 999,
    overflow: "hidden",
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  avatarRing: {
    height: 27,
    width: 27,
    borderRadius: 16.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0.2,
  },
  avatarImage: {
    height: 24,
    width: 24,
    borderRadius: 12,
  },
  appIcon: {
    height: 24,
    width: 24,
  },
});
