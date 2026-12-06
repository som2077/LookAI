import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import { ContinueButton } from "@/features/onboarding/ui/onboarding/ContinueButton";
import { OnboardingHeader } from "@/features/onboarding/ui/onboarding/OnboardingHeader";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { useUser } from "@/shared/auth";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { IconActivity, IconBook, IconBriefcase, IconCamera, IconCloud, IconCoffee, IconCpu, IconDisc, IconFeather, IconFlame, IconDiamond, IconEyeglass, IconGlass, IconMaximize, IconMinus, IconMoon, IconScissors, IconSearch, IconShirt, IconSnowflake, IconSparkles, IconSun, IconTent, IconUmbrella } from "@tabler/icons-react-native";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import React, { useCallback } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

const styleIcons: Record<string, any> = {
  Casual: IconCoffee,
  Streetwear: IconFlame,
  Y2k: IconDisc,
  Preppy: IconBook,
  Scandinavian: IconSnowflake,
  Oversized: IconMaximize,
  Glam: IconSparkles,
  Minimal: IconMinus,
  "Smart casual": IconEyeglass,
  "Business Casual": IconBriefcase,
  "Quiet Luxury": IconDiamond,
  "Old Money": IconDiamond,
  Luxury: IconDiamond,
  Vintage: IconCamera,
  Bohemian: IconFeather,
  Soft: IconCloud,
  Athleisure: IconActivity,
  Formal: IconShirt,
  Edgy: IconScissors,
  Dark: IconMoon,
  Party: IconGlass,
  Light: IconSun,
  Techwear: IconCpu,
  Sporty: IconActivity,
  Grunge: IconTent,
  Vacation: IconUmbrella,
  "Not sure": IconSearch,
};

interface StyleChipProps {
  label: string;
  selected: boolean;
  onToggle: (style: string) => void;
  Icon: any;
}

const StyleChip = React.memo(function StyleChip({
  label,
  selected,
  onToggle,
  Icon,
}: StyleChipProps) {
  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(label);
  }, [onToggle, label]);
  return (
    <Pressable
      onPress={handlePress}
      className={`rounded-full border px-5 py-3 flex-row items-center gap-2 ${
        selected ? "border-[#EFF3F4] bg-[#EFF3F4]" : "border-[#2F3336] bg-[#16181C]"
      }`}
    >
      {Icon && (
        <Icon
          size={16}
          color={selected ? "#0F1419" : "#E7E9EA"}
          strokeWidth={2.5}
        />
      )}
      <Text
        className={`text-base font-sans ${selected ? "font-semibold text-[#0F1419]" : "font-medium text-[#E7E9EA]"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
});

const styles = [
  "Casual",
  "Streetwear",
  "Y2k",
  "Preppy",
  "Scandinavian",
  "Oversized",
  "Glam",
  "Minimal",
  "Smart casual",
  "Business Casual",
  "Quiet Luxury",
  "Old Money",
  "Luxury",
  "Vintage",
  "Bohemian",
  "Soft",
  "Athleisure",
  "Formal",
  "Edgy",
  "Dark",
  "Party",
  "Light",
  "Techwear",
  "Sporty",
  "Grunge",
  "Vacation",
  "Not sure",
];

export default function StylePreferenceScreen() {

  const router = useRouter();
  const { fromProfile } = useLocalSearchParams<{ fromProfile?: string }>();
  const { user } = useUser();
  const { supabase } = useSupabase();
  const { stylePreferences, toggleStyle, completeOnboarding } =
    useOnboardingState();

  const handleContinue = useCallback(async () => {
    mixpanelAnalytics.captureEvent("onboarding_step_completed", { step: "style-preference" });
    if (stylePreferences.length !== 5) return;

    if (fromProfile === "true") {
      if (user) await completeOnboarding(user.id, supabase);
      router.back();
    } else {
      router.push("/(root)/onboarding/full-length-pics");
    }
  }, [
    router,
    stylePreferences,
    fromProfile,
    user,
    supabase,
    completeOnboarding,
  ]);

  return (
    <View className="flex-1 px-6 pb-8">
      <OnboardingHeader step={5} />

      <View className="mt-4">
        <Text className="text-4xl font-sans font-semibold tracking-tight text-white">
          Style preferences
        </Text>
        <Text className="mt-3 text-[15px] font-sans leading-relaxed text-[#8B98A5]">
          Select up to 5 fashion styles that feel most like you.
        </Text>
      </View>

      <ScrollView
        className="mt-8 flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View className="flex-row flex-wrap gap-3 items-center justify-center">
          {styles.map((style) => (
            <StyleChip
              key={style}
              label={style}
              Icon={styleIcons[style] || IconSparkles}
              selected={stylePreferences.includes(style)}
              onToggle={toggleStyle}
            />
          ))}
        </View>
      </ScrollView>

      <View className="absolute inset-x-6 bottom-8">
        <ContinueButton
          onPress={handleContinue}
          disabled={stylePreferences.length !== 5}
        />
      </View>
    </View>
  );
}
