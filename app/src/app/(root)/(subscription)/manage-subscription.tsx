import { useRevenueCat } from "@/features/payments/model/useRevenueCat";
import { ScreenHeader } from "@/shared/ui/ScreenHeader";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Linking, Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ManageSubscriptionScreen() {
  const { isPro } = useRevenueCat();

  const handleManage = () => {
    if (Platform.OS === "android") {
      Linking.openURL("https://play.google.com/store/account/subscriptions");
    } else {
      Linking.openURL("https://apps.apple.com/account/subscriptions");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      <ScreenHeader title="Manage subscription" />

      <View style={{ padding: 16, gap: 16 }}>
        <View
          style={{
            backgroundColor: "#16181C",
            borderWidth: 1,
            borderColor: "#2F3336",
            borderRadius: 16,
            padding: 16,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontFamily: "Inter_600SemiBold",
              color: "#FFFFFF",
              marginBottom: 6,
            }}
          >
            {isPro ? "Look AI Pro Active" : "Free Plan"}
          </Text>
          <Text
            style={{
              fontSize: 14,
              fontFamily: "Inter_400Regular",
              color: "#8B98A5",
              lineHeight: 20,
            }}
          >
            {isPro
              ? "You are currently on the Look AI Pro plan. You can manage your subscription directly in App Store or Play Store settings."
              : "You do not have an active subscription."}
          </Text>
        </View>

        <Pressable
          onPress={handleManage}
          style={{
            backgroundColor: "#EFF3F4",
            paddingVertical: 15,
            borderRadius: 9999,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              color: "#0F1419",
              fontFamily: "Inter_700Bold",
              fontSize: 15,
            }}
          >
            Open Store Settings
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
