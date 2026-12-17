import { colors, FONT_FAMILY, radii, space } from "@/components/ai-elements";
import {
  IconBookmark,
  IconCheck,
  IconSparkles,
  IconUserPlus,
} from "@tabler/icons-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export interface TryOnResultData {
  resultUrl?: string;
  garmentName?: string;
  garmentImageUrl?: string;
  personImageUrl?: string;
  styleNote?: string;
  needsPersonPhoto?: boolean;
  error?: string;
}

interface TryOnResultCardProps {
  data: TryOnResultData;
  onUploadPersonAndRetry?: () => void;
  onSaveLook?: (resultUrl: string, title: string) => Promise<void> | void;
  onStyleWithLook?: (garmentName: string) => void;
}

/**
 * Renders Virtual Try-On results directly inside Style Chat, or prompts the
 * user inline to pick their full-length photo if none is saved yet.
 */
export function TryOnResultCard({
  data,
  onUploadPersonAndRetry,
  onSaveLook,
  onStyleWithLook,
}: TryOnResultCardProps) {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!data.resultUrl || !onSaveLook || saved || saving) return;
    setSaving(true);
    try {
      await onSaveLook(data.resultUrl, data.garmentName || "Virtual Try-On Look");
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (data.needsPersonPhoto) {
    return (
      <View style={styles.card}>
        <Text style={styles.eyebrow}>VIRTUAL TRY-ON</Text>
        <Text style={styles.title}>
          {data.garmentName || "Selected Garment"}
        </Text>
        {data.garmentImageUrl ? (
          <Image
            source={{ uri: data.garmentImageUrl }}
            style={styles.previewThumb}
            resizeMode="cover"
          />
        ) : null}
        <Text style={styles.body}>
          Add your full-length photo once so StyleAI can show how{" "}
          {data.garmentName || "this piece"} looks on you.
        </Text>
        {onUploadPersonAndRetry ? (
          <TouchableOpacity
            onPress={onUploadPersonAndRetry}
            style={styles.primaryBtn}
            activeOpacity={0.85}
          >
            <IconUserPlus size={16} color="#0F1419" strokeWidth={2.2} />
            <Text style={styles.primaryBtnText}>Upload My Photo & Try On</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  if (data.error || !data.resultUrl) {
    return (
      <View style={styles.card}>
        <Text style={styles.eyebrow}>VIRTUAL TRY-ON</Text>
        <Text style={styles.title}>Could not render try-on</Text>
        <Text style={styles.body}>
          {data.error || "Please try again with a clearer garment or person photo."}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>VIRTUAL TRY-ON READY</Text>
      {data.garmentName ? (
        <Text style={styles.title}>{data.garmentName}</Text>
      ) : null}

      <Image
        source={{ uri: data.resultUrl }}
        style={styles.resultImage}
        resizeMode="cover"
      />

      {data.styleNote ? (
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>{data.styleNote}</Text>
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        {onSaveLook ? (
          <TouchableOpacity
            onPress={() => void handleSave()}
            disabled={saved || saving}
            style={[styles.secondaryBtn, saved && styles.savedBtn]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : saved ? (
              <>
                <IconCheck size={15} color="#00BA7C" strokeWidth={2.5} />
                <Text style={[styles.secondaryBtnText, { color: "#00BA7C" }]}>
                  Saved
                </Text>
              </>
            ) : (
              <>
                <IconBookmark size={15} color="#FFFFFF" strokeWidth={2} />
                <Text style={styles.secondaryBtnText}>Save Look</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}

        {onStyleWithLook ? (
          <TouchableOpacity
            onPress={() =>
              onStyleWithLook(data.garmentName || "this outfit")
            }
            style={styles.primaryBtnFlex}
          >
            <IconSparkles size={15} color="#0F1419" strokeWidth={2.2} />
            <Text style={styles.primaryBtnText}>Style Complete Look</Text>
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
  title: {
    fontSize: 16,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  body: {
    fontSize: 13.5,
    lineHeight: 19,
    fontFamily: FONT_FAMILY["400"],
    color: colors.textMuted,
  },
  previewThumb: {
    width: "100%",
    height: 160,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
  },
  resultImage: {
    width: "100%",
    height: 330,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
  },
  noteBox: {
    backgroundColor: colors.brandBg,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FONT_FAMILY["500"],
    color: colors.text,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EFF3F4",
    borderRadius: radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  primaryBtnFlex: {
    flex: 1.3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EFF3F4",
    borderRadius: radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["700"],
    color: "#0F1419",
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  savedBtn: {
    borderColor: "rgba(0, 186, 124, 0.45)",
    backgroundColor: "rgba(0, 186, 124, 0.12)",
  },
  secondaryBtnText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["600"],
    color: "#FFFFFF",
  },
});
