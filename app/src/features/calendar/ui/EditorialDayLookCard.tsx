import type { CalendarOutfitEntry } from "@/features/calendar/model/calendar-plan-store";
import {
  getWardrobeItemLabel,
  resolveEntryImages,
  resolveEntryWardrobeItems,
} from "@/features/calendar/model/outfit-slots";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { COLORS } from "@/shared/theme/tokens";
import { formatTimeShort } from "@/shared/utils/date";
import { IconCheck, IconDotsVertical, IconHanger } from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export interface EditorialDayLookCardProps {
  entry: CalendarOutfitEntry;
  wardrobeItems: UserClothingItem[];
  onEdit?: () => void;
  onDelete: () => void;
  onMarkAsWorn?: () => void;
  onPressPiece?: (itemId: string) => void;
  onCopy?: () => void;
}

export function EditorialDayLookCard({
  entry,
  wardrobeItems,
  onEdit,
  onDelete,
  onMarkAsWorn,
  onPressPiece,
  onCopy,
}: EditorialDayLookCardProps) {
  const [expanded, setExpanded] = useState(false);
  const images = useMemo(() => resolveEntryImages(entry, wardrobeItems), [entry, wardrobeItems]);
  const pieces = useMemo(() => resolveEntryWardrobeItems(entry, wardrobeItems), [entry, wardrobeItems]);
  const laundryCount = pieces.filter((piece) => piece.annotations?.laundryStatus === "in_laundry").length;
  const time = entry.wornTime ? new Date(entry.wornTime) : null;

  const showActions = () => {
    const actions: { text: string; onPress?: () => void; style?: "destructive" }[] = [];
    if (onEdit) actions.push({ text: "Edit", onPress: onEdit });
    if (onCopy) actions.push({ text: "Copy to another day", onPress: onCopy });
    actions.push({ text: "Remove", style: "destructive", onPress: onDelete });
    Alert.alert(entry.title || "Outfit", undefined, actions);
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel={`${entry.title}, ${entry.isPlanned ? "planned" : "worn"}. Show outfit details`}
        accessibilityState={{ expanded }}
        style={styles.main}
      >
        <View style={styles.thumbnail}>
          {images[0] ? (
            <ExpoImage source={{ uri: images[0] }} style={styles.image} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <IconHanger size={22} color={COLORS.textMuted} strokeWidth={1.6} />
          )}
        </View>
        <View style={styles.content}>
          <Text style={styles.status}>{entry.isPlanned ? "PLANNED" : "WORN"}</Text>
          <Text numberOfLines={1} style={styles.title}>{entry.title}</Text>
          <Text numberOfLines={1} style={styles.meta}>
            {time && !Number.isNaN(time.getTime()) ? `${formatTimeShort(time)} · ` : ""}
            {entry.occasion || "Casual"}
          </Text>
        </View>
      </Pressable>
      <Pressable onPress={showActions} accessibilityRole="button" accessibilityLabel="Outfit options" hitSlop={10} style={styles.menu}>
        <IconDotsVertical size={19} color={COLORS.textSecondary} strokeWidth={1.8} />
      </Pressable>

      {expanded ? (
        <View style={styles.expanded}>
          {entry.description && entry.description !== entry.title ? (
            <Text style={styles.description}>{entry.description}</Text>
          ) : null}
          {pieces.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pieces}>
              {pieces.map((piece) => (
                <Pressable key={piece.id} onPress={() => onPressPiece?.(piece.id)} accessibilityRole="button" style={styles.piece}>
                  <Text numberOfLines={1} style={styles.pieceText}>{getWardrobeItemLabel(piece)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}
      {entry.isPlanned && laundryCount > 0 ? (
        <Text style={styles.warning}>{laundryCount} piece{laundryCount === 1 ? " is" : "s are"} in laundry</Text>
      ) : null}
      {entry.isPlanned && onMarkAsWorn ? (
        <Pressable onPress={onMarkAsWorn} accessibilityRole="button" style={styles.wornAction}>
          <IconCheck size={15} color={COLORS.textPrimary} strokeWidth={2} />
          <Text style={styles.wornActionText}>Mark as worn</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    backgroundColor: COLORS.bgElevated,
    borderColor: COLORS.borderHairline,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    overflow: "hidden",
  },
  main: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, paddingRight: 44 },
  thumbnail: {
    width: 60,
    height: 68,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: COLORS.bgHover,
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  content: { flex: 1, minWidth: 0 },
  status: { color: COLORS.textSecondary, fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.6, marginBottom: 5 },
  title: { color: COLORS.textPrimary, fontSize: 15, fontFamily: "Inter_700Bold" },
  meta: { color: COLORS.textSecondary, fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 5 },
  menu: { position: "absolute", top: 20, right: 12, width: 28, height: 32, alignItems: "center", justifyContent: "center" },
  expanded: { paddingHorizontal: 12, paddingBottom: 10, gap: 9 },
  description: { color: COLORS.textSecondary, fontSize: 12.5 },
  pieces: { gap: 7 },
  piece: { backgroundColor: COLORS.bgHover, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, maxWidth: 150 },
  pieceText: { color: COLORS.textPrimary, fontSize: 11.5 },
  warning: { color: COLORS.warn, fontSize: 11.5, paddingHorizontal: 12, paddingBottom: 10 },
  wornAction: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.borderHairline, minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  wornActionText: { color: COLORS.textPrimary, fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
