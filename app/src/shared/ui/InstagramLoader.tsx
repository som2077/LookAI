import React, { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_LENGTH = CIRCUMFERENCE * 0.28;

export interface InstagramLoaderProps {
  /** Diameter of the spinner ring in dp (default 40). */
  size?: number;
  /** Highlight color for the sweeping arc (default "#FFFFFF"). */
  color?: string;
  /** Track ring color (default muted gray matching Instagram dark mode). */
  trackColor?: string;
  /** Optional subtle dark circle backdrop behind the spinner. */
  contained?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Instagram-style thin dark-mode circular ring loader with a smooth sweeping
 * bright arc rotating continuously on the UI thread via Reanimated.
 */
export function InstagramLoader({
  size = 40,
  color = "#FFFFFF",
  trackColor = "rgba(255, 255, 255, 0.42)",
  contained = false,
  style,
}: InstagramLoaderProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (typeof process !== "undefined" && process.env?.JEST_WORKER_ID) {
      return;
    }

    rotation.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(360, {
          duration: 900,
          easing: Easing.linear,
        }),
      ),
      -1,
      false,
    );

    return () => {
      cancelAnimation(rotation);
    };
  }, [rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const boxSize = contained ? Math.round(size * 1.5) : size;

  return (
    <View
      style={[
        {
          width: boxSize,
          height: boxSize,
          alignItems: "center",
          justifyContent: "center",
        },
        contained
          ? {
              borderRadius: boxSize / 2,
              backgroundColor: "#16181C",
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.10)",
            }
          : null,
        style,
      ]}
    >
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            alignItems: "center",
            justifyContent: "center",
          },
          animatedStyle,
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="igRingArc" x1="0.8" y1="0" x2="0.4" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.15" />
              <Stop offset="0.55" stopColor={color} stopOpacity="0.9" />
              <Stop offset="1" stopColor={color} stopOpacity="1" />
            </LinearGradient>
          </Defs>

          {/* Muted gray full circle track */}
          <Circle
            cx={50}
            cy={50}
            r={RADIUS}
            stroke={trackColor}
            strokeWidth={5.5}
            fill="none"
          />

          {/* Bright sweeping arc */}
          <Circle
            cx={50}
            cy={50}
            r={RADIUS}
            stroke="url(#igRingArc)"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
            transform="rotate(-25 50 50)"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
