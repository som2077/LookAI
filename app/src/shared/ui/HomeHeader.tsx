import { LOTTIE_CALENDAR_URL } from "@/shared/constants/assets";
import { COLORS, DARK_SHADOW } from "@/shared/theme/tokens";
import { BrandLogo } from "@/shared/ui/BrandLogo";
import { BlurView } from "expo-blur";
import { Image as ExpoImage } from "expo-image";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export const HomeHeader = React.memo(function HomeHeader() {
  const router = useRouter();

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
