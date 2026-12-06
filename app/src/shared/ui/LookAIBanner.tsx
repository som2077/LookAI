import { COLORS, DARK_SHADOW } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

interface LookAIBannerProps {
  score?: number; // 0 to 10
}

export const LookAIBanner = React.memo(function LookAIBanner({
  score = 8,
}: LookAIBannerProps) {
  const clampedScore = Math.max(0, Math.min(10, score));
  const progressPercent = (clampedScore / 10) * 100;
  const router = useRouter();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push("/(root)/(ai-features)/style-chat")}
      style={[{ marginTop: 5 }, DARK_SHADOW]}
    >
      <GlassSurface
        variant="card"
        borderRadius={30}
        contentStyle={{ paddingHorizontal: 24, paddingVertical: 25 }}
      >
        {/* Row 1: Outfit Score */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              color: COLORS.textPure,
              fontFamily: "TikTokSans16pt-Bold",
            }}
          >
            Outfit Score
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: COLORS.textPure,
              fontFamily: "TikTokSans16pt-Bold",
            }}
          >
            {clampedScore}/10
          </Text>
        </View>

        {/* Row 2: Progress Bar */}
        <View
          style={{
            width: "100%",
            height: 10,
            backgroundColor: "rgba(255, 255, 255, 0.08)",
            borderRadius: 100,
            borderWidth: 1,
            borderColor: COLORS.borderHairline,
            marginBottom: 10,
            overflow: "hidden",
          }}
        >
          {/* Inner Fill */}
          <LinearGradient
            colors={[COLORS.accentViolet, COLORS.accentBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              width: `${progressPercent}%`,
              height: "100%",
              borderRadius: 100,
            }}
          />
        </View>

        {/* Row 3: Helper Text */}
        <Text
          style={{
            fontSize: 13,
            color: COLORS.textSecondary,
            fontFamily: "TikTokSans16pt-Regular",
          }}
        >
          Weather-friendly style starts here. Find outfits curated for
          today&apos;s forecast. Tap to see outfit suggestions.
        </Text>
      </GlassSurface>
    </TouchableOpacity>
  );
});
