import { colors, FONT_FAMILY, radii } from "@/components/ai-elements";
import { IconHanger, IconPlus, IconSparkles } from "@tabler/icons-react-native";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface ClothInfoData {
  name: string;
  category?: string;
  color?: string;
  fabric?: string;
  fit?: string;
  occasion?: string;
  image_url?: string;
  pairings?: string[];
  tips?: string[];
}

export function ClothInfoCard({
  data,
  onTryOn,
  onSaveToWardrobe,
  onBuildOutfit,
}: {
  data: ClothInfoData;
  onTryOn?: (data: ClothInfoData) => void;
  onSaveToWardrobe?: (data: ClothInfoData) => void;
  onBuildOutfit?: (name: string) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>GARMENT STYLE GUIDE</Text>

      <View style={styles.topRow}>
        {data.image_url ? (
          <Image source={{ uri: data.image_url }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.fallback]}>
            <IconHanger size={22} color={colors.textMuted} />
          </View>
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={2} style={styles.title}>
            {data.name}
          </Text>
          <Text style={styles.meta}>
            {[data.category, data.color, data.fabric, data.fit]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          {data.occasion ? (
            <Text style={styles.occasion}>Best for: {data.occasion}</Text>
          ) : null}
        </View>
      </View>

      {data.pairings && data.pairings.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PAIR IT WITH</Text>
          <View style={styles.pillsRow}>
            {data.pairings.map((p, idx) => (
              <View key={idx} style={styles.pill}>
                <Text style={styles.pillText}>{p}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {data.tips && data.tips.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>STYLING TIPS</Text>
          {data.tips.map((t, idx) => (
            <Text key={idx} style={styles.tipText}>
              • {t}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        {data.image_url && onTryOn ? (
          <TouchableOpacity
            onPress={() => onTryOn(data)}
            style={styles.primaryBtn}
          >
            <IconSparkles size={14} color="#0F1419" strokeWidth={2.2} />
            <Text style={styles.primaryText}>Try On</Text>
          </TouchableOpacity>
        ) : null}

        {onBuildOutfit ? (
          <TouchableOpacity
            onPress={() => onBuildOutfit(data.name)}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryText}>Style Outfit</Text>
          </TouchableOpacity>
        ) : null}

        {onSaveToWardrobe ? (
          <TouchableOpacity
            onPress={() => onSaveToWardrobe(data)}
            style={styles.iconBtn}
            accessibilityLabel="Save to wardrobe"
          >
            <IconPlus size={16} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 296,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
    gap: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontFamily: FONT_FAMILY["700"],
    letterSpacing: 0.9,
    color: colors.brand,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumb: {
    width: 66,
    height: 78,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15.5,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  meta: {
    fontSize: 12.5,
    fontFamily: FONT_FAMILY["400"],
    color: colors.textMuted,
  },
  occasion: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["500"],
    color: "#A78BFA",
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontFamily: FONT_FAMILY["700"],
    color: colors.textSubtle,
    letterSpacing: 0.7,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  pill: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["500"],
    color: colors.text,
  },
  tipText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: FONT_FAMILY["400"],
    color: colors.text,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#EFF3F4",
    borderRadius: radii.pill,
    paddingVertical: 9,
  },
  primaryText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["700"],
    color: "#0F1419",
  },
  secondaryBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 9,
  },
  secondaryText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["600"],
    color: "#FFFFFF",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
});
