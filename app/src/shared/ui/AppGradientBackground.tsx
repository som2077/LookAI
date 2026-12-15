import { COLORS } from "@/shared/theme/tokens";
import { LinearGradient } from "expo-linear-gradient";
import React, { ReactNode } from "react";
import { View } from "react-native";

const GRADIENT_COLORS = [
  "rgba(124, 106, 255, 0.14)",
  "rgba(29, 155, 240, 0.06)",
  COLORS.bgCanvas,
] as const;
const GRADIENT_LOCATIONS = [0, 0.22, 0.55] as const;
const GRADIENT_START = { x: 0.85, y: 0 };
const GRADIENT_END = { x: 0.2, y: 0.75 };

export const AppGradientBackground = React.memo(function AppGradientBackground({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.bgCanvas }}>
      <LinearGradient
        colors={GRADIENT_COLORS}
        locations={GRADIENT_LOCATIONS}
        start={GRADIENT_START}
        end={GRADIENT_END}
        className="absolute inset-0"
      />
      {children}
    </View>
  );
});
