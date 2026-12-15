import { useSupabase } from "@/shared/supabase/use-supabase";
import { useUser } from "@/shared/auth";
import { router, useLocalSearchParams } from "expo-router";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { Text, View } from "react-native";

import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import { AgePicker } from "@/features/onboarding/ui/AgePicker";
import { ContinueButton } from "@/features/onboarding/ui/ContinueButton";
import { OnboardingHeader } from "@/features/onboarding/ui/OnboardingHeader";

export default function AgeScreen() {

  const { fromProfile } = useLocalSearchParams<{ fromProfile?: string }>();
  const { user } = useUser();
  const { supabase } = useSupabase();
  const { age, setAge, completeOnboarding } = useOnboardingState();

  return (
    <View className="flex-1 mx-auto pb-8 ">
      {/* Header */}
      <View className="px-6">
        <OnboardingHeader step={2} showProgress={fromProfile !== "true"} />
      </View>

      {/* Title */}
      <Text className="px-6 mt-4 text-4xl font-sans font-semibold tracking-tight text-white">
        How old are you?
      </Text>
      <Text className="px-6 mt-2  text-[15px] font-sans leading-relaxed text-[#8B98A5]">
        This will be used to calibrate your custom plan
      </Text>

      {/* AgePicker vertically centered in remaining space */}
      <View className="flex-1 justify-center mb-12">
        <AgePicker age={age} onChange={setAge} />
      </View>

      {/* Continue button pinned to bottom */}
      <View className="px-5">
        <ContinueButton
          onPress={async () => {
            mixpanelAnalytics.captureEvent("onboarding_step_completed", { step: "age" });
            if (fromProfile === "true") {
              if (user) await completeOnboarding(user.id, supabase);
              router.back();
            } else {
              router.push("/(root)/onboarding/height");
            }
          }}
        />
      </View>
    </View>
  );
}
