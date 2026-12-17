import type { CalendarOutfitEntry } from "@/features/calendar/model/calendar-plan-store";
import {
  getWardrobeItemLabel,
  resolveEntryImages,
  resolveEntryWardrobeItems,
} from "@/features/calendar/model/outfit-slots";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { COLORS } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";
import { formatTimeShort } from "@/shared/utils/date";
import {
  IconCheck,
  IconClock,
  IconEdit,
  IconHanger,
  IconTag,
  IconTrash,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export interface EditorialDayLookCardProps {
  entry: CalendarOutfitEntry;
  wardrobeItems: UserClothingItem[];
  onEdit?: () => void;
  onDelete: () => void;
  onMarkAsWorn?: () => void;
  onPressPiece?: (itemId: string) => void;
}

export function EditorialDayLookCard({
  entry,
  wardrobeItems,
  onEdit,
  onDelete,
  onMarkAsWorn,
  onPressPiece,
}: EditorialDayLookCardProps) {
  const images = useMemo(
    () => resolveEntryImages(entry, wardrobeItems),
    [entry, wardrobeItems],
  );
  const linkedPieces = useMemo(
    () => resolveEntryWardrobeItems(entry, wardrobeItems),
    [entry, wardrobeItems],
  );

  const isPlanned = entry.isPlanned;
  const pieceCount = Math.max(linkedPieces.length, images.length, entry.itemCount);

  return (
    <GlassSurface
      variant="card"
      intensity={44}
      borderRadius={20}
      overlayColor="rgba(22, 24, 28, 0.54)"
      style={styles.card}
    >
      {/* Top Status + Actions Bar */}
      <View style={styles.topRow}>
        <View style={styles.badgesRow}>
          <View
            style={[
              styles.statusPill,
              isPlanned ? styles.statusPillPlanned : styles.statusPillWorn,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isPlanned
                    ? COLORS.success
                    : COLORS.accentBlue,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isPlanned ? COLORS.success : COLORS.accentBlue },
              ]}
            >
              {isPlanned ? "PLANNED" : "WORN"}
            </Text>
          </View>

          {typeof entry.score === "number" && entry.score > 0 ? (
            <View style={styles.scorePill}>
              <Text style={styles.scoreText}>{entry.score}% Fit</Text>
            </View>
          ) : null}

          {entry.weather?.temp ? (
            <View style={styles.weatherPill}>
              <Text style={styles.weatherText}>
                {entry.weather.temp}° · {entry.weather.condition}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.iconActions}>
          {onEdit ? (
            <TouchableOpacity
              onPress={onEdit}
              hitSlop={8}
              accessibilityLabel="Edit outfit"
              style={styles.iconBtn}
            >
              <IconEdit size={16} color="#9CA3AF" strokeWidth={1.9} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={onDelete}
            hitSlop={8}
            accessibilityLabel="Remove outfit"
            style={styles.iconBtn}
          >
            <IconTrash size={16} color="#9CA3AF" strokeWidth={1.9} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content: Editorial Collage + Look Metadata */}
      <View style={styles.mainRow}>
        {images.length > 1 ? (
          <View style={styles.collageGrid}>
            <ExpoImage
              source={{ uri: images[0] }}
              style={styles.collageHero}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={styles.collageSideCol}>
              {images.slice(1, 3).map((uri, idx) => (
                <View key={`${uri}-${idx}`} style={styles.collageMiniWrap}>
                  <ExpoImage
                    source={{ uri }}
                    style={styles.collageMini}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                  {idx === 1 && images.length > 3 ? (
                    <View style={styles.moreOverlay}>
                      <Text style={styles.moreText}>+{images.length - 3}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.singleThumb}>
            {images[0] ? (
              <ExpoImage
                source={{ uri: images[0] }}
                style={styles.singleThumbImg}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : (
              <IconHanger size={26} color="#536471" strokeWidth={1.6} />
            )}
          </View>
        )}

        <View style={styles.metaCol}>
          <Text numberOfLines={2} style={styles.title}>
            {entry.title}
          </Text>

          <View style={styles.metaLine}>
            <IconClock size={13} color="#8B98A5" />
            <Text style={styles.metaText}>
              {entry.wornTime ? formatTimeShort(new Date(entry.wornTime)) : "All day"}
            </Text>
          </View>

          <View style={styles.metaLine}>
            <IconTag size={13} color="#8B98A5" />
            <Text numberOfLines={1} style={styles.metaText}>
              {entry.occasion || "Casual"}
              {pieceCount > 0 ? ` · ${pieceCount} ${pieceCount === 1 ? "piece" : "pieces"}` : ""}
            </Text>
          </View>

          {entry.description && entry.description !== entry.title ? (
            <Text numberOfLines={2} style={styles.desc}>
              {entry.description}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Linked Wardrobe Pieces Chips */}
      {linkedPieces.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pieceChipsRow}
        >
          {linkedPieces.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onPressPiece?.(item.id)}
              style={styles.pieceChip}
            >
              <Text numberOfLines={1} style={styles.pieceChipName}>
                {getWardrobeItemLabel(item)}
              </Text>
              <Text style={styles.pieceChipWears}>
                {item.wearCount ?? 0}x
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {/* 1-Tap "Mark as Worn" Footer for Planned Looks */}
      {isPlanned && onMarkAsWorn ? (
        <TouchableOpacity
          onPress={onMarkAsWorn}
          accessibilityLabel="Mark outfit as worn"
          style={styles.markWornBtn}
        >
          <IconCheck size={15} color="#0F1419" strokeWidth={2.5} />
          <Text style={styles.markWornText}>
            Mark as Worn{linkedPieces.length > 0 ? " & Update Wears" : ""}
          </Text>
        </TouchableOpacity>
      ) : null}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    padding: 14,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    flex: 1,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillPlanned: {
    backgroundColor: "rgba(0, 186, 124, 0.12)",
    borderColor: "rgba(0, 186, 124, 0.28)",
  },
  statusPillWorn: {
    backgroundColor: "rgba(29, 155, 240, 0.12)",
    borderColor: "rgba(29, 155, 240, 0.28)",
  },
  statusDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  statusText: {
    fontSize: 10.5,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.6,
  },
  scorePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(124, 106, 255, 0.16)",
  },
  scoreText: {
    fontSize: 10.5,
    fontFamily: "Inter_700Bold",
    color: "#A79BFF",
  },
  weatherPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#16181C",
  },
  weatherText: {
    fontSize: 10.5,
    fontFamily: "Inter_500Medium",
    color: "#9CA3AF",
  },
  iconActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#16181C",
    alignItems: "center",
    justifyContent: "center",
  },
  mainRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  singleThumb: {
    width: 92,
    height: 108,
    borderRadius: 16,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  singleThumbImg: {
    width: "100%",
    height: "100%",
  },
  collageGrid: {
    width: 112,
    height: 108,
    flexDirection: "row",
    gap: 4,
    borderRadius: 16,
    overflow: "hidden",
  },
  collageHero: {
    flex: 1.35,
    height: "100%",
    backgroundColor: "#16181C",
  },
  collageSideCol: {
    flex: 1,
    gap: 4,
  },
  collageMiniWrap: {
    flex: 1,
    backgroundColor: "#16181C",
    overflow: "hidden",
  },
  collageMini: {
    width: "100%",
    height: "100%",
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.62)",
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  metaCol: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 12.5,
    fontFamily: "Inter_500Medium",
    color: "#8B98A5",
    flex: 1,
  },
  desc: {
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },
  pieceChipsRow: {
    gap: 6,
  },
  pieceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  pieceChipName: {
    fontSize: 11.5,
    fontFamily: "Inter_500Medium",
    color: "#E7E9EA",
    maxWidth: 120,
  },
  pieceChipWears: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: "#7C6AFF",
  },
  markWornBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EFF3F4",
    borderRadius: 999,
    paddingVertical: 10,
  },
  markWornText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: "#0F1419",
  },
});
