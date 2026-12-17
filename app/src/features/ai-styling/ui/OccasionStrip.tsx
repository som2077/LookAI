import {
  IconBarbell,
  IconBriefcase,
  IconCake,
  IconConfetti,
  IconHeart,
  IconMoodSmile,
  IconPlane,
  IconSparkles,
} from "@tabler/icons-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type OccasionIcon = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

export const OCCASIONS: {
  label: string;
  value: string;
  Icon: OccasionIcon;
}[] = [
  { label: "Birthday", value: "Birthday", Icon: IconCake },
  { label: "Work", value: "Work", Icon: IconBriefcase },
  { label: "Wedding", value: "Wedding", Icon: IconSparkles },
  { label: "Casual", value: "Casual", Icon: IconMoodSmile },
  { label: "Date", value: "Date", Icon: IconHeart },
  { label: "Party", value: "Party", Icon: IconConfetti },
  { label: "Workout", value: "Workout", Icon: IconBarbell },
  { label: "Travel", value: "Travel", Icon: IconPlane },
];

interface OccasionStripProps {
  onSelect: (occasion: string) => void;
  visible: boolean;
}

export default function OccasionStrip({ onSelect, visible }: OccasionStripProps) {
  if (!visible) return null;
  return (
    <View style={styles.wrapper}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {OCCASIONS.map((o) => {
          const OccasionIconComp = o.Icon;
          return (
            <Pressable
              key={o.value}
              style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              onPress={() => onSelect(o.value)}
            >
              <OccasionIconComp size={14} color="#A78BFA" strokeWidth={2} />
              <Text style={styles.chipText}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    borderTopColor: "#2F3336",
    backgroundColor: "#000000",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  row: { paddingHorizontal: 12, gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(124,106,255,0.14)",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(124,106,255,0.35)",
  },
  chipPressed: { backgroundColor: "#7C6AFF", borderColor: "#7C6AFF" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#A78BFA" },
});
