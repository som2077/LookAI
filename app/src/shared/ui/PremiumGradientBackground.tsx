import { APP_BG_GRADIENT, COLORS } from "@/shared/theme/tokens";
import { LinearGradient } from "expo-linear-gradient";
import React, { ReactNode } from "react";
import { View } from "react-native";

export const PremiumGradientBackground = React.memo(
  function PremiumGradientBackground({ children }: { children: ReactNode }) {
    return (
      <View className="flex-1" style={{ backgroundColor: COLORS.bgCanvas }}>
        <LinearGradient
          colors={APP_BG_GRADIENT.colors}
          locations={APP_BG_GRADIENT.locations}
          start={APP_BG_GRADIENT.start}
          end={APP_BG_GRADIENT.end}
          className="absolute inset-0"
        />
        {children}
      </View>
    );
  },
);
