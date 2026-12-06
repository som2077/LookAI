import { COLORS, GLASS_PRESETS, type GlassVariant } from "@/shared/theme/tokens";
import { BlurView } from "expo-blur";
import React, { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export interface GlassSurfaceProps {
  children?: ReactNode;
  variant?: GlassVariant;
  intensity?: number;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  overlayColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  className?: string;
}

/**
 * Reusable X-Dark Frosted Glass surface built on expo-blur (`tint="dark"`).
 * Pairs Android `dimezisBlurView` with a subtle luminous hairline border and dark
 * translucent overlay so content pops cleanly over OLED #000000 backgrounds.
 */
export const GlassSurface = React.memo(function GlassSurface({
  children,
  variant = "card",
  intensity,
  borderRadius = 24,
  borderWidth = 1,
  borderColor,
  overlayColor,
  style,
  contentStyle,
  className,
}: GlassSurfaceProps) {
  const preset = GLASS_PRESETS[variant];

  return (
    <View
      className={className}
      style={[
        {
          borderRadius,
          overflow: "hidden",
          borderWidth,
          borderColor: borderColor ?? preset.borderColor,
          backgroundColor: overlayColor ?? preset.overlay,
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity ?? preset.intensity}
        tint="dark"
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFillObject}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: overlayColor ?? preset.overlay },
        ]}
      />
      {contentStyle ? <View style={contentStyle}>{children}</View> : children}
    </View>
  );
});

export { COLORS };
