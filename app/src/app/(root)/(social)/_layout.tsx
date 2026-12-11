import { Stack } from "expo-router";

export default function SocialLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#030305" },
      }}
    >
      <Stack.Screen name="trend-feed" />
    </Stack>
  );
}
