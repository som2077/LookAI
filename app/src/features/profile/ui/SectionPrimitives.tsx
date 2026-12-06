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
import React from "react";
import { Pressable, Text as RNText, StyleSheet, TextProps, View } from "react-native";

// ─── Text wrapper that maps fontWeight to the Bricolage Grotesque family ────
// Mirrors the local wrapper at the top of profile.tsx so the font
// rendering stays consistent across the screen.

const FONT_MAP: Record<string, string> = {
  "400": "BricolageGrotesque_400Regular",
  "500": "BricolageGrotesque_500Medium",
  "600": "BricolageGrotesque_600SemiBold",
  "700": "BricolageGrotesque_700Bold",
  "800": "BricolageGrotesque_800ExtraBold",
  bold: "BricolageGrotesque_700Bold",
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
      fontFamily: "BricolageGrotesque_800ExtraBold",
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
        backgroundColor: "rgba(22, 24, 28, 0.78)",
        borderRadius: 20,
        overflow: "hidden",
        borderColor: "rgba(255, 255, 255, 0.12)",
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
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
      }}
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
          height: 1,
          backgroundColor: "#2F3336",
          marginHorizontal: 16,
        }}
      />
    )}
  </>
);
