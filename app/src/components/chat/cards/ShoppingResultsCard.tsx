import type { ShoppingProduct } from "@/features/shopping/model/thrift-schema";
import { IconExternalLink, IconShoppingBag } from "@tabler/icons-react-native";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface ShoppingResultsData {
  query: string;
  items: ShoppingProduct[];
  checkedAt: string;
  maxPriceUsd?: number;
  error?: string;
}

export function ShoppingResultsCard({ data }: { data: ShoppingResultsData }) {
  const items = Array.isArray(data.items) ? data.items : [];
  const checkedAt = new Date(data.checkedAt);
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Shopping results</Text>
      <Text style={styles.subheading}>{data.query}</Text>
      {items.length === 0 ? (
        <View style={styles.empty}>
          <IconShoppingBag size={22} color="#8B98A5" />
          <Text style={styles.emptyText}>
            {data.error || "No verified product listings found. Try a more specific search."}
          </Text>
        </View>
      ) : (
        items.map((item) => (
          <Pressable
            key={`${item.id}-${item.productUrl}`}
            accessibilityRole="link"
            accessibilityLabel={`Open ${item.name} at ${item.sourceDisplayName}`}
            onPress={() => {
              if (/^https?:\/\//i.test(item.productUrl)) {
                void Linking.openURL(item.productUrl);
              }
            }}
            style={styles.product}
          >
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="cover" />
            ) : (
              <View style={[styles.image, styles.imageFallback]}>
                <IconShoppingBag size={22} color="#8B98A5" />
              </View>
            )}
            <View style={styles.details}>
              <Text numberOfLines={2} style={styles.name}>{item.name}</Text>
              <Text numberOfLines={1} style={styles.source}>{item.sourceDisplayName}</Text>
              <Text style={styles.price}>
                {typeof item.priceUsd === "number"
                  ? `$${item.priceUsd.toFixed(2)} USD`
                  : "Price unavailable"}
              </Text>
              {item.isSecondhand ? <Text style={styles.condition}>Secondhand</Text> : null}
            </View>
            <IconExternalLink size={17} color="#8B98A5" />
          </Pressable>
        ))
      )}
      <Text style={styles.disclaimer}>
        {Number.isNaN(checkedAt.getTime())
          ? "Check price and availability at the store."
          : `Checked ${checkedAt.toLocaleString()}. Confirm price and availability at the store.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginBottom: 12, gap: 8 },
  heading: { color: "#E7E9EA", fontSize: 16, fontWeight: "700" },
  subheading: { color: "#8B98A5", fontSize: 13, marginBottom: 2 },
  product: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2F3336",
    backgroundColor: "#16181C",
  },
  image: { width: 64, height: 76, borderRadius: 9, backgroundColor: "#202327" },
  imageFallback: { alignItems: "center", justifyContent: "center" },
  details: { flex: 1, gap: 3 },
  name: { color: "#E7E9EA", fontSize: 13, fontWeight: "600" },
  source: { color: "#8B98A5", fontSize: 12 },
  price: { color: "#E7E9EA", fontSize: 13, fontWeight: "700" },
  condition: { color: "#9A8CFF", fontSize: 11 },
  empty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#16181C",
  },
  emptyText: { color: "#8B98A5", fontSize: 13, flex: 1 },
  disclaimer: { color: "#8B98A5", fontSize: 11, lineHeight: 16 },
});
