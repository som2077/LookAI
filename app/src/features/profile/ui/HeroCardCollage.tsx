import MaskedView from "@react-native-masked-view/masked-view";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

const CARD_SIZE = 152;
const FALLBACK_GRADIENT: readonly [string, string] = ["#282B33", "#16181D"];

/**
 * Generates an SVG path for a true continuous-curvature superellipse squircle
 * following |x|^n + |y|^n = r^n (default exponent n = 4).
 */
export function generateSquirclePath(
  size: number,
  inset = 1,
  exponent = 4,
  steps = 96,
): string {
  const half = size / 2;
  const radius = half - inset;
  const power = 2 / exponent;
  const points: string[] = [];

  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const x = half + radius * Math.sign(cos) * Math.pow(Math.abs(cos), power);
    const y = half + radius * Math.sign(sin) * Math.pow(Math.abs(sin), power);
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return `${points.join(" ")} Z`;
}

const SQUIRCLE_CLIP_PATH = generateSquirclePath(CARD_SIZE, 1, 4, 96);
const SQUIRCLE_STROKE_PATH = generateSquirclePath(CARD_SIZE, 1.5, 4, 96);

const MOUNT_SPRING = {
  damping: 16,
  stiffness: 125,
  mass: 0.9,
};

const TACTILE_SPRING = {
  damping: 15,
  stiffness: 220,
  mass: 0.75,
};

const SNAP_SPRING = {
  damping: 13,
  stiffness: 140,
  mass: 0.85,
};

const isJestEnv = () =>
  typeof process !== "undefined" && Boolean(process.env?.JEST_WORKER_ID);

export interface HeroCardCollageProps {
  displayAvatar?: string;
  displayInitial: string;
  onEditProfile: () => void;
}

export function HeroCardCollage({
  displayAvatar,
  displayInitial,
  onEditProfile,
}: HeroCardCollageProps) {
  const [isActive, setIsActive] = useState(false);
  const jestEnv = isJestEnv();

  const groupY = useSharedValue(jestEnv ? 0 : 28);
  const groupOpacity = useSharedValue(jestEnv ? 1 : 0);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);

  const onEditProfileRef = useRef(onEditProfile);
  onEditProfileRef.current = onEditProfile;

  useEffect(() => {
    if (isJestEnv()) {
      groupY.value = 0;
      groupOpacity.value = 1;
      return;
    }

    groupY.value = withSpring(0, MOUNT_SPRING);
    groupOpacity.value = withTiming(1, { duration: 360 });

    return () => {
      cancelAnimation(groupY);
      cancelAnimation(groupOpacity);
      cancelAnimation(tx);
      cancelAnimation(ty);
      cancelAnimation(scale);
    };
  }, [groupOpacity, groupY, scale, tx, ty]);

  const liftCard = useRef(() => {
    setIsActive(true);

    if (isJestEnv()) {
      scale.value = 1.08;
      ty.value = -8;
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    scale.value = withSpring(1.08, TACTILE_SPRING);
    ty.value = withSpring(-8, TACTILE_SPRING);
  }).current;

  const snapBack = useRef((isQuickTap: boolean) => {
    setIsActive(false);

    if (isJestEnv()) {
      tx.value = 0;
      ty.value = 0;
      scale.value = 1;
    } else {
      tx.value = withSpring(0, SNAP_SPRING);
      ty.value = withSpring(0, SNAP_SPRING);
      scale.value = withSpring(1, SNAP_SPRING);
    }

    if (isQuickTap) {
      onEditProfileRef.current();
    }
  }).current;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          liftCard();
        },
        onPanResponderMove: (_, gesture) => {
          tx.value = gesture.dx;
          ty.value = -8 + gesture.dy;
        },
        onPanResponderRelease: (_, gesture) => {
          const isQuickTap =
            Math.abs(gesture.dx) < 6 && Math.abs(gesture.dy) < 6;
          snapBack(isQuickTap);
        },
        onPanResponderTerminate: () => {
          snapBack(false);
        },
      }),
    [liftCard, snapBack, tx, ty],
  );

  const groupAnimatedStyle = useAnimatedStyle(() => ({
    opacity: groupOpacity.value,
    transform: [{ translateY: groupY.value }],
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  const webPointerProps = {
    onPointerEnter: () => liftCard(),
    onPointerLeave: () => snapBack(false),
  } as Record<string, unknown>;

  const cardInner = displayAvatar ? (
    <Image source={{ uri: displayAvatar }} style={styles.cardFill} />
  ) : (
    <LinearGradient
      colors={[FALLBACK_GRADIENT[0], FALLBACK_GRADIENT[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.cardPlaceholder}
    >
      <Text style={styles.initialText}>{displayInitial}</Text>
    </LinearGradient>
  );

  return (
    <Animated.View style={[styles.collageWrap, groupAnimatedStyle]}>
      <Animated.View
        {...panResponder.panHandlers}
        {...webPointerProps}
        accessibilityLabel="Edit profile photo"
        style={[
          styles.cardOuter,
          {
            zIndex: isActive ? 50 : 5,
            elevation: Platform.OS === "ios" ? (isActive ? 20 : 10) : 0,
          },
          cardAnimatedStyle,
        ]}
      >
        {Platform.OS === "web" ? (
          <View style={styles.webSquircleFallback}>
            <View style={styles.cardBackdrop}>{cardInner}</View>
          </View>
        ) : (
          <MaskedView
            style={styles.cardFill}
            maskElement={
              <View style={styles.maskContainer}>
                <Svg width={CARD_SIZE} height={CARD_SIZE}>
                  <Path d={SQUIRCLE_CLIP_PATH} fill="#000000" />
                </Svg>
              </View>
            }
          >
            <View style={styles.cardBackdrop}>{cardInner}</View>
          </MaskedView>
        )}

        {/* Precision SVG squircle border matching |x|^4 + |y|^4 = r^4 curvature */}
        <Svg
          width={CARD_SIZE}
          height={CARD_SIZE}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        >
          <Path
            d={SQUIRCLE_STROKE_PATH}
            fill="none"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth={2}
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  collageWrap: {
    width: "100%",
    height: 172,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  cardOuter: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    backgroundColor: "transparent",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
  },
  webSquircleFallback: {
    width: "100%",
    height: "100%",
    borderRadius: Math.round(CARD_SIZE * 0.28),
    borderCurve: "continuous",
    overflow: "hidden",
  },
  maskContainer: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    backgroundColor: "transparent",
  },
  cardBackdrop: {
    flex: 1,
    backgroundColor: "#181B20",
  },
  cardFill: {
    width: "100%",
    height: "100%",
  },
  cardPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  initialText: {
    fontSize: 42,
    fontWeight: "700",
    color: "#E7E9EA",
  },
});
