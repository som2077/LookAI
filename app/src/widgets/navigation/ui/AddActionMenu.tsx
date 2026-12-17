import { useRevenueCat } from "@/features/payments/model/useRevenueCat";
import {
  IconCamera,
  IconSparkles,
  IconX,
  type IconProps,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import React, { useCallback, useEffect, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ActionCard {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<IconProps>;
  route: string;
  color: string;
  chipText?: string;
}

const ACTION_CARDS: ActionCard[] = [
  {
    id: "log-outfit",
    title: "Scan & Add",
    subtitle: "Point, snap, and it's in your wardrobe",
    icon: IconCamera,
    route: "/(root)/log-outfit/camera",
    color: "#5ECFC2",
    chipText: "3 scans left",
  },
  {
    id: "ai-outfit",
    title: "Virtual Try-On",
    subtitle: "See it on you, before you wear it",
    icon: IconSparkles,
    route: "/(root)/outfit",
    color: "#A78BFA",
    chipText: "Unlimited",
  },
];

interface AddActionMenuProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

export function AddActionMenu({
  visible,
  onClose,
  onNavigate,
}: AddActionMenuProps) {
  const insets = useSafeAreaInsets();
  const { isPro } = useRevenueCat();
  const fadeAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(0.95);
  const translateY = useSharedValue(30);
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      const inConfig = { duration: 220, easing: Easing.out(Easing.quad) };
      fadeAnim.value = withTiming(1, inConfig);
      scaleAnim.value = withTiming(1, inConfig);
      translateY.value = withTiming(0, inConfig);
    } else if (rendered) {
      const outConfig = { duration: 200, easing: Easing.in(Easing.quad) };
      scaleAnim.value = withTiming(0.98, outConfig);
      translateY.value = withTiming(20, outConfig);
      fadeAnim.value = withTiming(0, outConfig, (finished) => {
        if (finished) runOnJS(setRendered)(false);
      });
    }
  }, [visible, rendered, fadeAnim, scaleAnim, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: fadeAnim.value }));
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }, { translateY: translateY.value }],
  }));

  const handleCardPress = useCallback(
    (route: string) => {
      onClose();
      setTimeout(() => onNavigate(route), 200);
    },
    [onClose, onNavigate],
  );

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View className="flex-1" style={backdropStyle}>
        {/* Full-screen frosted blur backdrop (Android dimezisBlurView + iOS native) */}
        <BlurView
          intensity={Platform.OS === "ios" ? 75 : 32}
          tint="dark"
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

        <Animated.View
          className="flex-1 px-[16px] justify-end"
          style={[
            contentStyle,
            { paddingBottom: Math.max(24, insets.bottom + 16) },
          ]}
        >
          <Text className="text-[#ffffff] text-3xl font-bold text-center mb-8">
            What would you like to do?
          </Text>

          <View className="flex-row flex-wrap justify-between mb-4">
            {ACTION_CARDS.map((card) => {
              const IconComponent = card.icon;

              let chipText = card.chipText;
              let chipBgColor = "rgba(109, 40, 217, 0.12)";
              let chipTextColor = "#6D28D9";
              let chipBorderColor = "rgba(109, 40, 217, 0.16)";

              if (card.id === "ai-outfit") {
                if (isPro) {
                  chipText = "Unlimited";
                } else {
                  chipText = "PRO";
                  chipBgColor = "rgba(217, 119, 6, 0.14)";
                  chipTextColor = "#B45309";
                  chipBorderColor = "rgba(180, 83, 9, 0.18)";
                }
              }

              return (
                <Pressable
                  key={card.id}
                  onPress={() => handleCardPress(card.route)}
                  style={({ pressed }) => ({
                    borderColor: "rgba(15, 20, 25, 0.08)",
                    borderWidth: 1,
                    backgroundColor: "#FFFFFF",
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: pressed ? 0.92 : 1,
                  })}
                  className="w-[48%] h-[240px] rounded-[34px] mb-4 overflow-hidden"
                >
                  <View className="flex-1 pt-3 pb-5 px-3 items-center">
                    {!!chipText && (
                      <View
                        className="px-3 py-[5px] rounded-full mb-2.5"
                        style={{
                          backgroundColor: chipBgColor,
                          borderWidth: 1,
                          borderColor: chipBorderColor,
                        }}
                      >
                        <Text
                          className="text-[11px] font-bold tracking-wide"
                          style={{ color: chipTextColor }}
                        >
                          {chipText}
                        </Text>
                      </View>
                    )}
                    <View
                      className="flex-1 w-full items-center justify-center"
                      style={{ borderRadius: 18, overflow: "hidden" }}
                    >
                      {card.id === "log-outfit" ? (
                        <Image
                          source={require("@/assets/action-menu/one.png")}
                          style={{ width: "100%", height: "100%" }}
                          contentFit="contain"
                        />
                      ) : card.id === "add-cloths" ? (
                        <Image
                          source={require("@/assets/action-menu/two.png")}
                          style={{ width: "100%", height: "100%" }}
                          contentFit="contain"
                        />
                      ) : card.id === "ai-outfit" ? (
                        <Image
                          source={require("@/assets/action-menu/three.png")}
                          style={{ width: "100%", height: "100%" }}
                          contentFit="contain"
                        />
                      ) : card.id === "style-score" ? (
                        <Image
                          source={require("@/assets/action-menu/four.png")}
                          style={{ width: "100%", height: "100%" }}
                          contentFit="contain"
                        />
                      ) : (
                        <IconComponent
                          size={24}
                          color={card.color}
                          strokeWidth={1.8}
                        />
                      )}
                    </View>

                    <View>
                      <Text className="text-[#0F1419] text-xl font-semibold text-center mb-1 mt-2">
                        {card.title}
                      </Text>
                      <Text className="text-[#536471] text-sm text-center">
                        {card.subtitle}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={onClose}
            className="self-end rounded-full bg-[#EFF3F4] items-center justify-center"
            style={{ marginLeft: 12, height: 60, width: 60 }}
          >
            <IconX size={24} color="#0F1419" strokeWidth={2} />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
