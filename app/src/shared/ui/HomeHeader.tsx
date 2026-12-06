import { useStreakStore } from "@/features/streaks/model/useStreakStore";
import {
  LOTTIE_CALENDAR_URL,
  LOTTIE_FLAME_URL,
} from "@/shared/constants/assets";
import { COLORS, DARK_SHADOW } from "@/shared/theme/tokens";
import { BrandLogo } from "@/shared/ui/BrandLogo";
import { BlurView } from "expo-blur";
import { Image as ExpoImage } from "expo-image";
import { useRouter } from "expo-router";
import LottieView from "lottie-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export const HomeHeader = React.memo(function HomeHeader() {
  const router = useRouter();
  const currentStreak = useStreakStore((state) => state.currentStreak);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 8,
      }}
    >
      <BrandLogo size="md" />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {/* Streak pill */}
        <TouchableOpacity
          onPress={() => router.push("/(root)/streak" as never)}
          activeOpacity={0.7}
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              height: 40,
              borderRadius: 100,
              borderWidth: 1,
              borderColor: COLORS.borderGlass,
              backgroundColor: COLORS.glassCard,
              paddingHorizontal: 12,
              gap: 5,
              overflow: "hidden",
            },
            DARK_SHADOW,
          ]}
        >
          <BlurView
            intensity={35}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFillObject}
          />
          <LottieView
            source={{
              uri: LOTTIE_FLAME_URL,
            }}
            autoPlay
            loop
            style={{ width: 20, height: 20 }}
          />
          <Text
            style={{
              color: COLORS.textPure,
              fontWeight: "700",
              fontSize: 14,
              letterSpacing: -0.2,
            }}
          >
            {currentStreak}
          </Text>
        </TouchableOpacity>

        {/* Calendar icon */}
        <TouchableOpacity
          onPress={() => router.push("/(root)/calendar" as never)}
          activeOpacity={0.7}
          style={[
            {
              width: 40,
              height: 40,
              borderRadius: 100,
              borderWidth: 1,
              borderColor: COLORS.borderGlass,
              backgroundColor: COLORS.glassCard,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            },
            DARK_SHADOW,
          ]}
        >
          <BlurView
            intensity={35}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFillObject}
          />
          <ExpoImage
            source={{
              uri: LOTTIE_CALENDAR_URL,
            }}
            style={{ width: 19, height: 19 }}
            contentFit="contain"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
});
