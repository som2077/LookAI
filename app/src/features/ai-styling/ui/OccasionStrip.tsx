import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export const OCCASIONS = [
  { label: "🎂 Birthday", value: "Birthday" },
  { label: "👔 Work",     value: "Work" },
  { label: "💒 Wedding",  value: "Wedding" },
  { label: "😎 Casual",   value: "Casual" },
  { label: "💑 Date",     value: "Date" },
  { label: "🎉 Party",    value: "Party" },
  { label: "🏋️ Workout", value: "Workout" },
  { label: "✈️ Travel",  value: "Travel" },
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
        {OCCASIONS.map((o) => (
          <Pressable
            key={o.value}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
            onPress={() => onSelect(o.value)}
          >
            <Text style={styles.chipText}>{o.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    borderTopColor: "#2F3336",
    backgroundColor: "#030305",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  row: { paddingHorizontal: 12, gap: 8 },
  chip: {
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
