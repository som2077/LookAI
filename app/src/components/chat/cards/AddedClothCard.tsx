import { colors, FONT_FAMILY, radii } from "@/components/ai-elements";
import { IconCheck, IconHanger, IconSparkles } from "@tabler/icons-react-native";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface AddedClothData {
  id?: string;
  name: string;
  category: string;
  color?: string;
  material?: string;
  brand?: string;
  image_url?: string;
  saved?: boolean;
  error?: string;
}

export function AddedClothCard({
  data,
  onTryOn,
  onStyleAround,
}: {
  data: AddedClothData;
  onTryOn?: (data: AddedClothData) => void;
  onStyleAround?: (name: string) => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <IconCheck size={13} color="#00BA7C" strokeWidth={2.6} />
          <Text style={styles.badgeText}>ADDED TO WARDROBE</Text>
        </View>
      </View>

      <View style={styles.row}>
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
            {[data.category, data.color, data.material, data.brand]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
      </View>

      {data.error ? <Text style={styles.err}>{data.error}</Text> : null}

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
        {onStyleAround ? (
          <TouchableOpacity
            onPress={() => onStyleAround(data.name)}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryText}>Build Outfit</Text>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0, 186, 124, 0.14)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  badgeText: {
    fontSize: 10.5,
    fontFamily: FONT_FAMILY["700"],
    color: "#00BA7C",
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumb: {
    width: 64,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  meta: {
    fontSize: 12.5,
    fontFamily: FONT_FAMILY["400"],
    color: colors.textMuted,
  },
  err: {
    fontSize: 12,
    color: colors.error,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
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
});
