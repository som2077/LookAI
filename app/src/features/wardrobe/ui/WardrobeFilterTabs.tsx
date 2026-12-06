import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type FilterTab = "Daily" | "Weekly" | "Monthly" | "90 Days";

export const TABS: readonly FilterTab[] = [
  "Daily",
  "Weekly",
  "Monthly",
  "90 Days",
];

interface WardrobeFilterTabsProps {
  value: FilterTab;
  onChange: (tab: FilterTab) => void;
}

export function WardrobeFilterTabs({
  value,
  onChange,
}: WardrobeFilterTabsProps) {
  return (
    <View style={styles.container}>
      {TABS.map((tab) => (
        <Pressable
          key={tab}
          onPress={() => onChange(tab)}
          style={[
            styles.tab,
            value === tab && styles.tabActive,
            { zIndex: value === tab ? 10 : 0 },
          ]}
        >
          <Text style={[styles.label, value === tab && styles.labelActive]}>
            {tab}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    padding: 3,
    borderRadius: 18,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 9.5,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 0.5,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  label: {
    fontSize: 12.5,
    fontFamily: "TikTokSans16pt-Medium",
    color: "#71767B",
  },
  labelActive: {
    fontFamily: "TikTokSans16pt-Bold",
    color: "#FFFFFF",
  },
});
