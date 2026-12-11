import React from "react";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

interface BrandLogoProps {
  /** Scale preset: "sm" (banners), "md" (header), "lg" (auth/onboarding) */
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZE_MAP = {
  sm: { icon: 20, fontSize: 15, gap: 6 },
  md: { icon: 28, fontSize: 21, gap: 9 },
  lg: { icon: 36, fontSize: 28, gap: 11 },
} as const;

/**
 * Dark-mode vector lockup matching the Look AI eye emblem + bold wordmark
 * with crisp #EFF3F4 contrast on OLED #000000 backgrounds.
 */
export const BrandLogo = React.memo(function BrandLogo({
  size = "md",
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
      <Svg width={dims.icon} height={dims.icon} viewBox="0 0 40 40" fill="none">
        <Path
          d="M8.5 14.2C4.2 17.1 4.2 22.9 8.5 25.8L23.5 35.8C29.4 39.7 37 35.4 37 28.4V11.6C37 4.6 29.4 0.3 23.5 4.2L8.5 14.2Z"
          fill="#EFF3F4"
        />
        <Circle cx="26.5" cy="14" r="6.8" fill="#030305" />
        <Circle cx="28.3" cy="12.6" r="2.1" fill="#EFF3F4" />
      </Svg>
      {showText ? (
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: dims.fontSize,
            fontFamily: "BricolageGrotesque_800ExtraBold",
            letterSpacing: -0.5,
          }}
        >
          Look AI
        </Text>
      ) : null}
    </View>
  );
});
