import {
  IconCamera,
  IconColorSwatch,
  IconPalette,
  IconPin,
  IconRulerMeasure2,
  IconShirt,
  IconSparkles,
  IconTag,
} from "@tabler/icons-react-native";
import React, { useMemo } from "react";
import { Text, View } from "react-native";
import {
  categoryColor,
  derivelearnings,
  type Learning,
  useProfileStore,
} from "../model/phia-profile-store";
import { COLORS } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";

// ─── Category metadata ──────────────────────────────────────────────────────

type CategoryIconComponent = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

const CATEGORY_META: Record<
  string,
  { label: string; Icon: CategoryIconComponent }
> = {
  complexion: { label: "Complexion", Icon: IconPalette },
  sizing: { label: "Sizing", Icon: IconRulerMeasure2 },
  style: { label: "Style", Icon: IconSparkles },
  color: { label: "Colors", Icon: IconColorSwatch },
  fabric: { label: "Fabrics & Textures", Icon: IconShirt },
  brand: { label: "Brands", Icon: IconTag },
  visual: { label: "Visual Analysis", Icon: IconCamera },
};

// ─── Pill ────────────────────────────────────────────────────────────────────

function Pill({ learning }: { learning: Learning }) {
  const color = categoryColor(learning.category);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        backgroundColor: `${color}1A`,
        borderColor: `${color}40`,
      }}
    >
      <View
        style={{
          width: 7,
          height: 7,
          borderRadius: 4,
          backgroundColor: color,
        }}
      />
      <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", fontWeight: "500" }}>
        {learning.label}
      </Text>
      <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.92)", fontWeight: "600" }}>
        {learning.value}
      </Text>
    </View>
  );
}

// ─── Category group ──────────────────────────────────────────────────────────

function CategoryGroup({
  category,
  learnings,
}: {
  category: string;
  learnings: Learning[];
}) {
  const meta = CATEGORY_META[category] ?? { label: category, Icon: IconPin };
  const color = categoryColor(category);
  const CategoryIcon = meta.Icon;

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <CategoryIcon size={14} color={`${color}CC`} strokeWidth={2} />
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            textTransform: "uppercase",
            letterSpacing: 0.8,
            color: `${color}CC`,
          }}
        >
          {meta.label}
        </Text>
        <View
          style={{
            flex: 1,
            height: 1,
            backgroundColor: `${color}28`,
          }}
        />
        <Text style={{ fontSize: 10, color: COLORS.textMuted }}>
          {learnings.length}
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {learnings.map((l, i) => (
          <Pill key={`${l.category}-${l.label}-${i}`} learning={l} />
        ))}
      </View>
    </View>
  );
}

const CATEGORY_ORDER = [
  "complexion",
  "sizing",
  "style",
  "color",
  "fabric",
  "brand",
  "visual",
];

// ─── Main component ──────────────────────────────────────────────────────────

export default function LearningsPills() {
  const preferences = useProfileStore((s) => s.preferences);
  const learnings = useMemo(() => derivelearnings(preferences), [preferences]);

  const grouped = useMemo(() => {
    const map = new Map<string, Learning[]>();
    for (const l of learnings) {
      if (!map.has(l.category)) map.set(l.category, []);
      map.get(l.category)!.push(l);
    }
    const sorted: [string, Learning[]][] = [];
    for (const cat of CATEGORY_ORDER) {
      const items = map.get(cat);
      if (items) sorted.push([cat, items]);
    }
    for (const [cat, items] of map) {
      if (!CATEGORY_ORDER.includes(cat)) sorted.push([cat, items]);
    }
    return sorted;
  }, [learnings]);

  return (
    <GlassSurface
      variant="card"
      intensity={28}
      borderRadius={20}
      style={{ padding: 16, marginBottom: 14 }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: learnings.length === 0 ? 8 : 14,
        }}
      >
        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: COLORS.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            What AI learned about you
          </Text>
          <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>
            {learnings.length === 0
              ? "Upload a full-length photo to auto-detect skin tone, sizing & style"
              : `${learnings.length} insight${learnings.length !== 1 ? "s" : ""} from your photos and preferences`}
          </Text>
        </View>
        {learnings.length > 0 ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              borderRadius: 999,
              backgroundColor: "rgba(255,255,255,0.06)",
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: "#34D399",
              }}
            />
            <Text style={{ fontSize: 10, color: COLORS.textSecondary, fontWeight: "600" }}>
              Synced
            </Text>
          </View>
        ) : null}
      </View>

      {/* Category groups */}
      {grouped.length > 0 ? (
        <View style={{ gap: 14 }}>
          {grouped.map(([cat, items]) => (
            <CategoryGroup key={cat} category={cat} learnings={items} />
          ))}
        </View>
      ) : null}
    </GlassSurface>
  );
}
