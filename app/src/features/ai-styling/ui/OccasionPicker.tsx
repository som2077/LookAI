import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const OCCASIONS = [
  { label: "👔 Work", value: "Work" },
  { label: "👗 Formal", value: "Formal" },
  { label: "😎 Casual", value: "Casual" },
  { label: "🎉 Party", value: "Party" },
  { label: "💑 Date", value: "Date" },
  { label: "🏋️ Workout", value: "Workout" },
  { label: "✈️ Travel", value: "Travel" },
  { label: "🏖️ Beach", value: "Beach" },
];

interface OccasionPickerProps {
  onSelect: (occasion: string) => void;
  disabled?: boolean;
}

export default function OccasionPicker({
  onSelect,
  disabled,
}: OccasionPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>What&apos;s the occasion?</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.row}
      >
        {OCCASIONS.map((o) => (
          <Pressable
            key={o.value}
            style={({ pressed }) => [
              styles.chip,
              pressed && !disabled && styles.chipPressed,
              disabled && styles.chipDisabled,
            ]}
            onPress={() => !disabled && onSelect(o.value)}
          >
            <Text
              style={[styles.chipText, disabled && styles.chipTextDisabled]}
            >
              {o.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E7E9EA",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
  },
  chip: {
    backgroundColor: "rgba(124,106,255,0.14)",
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(124,106,255,0.35)",
  },
  chipPressed: {
    backgroundColor: "#7C6AFF",
    borderColor: "#7C6AFF",
  },
  chipDisabled: {
    backgroundColor: "#16181C",
    borderColor: "#2F3336",
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#A78BFA",
  },
  chipTextDisabled: {
    color: "#71767B",
  },
});
