import { ActivityIndicator, Text, View } from "react-native";

// ─── LoadingScreen — full-screen loading placeholder ──────────────────────────
// Standardizes the handful of bare <ActivityIndicator> full-screen loaders
// (notifications, outfit.tsx, onboarding setup-account) into one primitive.

interface LoadingScreenProps {
  label?: string;
  color?: string;
  backgroundColor?: string;
}

export function LoadingScreen({
  label,
  color = "#7C6AFF",
  backgroundColor = "#000000",
}: LoadingScreenProps) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor,
        paddingHorizontal: 24,
      }}
    >
      <ActivityIndicator size="large" color={color} />
      {label ? (
        <Text
          style={{
            marginTop: 14,
            fontSize: 14,
            fontWeight: "600",
            color: "#71767B",
            textAlign: "center",
          }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}
