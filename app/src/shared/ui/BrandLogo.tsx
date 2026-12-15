import React from "react";
import {
  Image,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface BrandLogoProps {
  /** Scale preset: "sm" (banners), "md" (header), "lg" (auth/onboarding) */
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZE_MAP = {
  sm: { icon: 22, fontSize: 15, gap: 7 },
  md: { icon: 32, fontSize: 25, gap: 9 },
  lg: { icon: 38, fontSize: 28, gap: 11 },
} as const;

const WING_LOGO = require("@/assets/images/wing-logo.png");

/**
 * Brand lockup pairing the glossy white abstract wing emblem directly with
 * the bold Look AI wordmark on dark surfaces.
 */
export const BrandLogo = React.memo(function BrandLogo({
  size = "sm",
  showText = true,
  style,
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: dims.gap,
        },
        style,
      ]}
    >
      <Image
        source={WING_LOGO}
        style={{ width: dims.icon, height: dims.icon }}
        resizeMode="contain"
      />
      {showText ? (
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: dims.fontSize,
            fontFamily: "BrandBricolage_800ExtraBold",
            letterSpacing: -0.6,
          }}
        >
          Look AI
        </Text>
      ) : null}
    </View>
  );
});
