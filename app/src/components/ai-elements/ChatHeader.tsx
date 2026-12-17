/**
 * ChatHeader — the top bar of the StyleAI chat. Back button on the
 * left, "Style Chat" wordmark with a pulsing clay dot when streaming,
 * and a quiet new-chat button on the right.
 *
 * The dot is the signature ornament: it identifies the AI visually
 * (no need for "AI:" labels) and tells the user who is "speaking"
 * without an extra "StyleAI is thinking" caption that would compete
 * with the streaming caret already on the last assistant message.
 */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  IconChevronLeft,
  IconRefresh,
  IconVolume,
} from "@tabler/icons-react-native";
import { AppleButton } from "@/shared/ui/AppleButton";
import { colors, FONT_FAMILY, space } from "./theme";
import { StreamingDot } from "./StreamingDot";

export interface ChatHeaderProps {
  title: string;
  /** When true, the dot pulses — the assistant is streaming. */
  streaming?: boolean;
  onBack: () => void;
  /** Hide back arrow when rendered directly inside a bottom tab. */
  showBack?: boolean;
  /** Optional handler for the right-side action (e.g. "new chat"). */
  onRefresh?: () => void;
}

export function ChatHeader({
  title,
  streaming = false,
  onBack,
  showBack = true,
  onRefresh,
}: ChatHeaderProps) {
  return (
    <View style={[styles.bar, { paddingTop: space.xs }]}>
      <View style={styles.leftGroup}>
        {showBack ? (
          <AppleButton
            variant="circle"
            size={40}
            badgeDot
            onPress={onBack}
            accessibilityLabel="Back"
            icon={<IconChevronLeft size={20} color={colors.text} strokeWidth={2.1} />}
          />
        ) : null}

        <AppleButton
          variant="glass"
          style={styles.modelPill}
          accessibilityLabel={title}
          icon={<Text style={styles.modelPrimary} numberOfLines={1}>{title}</Text>}
          trailing={
            <View style={styles.modelTrailing}>
              <Text style={styles.modelSecondary} numberOfLines={1}>
                Pro
              </Text>
              <StreamingDot active={streaming} size={6} style={styles.dot} />
            </View>
          }
        />
      </View>

      {onRefresh ? (
        <AppleButton
          variant="circle"
          size={40}
          onPress={onRefresh}
          accessibilityLabel="Start a new chat"
          icon={<IconRefresh size={19} color={colors.text} strokeWidth={2} />}
        />
      ) : (
        <AppleButton
          variant="circle"
          size={40}
          accessibilityLabel="Audio"
          icon={<IconVolume size={19} color={colors.textMuted} strokeWidth={1.9} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    backgroundColor: colors.bg,
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 10,
    flex: 1,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#18191C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  unreadDot: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#3B82F6",
  },
  modelPill: {
    paddingHorizontal: 14,
    paddingVertical: 0,
    height: 38,
    columnGap: 6,
  },
  modelTrailing: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
  },
  modelPrimary: {
    fontSize: 15,
    fontFamily: FONT_FAMILY["600"],
    color: colors.text,
    letterSpacing: -0.2,
  },
  modelSecondary: {
    fontSize: 14,
    fontFamily: FONT_FAMILY["500"],
    color: colors.textSubtle,
  },
  pressed: {
    opacity: 0.7,
  },
  titleSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
  },
  title: {
    fontSize: 15,
    fontFamily: FONT_FAMILY["600"],
    color: colors.text,
  },
  dot: {
    marginLeft: 2,
  },
});