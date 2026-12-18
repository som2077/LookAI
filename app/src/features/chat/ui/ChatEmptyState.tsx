/**
 * ChatEmptyState — welcome surface shown when the thread has no
 * messages yet.
 *
 * Operate-mode empty state: orient, invite, offer the smallest set of
 * useful prompts to act on. Never a blank page; never a long onboarding
 * tour.
 *
 *  - Editorial greeting that names the product value
 *  - "Try asking" caption (no eyebrow above the heading)
 *  - Horizontal chip row of contextually useful prompts
 *  - Light hairline between the hero and the chips so the eye has a
 *    clear next stop
 */
import {
  IconCalendarEvent,
  IconCamera,
  IconHanger,
  IconShoppingBag,
  IconSparkles,
  IconSun,
} from "@tabler/icons-react-native";
import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, FONT_FAMILY, radii, space } from "@/components/ai-elements/theme";
import { useUser } from "@/shared/auth";

export interface QuickPrompt {
  id: string;
  label: string;
  message: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

const PROMPTS: QuickPrompt[] = [
  {
    id: "tryon",
    label: "Virtual Try-On",
    message: "Mere wardrobe se ek top par virtual try-on karke dikhao.",
    Icon: IconSparkles,
  },
  {
    id: "style",
    label: "Style my wardrobe",
    message: "Mere wardrobe se ek stylish outfit banakar do.",
    Icon: IconHanger,
  },
  {
    id: "addcloth",
    label: "Add cloth info",
    message: "Ek naya cloth add karna hai — main info deta hoon, styling aur wardrobe me save kar do.",
    Icon: IconCamera,
  },
  {
    id: "weather",
    label: "Weather outfit",
    message: "Aaj ka weather kaisa hai aur kya pehnu?",
    Icon: IconSun,
  },
  {
    id: "event",
    label: "Plan an event",
    message: "Ek upcoming event ke liye outfit plan karo.",
    Icon: IconCalendarEvent,
  },
  {
    id: "upcoming",
    label: "Upcoming plans",
    message: "Show my upcoming outfit plans.",
    Icon: IconCalendarEvent,
  },
  {
    id: "shopping",
    label: "Shop on a budget",
    message: "Find affordable clothes that would work with my wardrobe.",
    Icon: IconShoppingBag,
  },
];

export const QUICK_STYLE_PROMPTS: QuickPrompt[] = PROMPTS;

export interface ChatEmptyStateProps {
  onSelectPrompt: (message: string) => void;
  /** Hide bottom chips when rendered inside a screen that places chips above the composer. */
  hideChips?: boolean;
}

export function ChatEmptyState({
  onSelectPrompt,
  hideChips = false,
}: ChatEmptyStateProps) {
  const { user } = useUser();
  const displayName = user?.firstName || user?.fullName || "there";

  return (
    <View style={styles.wrap}>
      <View style={styles.hero}>
        <View style={styles.orbWrap}>
          <Image
            source={require("@/assets/android/playstore-icon.png")}
            style={styles.orbImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.heading}>
          Hi {displayName}, what would you like to{`\n`}style with LookAI today?
        </Text>
      </View>

      {!hideChips && (
        <View style={styles.promptSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {PROMPTS.map(({ id, label, message, Icon }) => (
              <Pressable
                key={id}
                onPress={() => onSelectPrompt(message)}
                accessibilityRole="button"
                accessibilityLabel={`Send prompt: ${label}`}
                style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              >
                <Icon size={15} color={colors.textMuted} strokeWidth={2} />
                <Text style={styles.chipLabel}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingHorizontal: space.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  hero: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.md,
  },
  orbWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  orbImage: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  heading: {
    color: colors.text,
    fontFamily: FONT_FAMILY["500"],
    fontSize: 17,
    lineHeight: 25,
    letterSpacing: -0.2,
    textAlign: "center",
  },
  promptSection: {
    width: "100%",
    paddingTop: space.xl,
  },
  chipRow: {
    columnGap: space.sm,
    paddingHorizontal: space.xs,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#18191C",
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  chipPressed: { opacity: 0.7 },
  chipLabel: {
    color: colors.text,
    fontFamily: FONT_FAMILY["500"],
    fontSize: 13,
    letterSpacing: -0.1,
  },
});
