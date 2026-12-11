import { useUser } from "@/shared/auth";
import type { MaterialTopTabBarProps } from "@react-navigation/material-top-tabs";
import { IconBuildingStore, IconPlus } from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import { useRouter, type Href } from "expo-router";
import LottieView from "lottie-react-native";
import React, { ReactNode, useCallback, useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUIStore } from "../ui-store";
import { AddActionMenu } from "./AddActionMenu";

const AnimatedTabButton = React.memo(function AnimatedTabButton({
  onPress,
  children,
  testID,
  accessibilityLabel,
}: {
  onPress: () => void;
  children: ReactNode;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const scale = useSharedValue(1);

  const animateIn = useCallback(() => {
    Haptics.selectionAsync();
    scale.value = withSpring(0.9, { damping: 16, stiffness: 300 });
  }, [scale]);

  const animateOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 16, stiffness: 300 });
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={animateIn}
      onPressOut={animateOut}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.iconWrapper, animatedStyle]}>
        {children}
      </Animated.View>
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
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    translateY.value = withTiming(isTabBarVisible ? 0 : 140, { duration: 220 });
    opacity.value = withTiming(isTabBarVisible ? 1 : 0, { duration: 200 });
  }, [isTabBarVisible, opacity, translateY]);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const handleNavigate = useCallback(
    (route: string) => {
      router.push(route as Href);
    },
    [router],
  );

  const bottomPadding = Math.max(insets.bottom, 10);
  const barHeight = 52 + bottomPadding;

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

    if (route.name === "index") {
      return (
        <AnimatedTabButton
          key={route.key}
          onPress={onPress}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <LottieView
            source={require("@/assets/icons/home.json")}
            autoPlay={focused}
            loop={false}
            renderMode="SOFTWARE"
            style={{
              width: 28,
              height: 28,
              opacity: focused ? 1 : 0.45,
            }}
            colorFilters={[
              {
                keypath: "**",
                color: focused ? "#FFFFFF" : "#71767B",
              },
            ]}
          />
        </AnimatedTabButton>
      );
    }

    if (route.name === "wardrobe") {
      return (
        <AnimatedTabButton
          key={route.key}
          onPress={onPress}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <LottieView
            source={require("@/assets/icons/wardrobe.json")}
            autoPlay={true}
            loop={false}
            renderMode="SOFTWARE"
            style={{
              width: 28,
              height: 28,
              opacity: focused ? 1 : 0.45,
            }}
            colorFilters={[
              {
                keypath: "**",
                color: focused ? "#FFFFFF" : "#71767B",
              },
            ]}
          />
        </AnimatedTabButton>
      );
    }

    if (route.name === "explore") {
      return (
        <AnimatedTabButton
          key={route.key}
          onPress={onPress}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <LottieView
            source={require("@/assets/icons/explore.json")}
            autoPlay={focused}
            loop={false}
            renderMode="SOFTWARE"
            style={{
              width: 28,
              height: 28,
              opacity: focused ? 1 : 0.45,
            }}
            colorFilters={[
              {
                keypath: "**",
                color: focused ? "#FFFFFF" : "#71767B",
              },
            ]}
          />
        </AnimatedTabButton>
      );
    }

    if (route.name === "shop") {
      return (
        <AnimatedTabButton
          key={route.key}
          onPress={onPress}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <IconBuildingStore
            size={26}
            color={focused ? "#FFFFFF" : "#71767B"}
            strokeWidth={focused ? 2.1 : 1.7}
            style={{ opacity: focused ? 1 : 0.65 }}
          />
        </AnimatedTabButton>
      );
    }

    if (route.name === "profile") {
      return (
        <AnimatedTabButton
          key={route.key}
          onPress={onPress}
          testID={options?.tabBarButtonTestID}
          accessibilityLabel={label}
        >
          <View
            style={[
              styles.avatarRing,
              {
                borderColor: focused ? "#FFFFFF" : "rgba(113, 118, 123, 0.55)",
                opacity: focused ? 1 : 0.78,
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
        </AnimatedTabButton>
      );
    }

    return null;
  };

  const activeRouteName = state.routes[state.index]?.name;
  const showAddFab = activeRouteName === "index";

  return (
    <Animated.View
      pointerEvents={isTabBarVisible ? "box-none" : "none"}
      style={[styles.wrapper, animatedContainerStyle]}
    >
      {/* Floating Twitter-style Blue (+) FAB — hidden on wardrobe, explore, and profile */}
      {showAddFab && (
        <TouchableOpacity
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Add"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setMenuVisible(true);
          }}
          style={[styles.fabButton, { bottom: barHeight + 16 }]}
        >
          <IconPlus size={26} color="#FFFFFF" strokeWidth={2.2} />
        </TouchableOpacity>
      )}

      {/* Twitter / X Full-Width Frosted Glass Bottom Bar */}
      <View style={[styles.barContainer, { paddingBottom: bottomPadding }]}>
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
      </View>

      <AddActionMenu
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        onNavigate={handleNavigate}
      />
    </Animated.View>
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
  fabButton: {
    position: "absolute",
    right: 16,
    zIndex: 10,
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
    justifyContent: "space-around",
    height: 46,
    paddingHorizontal: 8,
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
    width: 34,
    height: 34,
  },
  avatarRing: {
    height: 28,
    width: 28,
    borderRadius: 14,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  avatarImage: {
    height: 25,
    width: 25,
    borderRadius: 12.5,
  },
});
