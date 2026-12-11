import React from "react";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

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
 * Dark-mode vector lockup with glowing blue orb mascot + bold wordmark.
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
      <Svg width={dims.icon} height={dims.icon} viewBox="0 0 48 48" fill="none">
        <Defs>
          <LinearGradient
            id="orb_p3"
            x1="5.30713"
            y1="46.6947"
            x2="42.923"
            y2="1.97473"
            gradientUnits="userSpaceOnUse"
          >
            <Stop stopColor="#2389FF" />
            <Stop offset="0.511533" stopColor="#2389FF" />
            <Stop offset="1" stopColor="#2389FF" />
          </LinearGradient>
          <ClipPath id="orb_clip">
            <Rect width="48" height="48" fill="white" />
          </ClipPath>
        </Defs>
        <G clipPath="url(#orb_clip)">
          <Path
            d="M24.5471 5.09473C35.1731 5.09473 43.7871 13.7088 43.7871 24.3347C43.7871 34.9607 35.1731 43.5747 24.5471 43.5747C13.9212 43.5747 5.30713 34.9607 5.30713 24.3347C5.30713 13.7088 13.9212 5.09473 24.5471 5.09473Z"
            fill="url(#orb_p3)"
          />
          <Path
            d="M24.5471 5.09473C35.1731 5.09473 43.7871 13.7088 43.7871 24.3347C43.7871 34.9607 35.1731 43.5747 24.5471 43.5747C13.9212 43.5747 5.30713 34.9607 5.30713 24.3347C5.30713 13.7088 13.9212 5.09473 24.5471 5.09473Z"
            fill="#3794FF"
          />
          <Path
            d="M22.203 16.7944C22.0186 15.4517 22.9489 14.215 24.2809 14.032C25.6129 13.8491 26.8422 14.7892 27.0266 16.1319L27.5882 20.2206C27.7726 21.5633 26.8423 22.8001 25.5103 22.983C24.1783 23.166 22.949 22.2258 22.7646 20.8831L22.203 16.7944Z"
            fill="white"
          />
          <Path
            d="M32.3245 15.5088C32.1493 14.2333 32.9791 13.0657 34.1779 12.9011C35.3768 12.7364 36.4906 13.637 36.6658 14.9126L37.1993 18.7969C37.3745 20.0724 36.5447 21.2399 35.3458 21.4046C34.147 21.5692 33.0332 20.6686 32.858 19.3931L32.3245 15.5088Z"
            fill="white"
          />
        </G>
      </Svg>
      {showText ? (
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: dims.fontSize,
            fontFamily: "Inter_800ExtraBold",
            letterSpacing: -0.5,
          }}
        >
          Look AI
        </Text>
      ) : null}
    </View>
  );
});
