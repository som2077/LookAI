import { colors, FONT_FAMILY } from "@/components/ai-elements";
import type { UserClothingItem } from "@/features/wardrobe/model/user-wardrobe-store";
import { GlassBottomSheet } from "@/shared/ui/GlassBottomSheet";
import {
  IconCamera,
  IconCheck,
  IconHanger,
  IconPhoto,
  IconSparkles,
  IconUser,
} from "@tabler/icons-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { AttachedGarment, AttachedPerson } from "../model/chatAttachments";

interface StyleContextSheetProps {
  visible: boolean;
  onClose: () => void;
  wardrobeItems: UserClothingItem[];
  attachedGarment: AttachedGarment | null;
  attachedPerson: AttachedPerson | null;
  isBusy: boolean;
  busyLabel: string;
  onPickClothCamera: () => void;
  onPickClothGallery: () => void;
  onPickWardrobeItem: (item: UserClothingItem) => void;
  onPickPersonPhoto: (source: "camera" | "gallery") => void;
  onQuickPromptAction: (prompt: string) => void;
}

/**
 * Frosted-glass attachment & agentic action sheet opened from PromptInput's `+`.
 * Lets the user attach a cloth (camera/gallery/wardrobe) or person photo and
 * trigger instant Try-On, Wardrobe Add, or Styling prompts.
 */
export function StyleContextSheet({
  visible,
  onClose,
  wardrobeItems,
  attachedGarment,
  attachedPerson,
  isBusy,
  busyLabel,
  onPickClothCamera,
  onPickClothGallery,
  onPickWardrobeItem,
  onPickPersonPhoto,
  onQuickPromptAction,
}: StyleContextSheetProps) {
  const [tab, setTab] = useState<"actions" | "wardrobe">("actions");

  return (
    <GlassBottomSheet
      visible={visible}
      onClose={onClose}
      maxHeightRatio={0.85}
    >
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Style Agent Studio</Text>
          <View style={styles.tabSwitch}>
            <Pressable
              onPress={() => setTab("actions")}
              style={[styles.tabPill, tab === "actions" && styles.tabPillActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "actions" && styles.tabTextActive,
                ]}
              >
                Add & Try On
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("wardrobe")}
              style={[styles.tabPill, tab === "wardrobe" && styles.tabPillActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "wardrobe" && styles.tabTextActive,
                ]}
              >
                Wardrobe ({wardrobeItems.length})
              </Text>
            </Pressable>
          </View>
        </View>

        {isBusy ? (
          <View style={styles.busyBanner}>
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={styles.busyText}>{busyLabel || "Processing…"}</Text>
          </View>
        ) : null}

        {tab === "actions" ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <Text style={styles.sectionLabel}>1. ATTACH OR SCAN A CLOTH</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity
                disabled={isBusy}
                onPress={onPickClothCamera}
                style={styles.actionCard}
                activeOpacity={0.8}
              >
                <IconCamera size={22} color="#FFFFFF" strokeWidth={1.8} />
                <Text style={styles.actionTitle}>Scan Cloth</Text>
                <Text style={styles.actionSub}>AI detects color & fit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isBusy}
                onPress={onPickClothGallery}
                style={styles.actionCard}
                activeOpacity={0.8}
              >
                <IconPhoto size={22} color="#FFFFFF" strokeWidth={1.8} />
                <Text style={styles.actionTitle}>From Gallery</Text>
                <Text style={styles.actionSub}>Upload any item</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isBusy}
                onPress={() => setTab("wardrobe")}
                style={styles.actionCard}
                activeOpacity={0.8}
              >
                <IconHanger size={22} color="#7C6AFF" strokeWidth={1.8} />
                <Text style={styles.actionTitle}>My Closet</Text>
                <Text style={styles.actionSub}>{wardrobeItems.length} pieces</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>
              2. YOUR TRY-ON PHOTO
            </Text>
            <View style={styles.personCard}>
              {attachedPerson?.imageUrl ? (
                <Image
                  source={{ uri: attachedPerson.imageUrl }}
                  style={styles.personThumb}
                />
              ) : (
                <View style={styles.personPlaceholder}>
                  <IconUser size={22} color={colors.textMuted} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.personTitle}>
                  {attachedPerson?.imageUrl
                    ? "Your Try-On Photo Ready"
                    : "Add a full-length photo"}
                </Text>
                <Text style={styles.personSub}>
                  Used when you ask Style Chat to virtual try-on
                </Text>
              </View>
              <View style={styles.personBtns}>
                <TouchableOpacity
                  disabled={isBusy}
                  onPress={() => onPickPersonPhoto("gallery")}
                  style={styles.smallPillBtn}
                >
                  <Text style={styles.smallPillText}>
                    {attachedPerson ? "Change" : "Upload"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {attachedGarment ? (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 18 }]}>
                  READY FOR {attachedGarment.name.toUpperCase()}
                </Text>
                <View style={styles.quickActionsCol}>
                  <TouchableOpacity
                    onPress={() => {
                      onClose();
                      onQuickPromptAction(
                        `Is ${attachedGarment.name} par virtual try-on karke dikhao.`,
                      );
                    }}
                    style={styles.quickActionPrimary}
                  >
                    <IconSparkles size={16} color="#0F1419" strokeWidth={2.2} />
                    <Text style={styles.quickActionPrimaryText}>
                      Virtual Try-On This Cloth
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      onClose();
                      onQuickPromptAction(
                        `${attachedGarment.name} ke baare me detail info do aur mere wardrobe ke saath stylish outfit combinations banao.`,
                      );
                    }}
                    style={styles.quickActionSecondary}
                  >
                    <Text style={styles.quickActionSecondaryText}>
                      Get Cloth Info & Style Outfits
                    </Text>
                  </TouchableOpacity>

                  {!attachedGarment.id ? (
                    <TouchableOpacity
                      onPress={() => {
                        onClose();
                        onQuickPromptAction(
                          `Is ${attachedGarment.name} ko mere wardrobe me save kar do.`,
                        );
                      }}
                      style={styles.quickActionSecondary}
                    >
                      <Text style={styles.quickActionSecondaryText}>
                        Add Cloth to My Wardrobe
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </>
            ) : null}
          </ScrollView>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.wardrobeGrid}
          >
            {wardrobeItems.length === 0 ? (
              <View style={styles.emptyWardrobe}>
                <IconHanger size={28} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No clothes in closet yet</Text>
                <Text style={styles.emptySub}>
                  Tap Scan Cloth or From Gallery to add your first item right
                  inside Style Chat.
                </Text>
              </View>
            ) : (
              wardrobeItems.map((item) => {
                const selected = attachedGarment?.id === item.id;
                const img = item.imageUrl || item.originalImageUrl;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      onPickWardrobeItem(item);
                      setTab("actions");
                    }}
                    style={[
                      styles.wardrobeCard,
                      selected && styles.wardrobeCardSelected,
                    ]}
                  >
                    {img ? (
                      <Image source={{ uri: img }} style={styles.wardrobeImg} />
                    ) : (
                      <View style={[styles.wardrobeImg, styles.wardrobeFallback]}>
                        <IconHanger size={20} color={colors.textMuted} />
                      </View>
                    )}
                    {selected ? (
                      <View style={styles.selectedCheck}>
                        <IconCheck size={12} color="#0F1419" strokeWidth={3} />
                      </View>
                    ) : null}
                    <Text numberOfLines={1} style={styles.wardrobeName}>
                      {item.customName || item.subCategory || item.category}
                    </Text>
                    <Text numberOfLines={1} style={styles.wardrobeMeta}>
                      {[item.category, item.primaryColor].filter(Boolean).join(" · ")}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    </GlassBottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  tabSwitch: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    padding: 3,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tabPillActive: {
    backgroundColor: "#EFF3F4",
  },
  tabText: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["600"],
    color: "#8B98A5",
  },
  tabTextActive: {
    color: "#0F1419",
  },
  busyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(124, 106, 255, 0.14)",
    borderColor: "rgba(124, 106, 255, 0.35)",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  busyText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["500"],
    color: "#E7E9EA",
  },
  scrollContent: {
    paddingBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: FONT_FAMILY["700"],
    color: "#8B98A5",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionCard: {
    flex: 1,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 6,
  },
  actionTitle: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  actionSub: {
    fontSize: 11,
    fontFamily: FONT_FAMILY["400"],
    color: "#8B98A5",
    textAlign: "center",
  },
  personCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 18,
    padding: 12,
  },
  personThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  personPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#202327",
    alignItems: "center",
    justifyContent: "center",
  },
  personTitle: {
    fontSize: 14,
    fontFamily: FONT_FAMILY["600"],
    color: "#FFFFFF",
  },
  personSub: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["400"],
    color: "#8B98A5",
    marginTop: 2,
  },
  personBtns: {
    flexDirection: "row",
    gap: 6,
  },
  smallPillBtn: {
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smallPillText: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["600"],
    color: "#FFFFFF",
  },
  quickActionsCol: {
    gap: 8,
  },
  quickActionPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#EFF3F4",
    borderRadius: 999,
    paddingVertical: 13,
  },
  quickActionPrimaryText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY["700"],
    color: "#0F1419",
  },
  quickActionSecondary: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 999,
    paddingVertical: 12,
  },
  quickActionSecondaryText: {
    fontSize: 13.5,
    fontFamily: FONT_FAMILY["600"],
    color: "#E7E9EA",
  },
  wardrobeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 24,
  },
  wardrobeCard: {
    width: "31%",
    backgroundColor: "#16181C",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 6,
  },
  wardrobeCardSelected: {
    borderColor: "#7C6AFF",
    backgroundColor: "rgba(124, 106, 255, 0.14)",
  },
  wardrobeImg: {
    width: "100%",
    height: 92,
    borderRadius: 10,
    marginBottom: 6,
  },
  wardrobeFallback: {
    backgroundColor: "#202327",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedCheck: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#EFF3F4",
    alignItems: "center",
    justifyContent: "center",
  },
  wardrobeName: {
    fontSize: 12,
    fontFamily: FONT_FAMILY["600"],
    color: "#FFFFFF",
  },
  wardrobeMeta: {
    fontSize: 10.5,
    fontFamily: FONT_FAMILY["400"],
    color: "#8B98A5",
    marginTop: 1,
  },
  emptyWardrobe: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 36,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: FONT_FAMILY["700"],
    color: "#FFFFFF",
  },
  emptySub: {
    fontSize: 13,
    fontFamily: FONT_FAMILY["400"],
    color: "#8B98A5",
    textAlign: "center",
    paddingHorizontal: 20,
  },
});
