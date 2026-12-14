import * as Haptics from "expo-haptics";
import { IconArrowLeft } from "@tabler/icons-react-native";
import { Pressable } from "react-native";

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      className="h-11 w-11 items-center justify-center rounded-full bg-[#16181C] border border-[#2F3336]"
    >
      <IconArrowLeft size={20} color="#E7E9EA" strokeWidth={2} />
    </Pressable>
  );
}
