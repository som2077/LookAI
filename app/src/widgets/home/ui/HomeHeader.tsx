import { AppleButton } from "@/shared/ui/AppleButton";
import { BrandLogo } from "@/shared/ui/BrandLogo";
import { IconCalendar } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

export const HomeHeader = React.memo(function HomeHeader() {
  const router = useRouter();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 8,
      }}
    >
      <BrandLogo size="md" />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <AppleButton
          variant="circle"
          size={40}
          onPress={() => router.push("/(root)/calendar" as never)}
          accessibilityLabel="Open Calendar"
          icon={<IconCalendar size={20} color="#E7E9EA" strokeWidth={1.9} />}
        />
      </View>
    </View>
  );
});
