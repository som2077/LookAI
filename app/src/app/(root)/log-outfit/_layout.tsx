import { Stack } from "expo-router";
import { View } from "react-native";
import { AppErrorBoundary } from "@/shared/ui/ErrorStateView";

export default function LogOutfitLayout() {
  return (
    <AppErrorBoundary screen="log-outfit">
      <View className="flex-1 bg-[#030305]">
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#030305" },
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="camera" />
          <Stack.Screen
            name="info"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
          <Stack.Screen name="analyzing" options={{ gestureEnabled: false }} />
          <Stack.Screen name="confirm" />
          <Stack.Screen name="details" />
          <Stack.Screen
            name="success"
            options={{
              gestureEnabled: false,
              animation: "fade",
            }}
          />
        </Stack>
      </View>
    </AppErrorBoundary>
  );
}
