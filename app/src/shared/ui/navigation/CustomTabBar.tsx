import { useUser } from "@/shared/auth";
import type { MaterialTopTabBarProps } from "@react-navigation/material-top-tabs";
import {
  IconCompass,
  IconHanger,
  IconPlus,
  IconSmartHome,
  type IconProps,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import { useRouter, type Href } from "expo-router";
import LottieView from "lottie-react-native";
import React, { ReactNode, useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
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

type TabIconComponent = React.ComponentType<IconProps>;
type TabConfig = Record<string, TabIconComponent>;

const TAB_CONFIG: TabConfig = {
  index: IconSmartHome,
  wardrobe: IconHanger,
  explore: IconCompass,
};

const AnimatedTabButton = React.memo(function AnimatedTabButton({
  focused,
  onPress,
  children,
  label,
  testID,
}: {
  focused: boolean;
  onPress: () => void;
  children: ReactNode;
  label?: string;
  testID?: string;
}) {
  const scale = useSharedValue(1);

  const animateIn = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSpring(0.93, { damping: 15, stiffness: 300 });
  }, []);

  const animateOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      flex: 1,
      alignItems: "center",
    };
  });

  return (
    <Animated.View style={animatedStyle}>
      <View style={{ borderRadius: 999, overflow: "hidden", width: "100%" }}>
        <Pressable
          testID={testID}
          onPress={onPress}
          onPressIn={animateIn}
          onPressOut={animateOut}
          android_ripple={{ color: "rgba(255,255,255,0.14)", borderless: false }}
          style={{ alignItems: "center", width: "100%" }}
        >
          <View
            style={[
              {
                width: "100%",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 999,
                paddingHorizontal: 8,
                paddingVertical: 6,
                backgroundColor: focused
                  ? "rgba(255, 255, 255, 0.14)"
                  : "transparent",
              },
            ]}
          >
            {children}
            {label ? (
              <Text
                style={{
                  marginTop: 2,
                  fontSize: 9,
                  fontWeight: focused ? "600" : "400",
                  color: focused ? "#FFFFFF" : "#71767B",
                }}
              >
                {label}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </View>
    </Animated.View>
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

  useEffect(() => {
    translateY.value = withTiming(isTabBarVisible ? 0 : 150, { duration: 250 });
  }, [isTabBarVisible]);

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: -50,
      backgroundColor: "transparent",
      paddingBottom: 40,
      transform: [{ translateY: translateY.value }],
    };
  });

  const handleNavigate = useCallback(
    (route: string) => {
      router.push(route as Href);
    },
    [router],
  );

  return (
    <Animated.View
      pointerEvents={isTabBarVisible ? "box-none" : "none"}
      style={animatedContainerStyle}
    >
      {/* Translucent X-style dark glass bottom dock */}
      <BlurView
        intensity={55}
        tint="dark"
        experimentalBlurMethod="dimezisBlurView"
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.72)",
          borderTopWidth: 0.5,
          borderTopColor: "rgba(255, 255, 255, 0.10)",
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {/* Main Tab Bar Frosted Glass Pill */}
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderRadius: 999,
              backgroundColor: "rgba(22, 24, 28, 0.82)",
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.14)",
              shadowColor: "#000000",
              shadowOpacity: 0.45,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 12 },
              elevation: 8,
              paddingHorizontal: 8,
              paddingVertical: 7,
              height: 65,
            }}
          >
            {state.routes.map((route, index) => {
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

              const label = options?.title ?? route.name; // Profile tab — avatar icon

              if (route.name === "index") {
                return (
                  <AnimatedTabButton
                    key={route.key}
                    focused={focused}
                    onPress={onPress}
                    label={label}
                    testID={options?.tabBarButtonTestID}
                  >
                    <LottieView
                      source={require("@/assets/icons/home.json")}
                      autoPlay={focused}
                      loop={false}
                      style={{
                        width: 28,
                        height: 28,
                        opacity: focused ? 1 : 0.4,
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
                    focused={focused}
                    onPress={onPress}
                    label={label}
                    testID={options?.tabBarButtonTestID}
                  >
                    <LottieView
                      source={require("@/assets/icons/wardrobe.json")}
                      autoPlay={true}
                      loop={false}
                      style={{
                        width: 28,
                        height: 28,
                        opacity: focused ? 1 : 0.4,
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
                    focused={focused}
                    onPress={onPress}
                    label={label}
                    testID={options?.tabBarButtonTestID}
                  >
                    <LottieView
                      source={require("@/assets/icons/explore.json")}
                      autoPlay={focused}
                      loop={false}
                      style={{
                        width: 28,
                        height: 28,
                        opacity: focused ? 1 : 0.4,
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

              if (route.name === "profile") {
                return (
                  <AnimatedTabButton
                    key={route.key}
                    focused={focused}
                    onPress={onPress}
                    label={label}
                    testID={options?.tabBarButtonTestID}
                  >
                    <View
                      style={[
                        {
                          height: 28,
                          width: 28,
                          borderRadius: 34,
                          overflow: "hidden",
                          alignItems: "center",
                          justifyContent: "center",
                        },
                        {
                          borderWidth: 1.5,
                          borderColor: focused ? "#5ECFC290" : "#5ECFC290",
                        },
                      ]}
                    >
                      <ExpoImage
                        source={
                          user?.imageUrl
                            ? { uri: user.imageUrl }
                            : require("@/assets/images/kribb.png")
                        }
                        style={{ height: 24, width: 24, borderRadius: 12 }}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    </View>
                  </AnimatedTabButton>
                );
              }
              const IconComponent = TAB_CONFIG[route.name];
              const iconColor = focused ? "#FFFFFF" : "#71767B";
              if (!IconComponent) return null;

              return (
                <AnimatedTabButton
                  key={route.key}
                  focused={focused}
                  onPress={onPress}
                  label={label}
                  testID={options?.tabBarButtonTestID}
                >
                  <IconComponent
                    size={25}
                    color={iconColor}
                    strokeWidth={1.5}
                  />
                </AnimatedTabButton>
              );
            })}
          </View>

          {/* Plus / Add Button (X High-Contrast Pill) */}
          <Pressable
            onPress={() => setMenuVisible(true)}
            style={{
              marginLeft: 12,
              height: 60,
              width: 60,
              borderRadius: 30,
              backgroundColor: "#EFF3F4",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.25)",
              shadowColor: "#000000",
              shadowOpacity: 0.45,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 10 },
              elevation: 8,
              paddingHorizontal: 8,
              paddingVertical: 7,
            }}
          >
            <IconPlus size={30} color="#0F1419" strokeWidth={2.5} />
          </Pressable>
        </View>
      </BlurView>

      <AddActionMenu
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        onNavigate={handleNavigate}
      />
    </Animated.View>
  );
}
