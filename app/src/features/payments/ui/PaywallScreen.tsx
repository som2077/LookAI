import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import React from "react";
import { View, StyleSheet } from "react-native";
import RevenueCatUI from "react-native-purchases-ui";
import { useRouter } from "expo-router";
import { useRevenueCat } from "../model/useRevenueCat";

export default function PaywallScreen() {
  const router = useRouter();
  const { isReady } = useRevenueCat();

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <InstagramLoader size={42} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RevenueCatUI.Paywall
        onPurchaseCompleted={({ customerInfo }) => {
          if (customerInfo.entitlements.active.pro) {
            router.back();
          }
        }}
        onRestoreCompleted={({ customerInfo }) => {
          if (customerInfo.entitlements.active.pro) {
            router.back();
          }
        }}
        onDismiss={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
});
