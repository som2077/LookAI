import { LOTTIE_CALENDAR_URL } from "@/shared/constants/assets";
import { COLORS, DARK_SHADOW } from "@/shared/theme/tokens";
import { AppleButton } from "@/shared/ui/AppleButton";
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
        <AppleButton
          variant="circle"
          size={40}
          onPress={() => router.push("/(root)/calendar" as never)}
          accessibilityLabel="Open Calendar"
          icon={
            <ExpoImage
              source={{
                uri: LOTTIE_CALENDAR_URL,
              }}
              style={{ width: 19, height: 19 }}
              contentFit="contain"
            />
          }
        />
      </View>
    </View>
  );
});
