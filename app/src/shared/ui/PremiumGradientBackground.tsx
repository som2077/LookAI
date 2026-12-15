import { COLORS } from "@/shared/theme/tokens";
import { LinearGradient } from "expo-linear-gradient";
import React, { ReactNode } from "react";
import { View } from "react-native";

const GRADIENT_COLORS = [
  "rgba(124, 106, 255, 0.16)",
  "rgba(29, 155, 240, 0.07)",
  COLORS.bgCanvas,
] as const;
const GRADIENT_LOCATIONS = [0, 0.24, 0.58] as const;
const GRADIENT_START = { x: 0.7, y: 0 };
const GRADIENT_END = { x: 0.1, y: 0.85 };

export const PremiumGradientBackground = React.memo(
  function PremiumGradientBackground({ children }: { children: ReactNode }) {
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
  },
);
