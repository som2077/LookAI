import {
  ScanHistoryItem,
  ScanType,
  useScanHistoryStore,
} from "@/features/scanning/model/scan-history-store";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ScreenHeader } from "@/shared/ui/ScreenHeader";
import { FlashList } from "@shopify/flash-list";
import {
  IconHeart,
  IconHeartFilled,
  IconPhoto,
  IconRefresh,
  IconShirt,
  IconShoppingBagSearch,
  IconTag,
  IconTrash,
} from "@tabler/icons-react-native";
import { Image as ExpoImage } from "expo-image";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Types ────────────────────────────────────────────────────────────────────

type FilterTab = "all" | ScanType;

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "cloth", label: "Cloth" },
  { id: "thrift", label: "Thrift" },
  { id: "label", label: "Label" },
  { id: "fit-check", label: "Fit Check" },
];

const TYPE_META: Record<
  ScanType,
  { label: string; color: string; Icon: React.ComponentType<any> }
> = {
  cloth: { label: "Cloth Scan", color: "#7C6AFF", Icon: IconShirt },
  thrift: { label: "Thrift Scan", color: "#5ECFC2", Icon: IconShoppingBagSearch },
  label: { label: "Care Label", color: "#01B3F7", Icon: IconTag },
  "fit-check": { label: "Fit Check", color: "#AB86F1", Icon: IconPhoto },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getResultSummary(item: ScanHistoryItem): string {
  const r = item.result as Record<string, unknown>;
  switch (item.type) {
    case "cloth":
      return `${r.name ?? ""} • ${r.color ?? ""} ${r.material ?? ""}`.trim();
    case "thrift":
      return `${r.brand ?? "Unknown"} ${r.productName ?? r.subcategory ?? ""} • ${r.color ?? ""}`.trim();
    case "label":
      return `${r.title || "Care Label"} • Care Instructions`;
    case "fit-check":
      return `Score: ${r.fitScore ?? "—"}/100 • ${r.rating ?? "—"}`;
    default:
      return "No summary";
  }
}

// ─── History Card ─────────────────────────────────────────────────────────────

const HistoryCard = React.memo(function HistoryCard({
  item,
  onDelete,
  onToggleFavorite,
}: {
  item: ScanHistoryItem;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const meta = TYPE_META[item.type];
  const Icon = meta.Icon;

  return (
    <View
      style={{
        backgroundColor: "#16181C",
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 12,
        flexDirection: "row",
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#2F3336",
      }}
    >
      {/* Thumbnail */}
      <View style={{ width: 90, height: 90, backgroundColor: "#202327" }}>
        {item.thumbnail ? (
          <ExpoImage
            source={{ uri: item.thumbnail }}
            style={{ width: 90, height: 90 }}
            contentFit="cover"
            cachePolicy="memory"
          />
        ) : (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <Icon size={28} color={meta.color} />
          </View>
        )}
      </View>

      {/* Content */}
      <View style={{ flex: 1, padding: 12 }}>
        {/* Type badge */}
        <View
          style={{
            alignSelf: "flex-start",
            backgroundColor: meta.color + "22",
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 3,
            marginBottom: 6,
            borderWidth: 1,
            borderColor: meta.color + "66",
          }}
        >
          <Text style={{ color: meta.color, fontSize: 10, fontWeight: "700" }}>
            {meta.label.toUpperCase()}
          </Text>
        </View>

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 13,
            fontWeight: "600",
            marginBottom: 4,
          }}
          numberOfLines={2}
        >
          {getResultSummary(item)}
        </Text>
        <Text style={{ color: "#71767B", fontSize: 11 }}>
          {formatDate(item.createdAt)}
        </Text>
      </View>

      {/* Actions */}
      <View
        style={{
          paddingRight: 12,
          paddingTop: 12,
          gap: 8,
          alignItems: "center",
        }}
      >
        <Pressable onPress={() => onToggleFavorite(item.id)} hitSlop={8}>
          {item.isFavorite ? (
            <IconHeartFilled size={20} color="#F4212E" />
          ) : (
            <IconHeart size={20} color="#71767B" />
          )}
        </Pressable>
        <Pressable onPress={() => onDelete(item.id)} hitSlop={8}>
          <IconTrash size={18} color="#71767B" />
        </Pressable>
      </View>
    </View>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ScanHistoryScreen() {
  const scans = useScanHistoryStore((state) => state.scans);
  const removeScan = useScanHistoryStore((state) => state.removeScan);
  const toggleFavorite = useScanHistoryStore((state) => state.toggleFavorite);
  const clearAll = useScanHistoryStore((state) => state.clearAll);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");

  const filtered = useMemo(() => {
    return activeFilter === "all"
      ? scans
      : scans.filter((s) => s.type === activeFilter);
  }, [scans, activeFilter]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert("Delete Scan", "Remove this scan from history?", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => removeScan(id) },
      ]);
    },
    [removeScan],
  );

  const handleToggleFavorite = useCallback(
    (id: string) => toggleFavorite(id),
    [toggleFavorite],
  );

  const handleClearAll = useCallback(() => {
    Alert.alert("Clear All", "Remove all scan history?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear All", style: "destructive", onPress: clearAll },
    ]);
  }, [clearAll]);

  const renderHistoryItem = useCallback(
    ({ item }: { item: ScanHistoryItem }) => (
      <HistoryCard
        item={item}
        onDelete={handleDelete}
        onToggleFavorite={handleToggleFavorite}
      />
    ),
    [handleDelete, handleToggleFavorite],
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        {/* Header */}
        <ScreenHeader
          title="Scan history"
          rightElement={
            scans.length > 0 ? (
              <Pressable onPress={handleClearAll} hitSlop={8} style={{ padding: 4 }}>
                <IconTrash size={19} color="#8B98A5" />
              </Pressable>
            ) : undefined
          }
        />

        {/* Filter Tabs */}
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 8,
          }}
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveFilter(tab.id)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor: active ? "#EFF3F4" : "#16181C",
                  borderWidth: 1,
                  borderColor: active ? "#EFF3F4" : "#2F3336",
                }}
              >
                <Text
                  style={{
                    color: active ? "#0F1419" : "#8B98A5",
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* List */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={IconRefresh}
            title="No scans yet"
            subtitle="Use the camera to scan clothing items or labels"
          />
        ) : (
          <View style={{ flex: 1 }}>
            <FlashList
              data={filtered}
              keyExtractor={(item) => item.id}
              renderItem={renderHistoryItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 8, paddingBottom: 100 }}
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
