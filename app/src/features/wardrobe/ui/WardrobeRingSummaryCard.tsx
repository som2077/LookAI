import { Image } from "expo-image";
import type { ReactNode } from "react";
import React, { useMemo, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { Circle, Svg } from "react-native-svg";

import { useFocusEffect } from "expo-router";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const TRACK_COLOR = "#2F3336" as const;

export interface RingProgressSegment {
  readonly id: string;
  readonly progress: number;
  readonly color: string;
  readonly radius: number;
  readonly strokeWidth: number;
}

export interface RingStatLabels {
  readonly topLeft: string;
  readonly bottomLeft: string;
  readonly topRight: string;
  readonly bottomRight: string;
}

const DEFAULT_LABELS: RingStatLabels = {
  topLeft: "Worn",
  topRight: "Avg Wears",
  bottomLeft: "Streak",
  bottomRight: "Total Items",
};

export interface RingStatColors {
  readonly topLeft: string;
  readonly topRight: string;
  readonly bottomLeft: string;
  readonly bottomRight: string;
}

const DEFAULT_COLORS: RingStatColors = {
  topLeft: "#01B3F7",
  topRight: "#AB86F1",
  bottomLeft: "#FEC466",
  bottomRight: "#E7E9EA",
};

export interface WardrobeRingSummaryCardProps {
  readonly wornPercentage: number;
  readonly totalWorn: number;
  readonly wearCount: number;
  readonly neverCount: number;
  readonly ringSegments: readonly RingProgressSegment[];
  readonly labels?: Partial<RingStatLabels>;
  readonly statColors?: Partial<RingStatColors>;
  readonly showStreakIcon?: boolean;
  readonly bottomContent?: ReactNode;
}

const clampProgress = (value: number) => {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

/** Animates a value to `progress` on focus; shared by the ring arc and dot. */
const useAnimatedProgress = (progress: number, duration = 1000) => {
  const animatedProgress = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    React.useCallback(() => {
      // Reset to 0 when focused to replay the animation
      animatedProgress.setValue(0);
      Animated.timing(animatedProgress, {
        toValue: progress,
        duration,
        useNativeDriver: true,
      }).start();

      return () => {
        animatedProgress.stopAnimation();
      };
    }, [progress, duration, animatedProgress]),
  );

  return animatedProgress;
};

const StatCell = ({
  value,
  label,
  color,
  alignEnd = false,
}: {
  value: ReactNode;
  label: string;
  color: string;
  alignEnd?: boolean;
}) => (
  <View
    style={alignEnd ? { alignItems: "flex-end" } : { alignItems: "flex-start" }}
  >
    <Text
      style={{
        fontSize: 22,
        fontFamily: "TikTokSans16pt-Bold",
        color,
      }}
    >
      {value}
    </Text>
    <Text
      style={{
        fontSize: 13,
        fontFamily: "TikTokSans16pt-Bold",
        color: "#71767B",
        marginTop: 2,
      }}
    >
      {label}
    </Text>
  </View>
);

const AnimatedRingSegment = ({
  segment,
  center,
}: {
  segment: RingProgressSegment & { progress: number };
  center: number;
}) => {
  const animatedProgress = useAnimatedProgress(segment.progress);

  const circumference = 2 * Math.PI * segment.radius;
  const dashArray = `${circumference} ${circumference}`;

  const dashOffset = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <React.Fragment>
      {/* Track circle outer border */}
      <Circle
        cx={center}
        cy={center}
        r={segment.radius + segment.strokeWidth / 2}
        stroke="#A4A4A410"
        strokeWidth={0.5}
        fill="transparent"
      />
      {/* Track circle inner border */}
      <Circle
        cx={center}
        cy={center}
        r={segment.radius - segment.strokeWidth / 2}
        stroke="#A4A4A410"
        strokeWidth={0.5}
        fill="transparent"
      />
      {/* Track circle */}
      <Circle
        cx={center}
        cy={center}
        r={segment.radius}
        stroke={TRACK_COLOR}
        strokeWidth={segment.strokeWidth}
        fill="transparent"
      />
      {/* Progress arc */}
      <AnimatedCircle
        cx={center}
        cy={center}
        r={segment.radius}
        stroke={segment.color}
        strokeWidth={segment.strokeWidth}
        strokeLinecap="round"
        strokeDasharray={dashArray}
        strokeDashoffset={dashOffset}
        fill="transparent"
        transform={`rotate(-90 ${center} ${center})`}
      />
    </React.Fragment>
  );
};

// Component for the animated dot overlay
const AnimatedDot = ({
  segment,
  center,
}: {
  segment: RingProgressSegment & { progress: number };
  center: number;
}) => {
  const animatedProgress = useAnimatedProgress(segment.progress);

  const capRadius = segment.strokeWidth / 2;
  const innerDotRadius = capRadius - 2.5;

  return (
    <Animated.View
      style={{
        position: "absolute",
        width: center * 2,
        height: center * 2,
        transform: [
          {
            rotate: animatedProgress.interpolate({
              inputRange: [0, 1],
              outputRange: ["-90deg", "270deg"],
            }),
          },
        ],
      }}
    >
      <View
        style={{
          position: "absolute",
          left: center + segment.radius - capRadius,
          top: center - capRadius,
          width: capRadius * 2,
          height: capRadius * 2,
          borderRadius: capRadius,
          backgroundColor: segment.color,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      >
        <View
          style={{
            width: innerDotRadius * 2,
            height: innerDotRadius * 2,
            borderRadius: innerDotRadius,
            backgroundColor: "#FFFFFF",
          }}
        />
      </View>
    </Animated.View>
  );
};

export function WardrobeRingSummaryCard({
  wornPercentage,
  totalWorn,
  wearCount,
  neverCount,
  ringSegments,
  labels,
  statColors,
  showStreakIcon = true,
  bottomContent,
}: WardrobeRingSummaryCardProps) {
  const resolvedLabels: RingStatLabels = {
    ...DEFAULT_LABELS,
    ...labels,
  };
  const resolvedColors: RingStatColors = {
    ...DEFAULT_COLORS,
    ...statColors,
  };
  const sanitizedSegments = useMemo(
    () =>
      ringSegments
        .slice()
        .sort((a, b) => b.radius - a.radius)
        .map((seg) => ({
          ...seg,
          progress: clampProgress(seg.progress),
        })),
    [ringSegments],
  );

  const svgSize = useMemo(() => {
    if (sanitizedSegments.length === 0) return 0;
    const maxExtent = sanitizedSegments.reduce((max, seg) => {
      const extent = seg.radius + seg.strokeWidth / 2;
      return extent > max ? extent : max;
    }, 0);
    return maxExtent * 2;
  }, [sanitizedSegments]);

  if (svgSize === 0) return null;

  const center = svgSize / 2;
  const formattedPercentage = Math.round(clampProgress(wornPercentage) * 100);

  return (
    <View
      style={{
        marginTop: 10,
        backgroundColor: "rgba(22, 24, 28, 0.78)",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.13)",
        borderRadius: 40,
        paddingVertical: 16,
        paddingHorizontal: 12,
        shadowColor: "#000000",
        shadowOpacity: 0.45,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 10,
      }}
    >
      <View className="flex-row items-center justify-between gap-3">
        {/* Left Stats */}
        <View className="flex-1 items-end gap-10 py-1">
          <StatCell
            alignEnd
            value={`${formattedPercentage}%`}
            label={resolvedLabels.topLeft}
            color={resolvedColors.topLeft}
          />
          <StatCell
            alignEnd
            value={totalWorn}
            label={resolvedLabels.bottomLeft}
            color={resolvedColors.bottomLeft}
          />
        </View>

        {/* Center Ring */}
        <View
          className="items-center justify-center"
          style={{ position: "relative" }}
        >
          <Svg width={svgSize} height={svgSize}>
            {sanitizedSegments.map((segment) => (
              <AnimatedRingSegment
                key={segment.id}
                segment={segment}
                center={center}
              />
            ))}
          </Svg>

          {/* Animated dot overlays for the rings */}
          <View
            style={{ position: "absolute", width: svgSize, height: svgSize }}
          >
            {sanitizedSegments.map((segment) => (
              <AnimatedDot key={segment.id} segment={segment} center={center} />
            ))}
          </View>

          {/* Absolutely centered fire icon */}
          {showStreakIcon && (
            <View
              style={{
                position: "absolute",
                alignItems: "center",
                justifyContent: "center",
                width: 80,
                height: 80,
              }}
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10 border border-white/10">
                <Image
                  source={require("../../../../assets/fire_x.avif")}
                  style={{ width: 24, height: 24 }}
                  contentFit="contain"
                />
              </View>
            </View>
          )}
        </View>

        {/* Right Stats */}
        <View className="flex-1 items-start gap-10 py-2 ml-1">
          <StatCell
            value={wearCount}
            label={resolvedLabels.topRight}
            color={resolvedColors.topRight}
          />
          <StatCell
            value={neverCount}
            label={resolvedLabels.bottomRight}
            color={resolvedColors.bottomRight}
          />
        </View>
      </View>
      {bottomContent && <View style={{ marginTop: 12 }}>{bottomContent}</View>}
    </View>
  );
}
