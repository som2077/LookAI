/**
 * Loader — bigger spinner with an optional caption. Used as the
 * ListFooter while the assistant is streaming (replaces the old
 * TypingIndicator).
 */
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, font, FONT_FAMILY, space } from "./theme";

export interface LoaderProps {
  /** Optional caption (e.g. "StyleAI is thinking…"). */
  caption?: string;
  /** Size of the morphing shape. */
  size?: number;
  /** Solid fill color (omit for multicolor Google shapes). */
  color?: string;
}

export function Loader({
  caption = "StyleAI is thinking…",
  size = 20,
  color,
}: LoaderProps) {
  const iconSize = size <= 10 ? 20 : size;
  return (
    <View style={styles.row}>
      <InstagramLoader size={iconSize} color={color} />
      {caption ? (
        <Text style={[styles.caption, { fontFamily: FONT_FAMILY["500"] }]}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  caption: {
    fontSize: font.small,
    color: colors.textMuted,
    fontStyle: "italic",
  },
});
