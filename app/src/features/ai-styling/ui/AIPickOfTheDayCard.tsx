import {
  IconCheck,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

// ─── Types ───────────────────────────────────────────────────────────────────

interface AIPickData {
  badge: string;
  matchPercent: number;
  outfitTitle: string;
  tags: string[];
}

interface AIPickOfTheDayCardProps {
  data?: AIPickData;
  onWearToday?: () => void;
  onTryAnother?: () => void;
}

// ─── Default Data ─────────────────────────────────────────────────────────────

const DEFAULT_DATA: AIPickData = {
  badge: "AI Pick of the Day",
  matchPercent: 98,
  outfitTitle: "Smart Casual\nWork Look",
  tags: ["Work", "Hot weather", "Slim fit"],
};

// ─── Match Ring ───────────────────────────────────────────────────────────────

const RING_SIZE = 68;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function MatchRing({ percent }: { percent: number }) {
  const [dashOffset, setDashOffset] = useState(RING_CIRCUMFERENCE);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: percent / 100,
      duration: 1400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const listenerId = progress.addListener(({ value }) => {
      setDashOffset(RING_CIRCUMFERENCE * (1 - value));
    });
    return () => progress.removeListener(listenerId);
  }, [percent]);

  const center = RING_SIZE / 2;

  return (
    <View style={styles.ringWrap}>
      <Svg width={RING_SIZE} height={RING_SIZE} style={StyleSheet.absoluteFill}>
        {/* Track */}
        <Circle
          cx={center}
          cy={center}
          r={RING_RADIUS}
          stroke="#2F3336"
          strokeWidth={RING_STROKE}
          fill="transparent"
        />
        {/* Progress arc */}
        <Circle
          cx={center}
          cy={center}
          r={RING_RADIUS}
          stroke="#7C6AFF"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
          strokeDashoffset={dashOffset}
          fill="transparent"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <View style={styles.ringTextBox}>
        <Text style={styles.ringPercent}>{percent}%</Text>
        <Text style={styles.ringLabel}>match</Text>
      </View>
    </View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const AIPickOfTheDayCard = React.memo(function AIPickOfTheDayCard({
  data = DEFAULT_DATA,
  onWearToday,
  onTryAnother,
}: AIPickOfTheDayCardProps) {
  const wearScale = useRef(new Animated.Value(1)).current;
  const tryScale = useRef(new Animated.Value(1)).current;

  const pressIn = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 0.96, useNativeDriver: true }).start();
  const pressOut = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();

  return (
    <View style={styles.outerWrapper}>
      {/* ── Purple top card ──────────────────────────────────────────── */}
      <View style={styles.topCard}>
        {/* Decorative glow blobs */}
        <View style={styles.glowBlob1} />
        <View style={styles.glowBlob2} />
        <View style={styles.glowBlob3} />

        {/* Badge + Match Ring */}
        <View style={styles.headerRow}>
          <View style={styles.badgePill}>
            <IconSparkles size={11} color="#C4B5FD" strokeWidth={2.5} />
            <Text style={styles.badgeText}>{data.badge}</Text>
          </View>
          <MatchRing percent={data.matchPercent} />
        </View>

        {/* Title + tags */}
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.outfitTitle}>{data.outfitTitle}</Text>
            <IconSparkles size={20} color="#7C6AFF" strokeWidth={2} />
          </View>
          <View style={styles.tagsRow}>
            {data.tags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* ── White bottom section ──────────────────────────────────────── */}
      <View style={styles.bottomCard}>
        {/* CTA buttons */}
        <View style={styles.ctaRow}>
          <Animated.View style={{ transform: [{ scale: tryScale }], flex: 1 }}>
            <Pressable
              onPress={onTryAnother}
              onPressIn={() => pressIn(tryScale)}
              onPressOut={() => pressOut(tryScale)}
              style={styles.tryBtn}
            >
              <IconRefresh size={14} color="#9CA3AF" strokeWidth={2} />
              <Text style={styles.tryText}>Try another</Text>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={{ transform: [{ scale: wearScale }], flex: 1.6 }}
          >
            <Pressable
              onPress={onWearToday}
              onPressIn={() => pressIn(wearScale)}
              onPressOut={() => pressOut(wearScale)}
              style={styles.wearBtn}
            >
              <View style={styles.wearBtnGlow} />
              <IconCheck size={15} color="#0F1419" strokeWidth={2.5} />
              <Text style={styles.wearText}>Wear This Today</Text>
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </View>
  );
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  outerWrapper: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.13)",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  // ── Top card
  topCard: {
    backgroundColor: "rgba(22, 24, 28, 0.86)",
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 16,
    overflow: "hidden",
  },
  glowBlob1: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(124, 106, 255, 0.12)",
    top: -60,
    right: -40,
    opacity: 0.7,
  },
  glowBlob2: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -30,
    left: -30,
    opacity: 0.5,
  },
  glowBlob3: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    top: 40,
    left: "40%",
    opacity: 0.25,
  },

  // ── Header row
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(124, 106, 255, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(124, 106, 255, 0.35)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "TikTokSans16pt-Bold",
    color: "#E7E9EA",
    letterSpacing: 0.2,
  },

  // ── Match ring
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ringTextBox: { alignItems: "center" },
  ringPercent: {
    fontSize: 17,
    fontFamily: "TikTokSans16pt-ExtraBold",
    color: "#FFFFFF",
    lineHeight: 20,
  },
  ringLabel: {
    fontSize: 8.5,
    fontFamily: "TikTokSans16pt-SemiBold",
    color: "#71767B",
    letterSpacing: 0.3,
  },

  // ── Title block
  titleBlock: { marginTop: 10, gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  outfitTitle: {
    fontSize: 24,
    fontFamily: "TikTokSans16pt-Black",
    color: "#FFFFFF",
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  tagsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  tagChip: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
    fontFamily: "TikTokSans16pt-SemiBold",
    color: "#E7E9EA",
  },

  // ── Bottom section
  bottomCard: {
    backgroundColor: "#16181C",
    borderTopWidth: 1,
    borderTopColor: "#2F3336",
    paddingTop: 12,
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },

  // CTA row
  ctaRow: { flexDirection: "row", gap: 8 },
  tryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: "#2F3336",
    borderRadius: 16,
    paddingVertical: 13,
  },
  tryText: {
    fontSize: 13,
    fontFamily: "TikTokSans16pt-SemiBold",
    color: "#8B98A5",
  },
  wearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#EFF3F4",
    borderRadius: 16,
    paddingVertical: 13,
    overflow: "hidden",
  },
  wearBtnGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "rgba(255,255,255,0.20)",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  wearText: {
    fontSize: 13,
    fontFamily: "TikTokSans16pt-Bold",
    color: "#0F1419",
    letterSpacing: 0.1,
  },
});
