/**
 * Section primitives — shared visual tokens used by the Profile screen
 * and any sub-section (e.g. AI Usage). Extracted from profile.tsx so
 * they can be reused without duplication.
 *
 * Visual language:
 *   - White cards on the AppGradientBackground.
 *   - 20px border radius, faint border (#E5E7EB), soft shadow.
 *   - Icons in muted gray (#00000090).
 *   - Body text 14px, primary text near-black (#1D1D1D / #1D1A27).
 *   - Section titles 18px extra-bold, 24px top margin.
 */
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Platform,
  Pressable,
  Text as RNText,
  StyleSheet,
  TextProps,
  View,
} from "react-native";

// ─── Text wrapper that maps fontWeight to the Bricolage Grotesque family ────
// Mirrors the local wrapper at the top of profile.tsx so the font
// rendering stays consistent across the screen.

const FONT_MAP: Record<string, string> = {
  "400": "Inter_400Regular",
  "500": "Inter_500Medium",
  "600": "Inter_600SemiBold",
  "700": "Inter_700Bold",
  "800": "Inter_800ExtraBold",
  bold: "Inter_700Bold",
};

export const Text = (props: TextProps & { children?: React.ReactNode }) => {
  const { style, ...rest } = props;
  const flatStyle = StyleSheet.flatten(style ?? {});
  const weightKey = String(flatStyle.fontWeight ?? "400");
  const fontFamily = FONT_MAP[weightKey] ?? FONT_MAP["400"];
  const { fontWeight, ...cleanStyle } = flatStyle as Record<string, unknown>;
  return <RNText style={[cleanStyle, { fontFamily }]} {...rest} />;
};

// ─── SectionTitle ────────────────────────────────────────────────────────────

export const SectionTitle = ({ title }: { title: string }) => (
  <Text
    style={{
      fontSize: 15,
      fontFamily: "Inter_800ExtraBold",
      color: "#71767B",
      fontWeight: "600",
      marginBottom: 9,
      marginTop: 24,
      marginLeft: 10,
    }}
  >
    {title}
  </Text>
);

// ─── CardContainer ───────────────────────────────────────────────────────────

export const CardContainer = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) => (
  <View
    style={[
      {
        backgroundColor: "rgba(22, 24, 28, 0.56)",
        borderRadius: 22,
        overflow: "hidden",
        borderColor: "rgba(255, 255, 255, 0.14)",
        borderWidth: 1,
        shadowColor: "#000000",
        shadowOpacity: 0.45,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
      },
      style,
    ]}
  >
    <BlurView
      intensity={Platform.OS === "ios" ? 55 : 24}
      tint={Platform.OS === "ios" ? "systemThinMaterialDark" : "dark"}
      blurReductionFactor={Platform.OS === "android" ? 2 : 1}
      experimentalBlurMethod="dimezisBlurView"
      style={StyleSheet.absoluteFillObject}
    />
    <LinearGradient
      colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.01)"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      pointerEvents="none"
      style={StyleSheet.absoluteFillObject}
    />
    {children}
  </View>
);

// ─── ListItem ────────────────────────────────────────────────────────────────

export const ListItem = ({
  icon,
  title,
  subtitle,
  onPress,
  hasBorder = true,
  rightElement,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  onPress?: () => void;
  hasBorder?: boolean;
  rightElement?: React.ReactNode;
}) => (
  <>
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor:
          pressed && onPress ? "rgba(255, 255, 255, 0.05)" : "transparent",
      })}
    >
      {icon ? <View style={{ marginRight: 12 }}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <Text
          style={{ fontSize: 14, color: "#E7E9EA", fontWeight: "500" }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontSize: 12,
              color: "#71767B",
              marginTop: 2,
              fontWeight: "400",
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightElement}
    </Pressable>
    {hasBorder && (
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: "rgba(255, 255, 255, 0.09)",
          marginHorizontal: 16,
        }}
      />
    )}
  </>
);
