import { EmptyState } from "@/shared/ui/EmptyState";
import { ScreenHeader } from "@/shared/ui/ScreenHeader";
import { IconHistory } from "@tabler/icons-react-native";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HistoryScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <ScreenHeader title="History" />

        <View style={{ flex: 1, justifyContent: "center" }}>
          <EmptyState
            icon={IconHistory}
            title="No history yet"
            subtitle="Your recent AI styling history will appear here."
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
