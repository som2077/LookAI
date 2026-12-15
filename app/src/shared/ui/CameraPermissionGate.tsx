import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { IconCameraSpark } from "@tabler/icons-react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export interface CameraPermissionGateProps {
  title?: string;
  description?: string;
  grantLabel?: string;
  cancelLabel?: string;
  onGrant: () => void;
  onCancel: () => void;
}

/**
 * Shared frosted blur-glass camera permission prompt for OLED dark screens.
 */
export function CameraPermissionGate({
  title = "Camera access needed",
  description = "We need camera access so AI can scan your clothes and give you instant styling feedback.",
  grantLabel = "Grant permission",
  cancelLabel = "Cancel",
  onGrant,
  onCancel,
}: CameraPermissionGateProps) {
  return (
    <AppGradientBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe}>
        {/* Ambient soft light pools behind the glass so BlurView visibly refracts depth */}
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(255, 255, 255, 0.14)", "rgba(255, 255, 255, 0)"]}
          style={styles.orbTopLeft}
        />
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(139, 152, 165, 0.16)", "rgba(0, 0, 0, 0)"]}
          style={styles.orbBottomRight}
        />

        {/* Frosted Blur Glass Card */}
        <View style={styles.glassCard}>
          <BlurView
            intensity={Platform.OS === "ios" ? 75 : 32}
            tint="dark"
            blurReductionFactor={Platform.OS === "android" ? 2 : 1}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFillObject}
          />
          <View pointerEvents="none" style={styles.glassTint} />

          {/* Top Specular Gloss Sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              "rgba(255, 255, 255, 0.16)",
              "rgba(255, 255, 255, 0.04)",
              "rgba(0, 0, 0, 0)",
            ]}
            locations={[0, 0.25, 0.65]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Frosted Icon Badge */}
          <View style={styles.iconGlass}>
            <IconCameraSpark size={32} color="#FFFFFF" strokeWidth={1.75} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onGrant}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={grantLabel}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{grantLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onCancel}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>{cancelLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </AppGradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  orbTopLeft: {
    position: "absolute",
    top: "22%",
    left: "8%",
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  orbBottomRight: {
    position: "absolute",
    bottom: "22%",
    right: "8%",
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  glassCard: {
    width: "100%",
    maxWidth: 344,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "rgba(18, 20, 26, 0.56)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.65,
    shadowRadius: 30,
    elevation: 18,
  },
  glassTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(12, 14, 19, 0.52)",
  },
  iconGlass: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  description: {
    fontSize: 13.5,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
    color: "#A1A7B3",
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 6,
  },
  actions: {
    width: "100%",
    gap: 10,
  },
  primaryBtn: {
    width: "100%",
    height: 48,
    borderRadius: 999,
    backgroundColor: "#EFF3F4",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
  secondaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#E7E9EA",
  },
});
