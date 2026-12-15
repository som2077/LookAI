import { useRouter } from "expo-router";
import { IconMoodSmile } from "@tabler/icons-react-native";
import { View } from "react-native";
import { BackButton } from "./BackButton";
import { ProgressIndicator } from "./ProgressIndicator";

type Props = {
  step: number;
  showBack?: boolean;
  showProgress?: boolean;
};

export function OnboardingHeader({
  step,
  showBack = true,
  showProgress = true,
}: Props) {
  const router = useRouter();

  return (
    <View className="mb-4 flex-row items-center">
      {step === 1 && showProgress ? (
        <View className="h-11 w-11 items-center justify-center rounded-full bg-[#16181C] border border-[#2F3336]">
          <IconMoodSmile size={20} color="#E7E9EA" strokeWidth={2} />
        </View>
      ) : showBack ? (
        <BackButton onPress={() => router.back()} />
      ) : (
        <View className="h-11 w-11" />
      )}
      {showProgress ? (
        <View className="flex-1 ml-6">
          <ProgressIndicator step={step} />
        </View>
      ) : null}
    </View>
  );
}
