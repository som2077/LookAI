import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

export function ContinueButton({
  onPress,
  disabled,
  loading,
  label = "Continue",
}: {
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={isDisabled}
      className={`mt-auto w-full  ${isDisabled ? "opacity-70" : ""}`}
    >
      <View className="rounded-[32px] bg-[#000000]" style={{ paddingBottom: 4, marginBottom: -20 }}>
        <View className="items-center justify-center rounded-[32px] bg-[#000000] py-4">
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text className="text-[17px] font-sans font-bold text-white">
              {label}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}
