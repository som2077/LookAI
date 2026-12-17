// LoggedOutfitConfirmCard — confirmation card for the quick_log_outfit tool.
//
// Data shape:
//   {
//     id?: string,            // returned from the insert
//     title: string,
//     occasion?: string,
//     items?: Array<{ name, category, image_url? }>,
//     note?: string,
//     saved_at?: string,      // ISO date
//   }
//
// The card shows the AI's response on top, then a small "What we saved"
// recap. If `saved_at` is in the future (the AI hallucinates) we hide it
// rather than show nonsense.

import { cloudinaryUrl } from "@/shared/cloudinary/transform";
import { IconCircleCheck, IconShirt } from "@tabler/icons-react-native";
import { Image } from "expo-image";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export interface LoggedOutfitItem {
  name: string;
  category?: string;
  image_url?: string;
}

export interface LoggedOutfitConfirmData {
  id?: string;
  title: string;
  occasion?: string;
  items?: LoggedOutfitItem[];
  note?: string;
  saved_at?: string;
}

function isPlausibleDate(iso: string): boolean {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return false;
  // Reject dates wildly in the future (more than 1 day ahead).
  return t < Date.now() + 24 * 60 * 60 * 1000;
}

export function LoggedOutfitConfirmCard({
  data,
}: {
  data: LoggedOutfitConfirmData;
}) {
  const items = Array.isArray(data.items) ? data.items : [];
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <IconCircleCheck size={24} color="#00BA7C" strokeWidth={2} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{data.title}</Text>
          {data.occasion && (
            <Text style={styles.occasion}>{data.occasion}</Text>
          )}
        </View>
      </View>

      {items.length > 0 && (
        <View style={styles.itemsBlock}>
          <Text style={styles.itemsLabel}>Saved with</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.itemsScroll}
          >
            {items.map((it, i) => (
              <View key={i} style={styles.itemChip}>
                {it.image_url ? (
                  <Image
                    source={{ uri: cloudinaryUrl(it.image_url, "thumbnail") }}
                    style={styles.itemImg}
                    cachePolicy="memory-disk"
                    recyclingKey={`logged-item-${i}`}
                  />
                ) : (
                  <View style={[styles.itemImg, styles.itemImgFallback]}>
                    <IconShirt size={22} color="#8B98A5" strokeWidth={1.6} />
                  </View>
                )}
                <Text numberOfLines={1} style={styles.itemName}>
                  {it.name}
                </Text>
                {it.category && (
                  <Text numberOfLines={1} style={styles.itemCat}>
                    {it.category}
                  </Text>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.footer}>
        {data.note && <Text style={styles.note}>{data.note}</Text>}
        {data.saved_at && isPlausibleDate(data.saved_at) && (
          <Text style={styles.savedAt}>
            Logged {new Date(data.saved_at).toLocaleString()}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(0,186,124,0.12)",
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(0,186,124,0.35)",
  },
  header: { flexDirection: "row", alignItems: "center" },
  icon: { marginRight: 10 },
  headerText: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: "#00BA7C" },
  occasion: { fontSize: 12, color: "#8B98A5", marginTop: 2 },
  itemsBlock: { marginTop: 10 },
  itemsLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00BA7C",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  itemsScroll: { gap: 8 },
  itemChip: {
    width: 80,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "#2F3336",
    borderRadius: 10,
    padding: 6,
    alignItems: "center",
  },
  itemImg: {
    width: 68,
    height: 68,
    borderRadius: 8,
    backgroundColor: "#202327",
  },
  itemImgFallback: { alignItems: "center", justifyContent: "center" },
  itemImgText: { fontSize: 22 },
  itemName: { fontSize: 11, color: "#E7E9EA", marginTop: 4 },
  itemCat: { fontSize: 9, color: "#8B98A5" },
  footer: { marginTop: 8 },
  note: { fontSize: 12, color: "#E7E9EA", fontStyle: "italic" },
  savedAt: { fontSize: 10, color: "#8B98A5", marginTop: 4 },
});
