import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { Text, View } from "react-native";

// ─── LoadingScreen — full-screen loading placeholder ──────────────────────────
// Standardizes full-screen loaders across the app using the morphing shapes
// loading indicator.

interface LoadingScreenProps {
  label?: string;
  color?: string;
  backgroundColor?: string;
}

export function LoadingScreen({
  label,
  color,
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
      <InstagramLoader size={42} color={color} />
      {label ? (
        <Text
          style={{
            marginTop: 18,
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
