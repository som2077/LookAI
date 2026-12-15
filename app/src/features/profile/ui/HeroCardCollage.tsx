import MaskedView from "@react-native-masked-view/masked-view";
import {
  IconBookmark,
  IconCamera,
  IconHanger,
  IconSparkles,
} from "@tabler/icons-react-native";
import * as Haptics from "expo-haptics";
import { Image as ExpoImage } from "expo-image";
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

export interface FannedCardConfig {
  id: string;
  slot: number;
  x: number;
  y: number;
  rotate: number;
  zIndex: number;
  isCenter?: boolean;
}

export const FANNED_STACK_CARDS: FannedCardConfig[] = [
  { id: "outer-left", slot: 0, x: -102, y: 16, rotate: -19, zIndex: 1 },
  { id: "inner-left", slot: 1, x: -52, y: 4, rotate: -12, zIndex: 3 },
  { id: "center", slot: 2, x: 0, y: -14, rotate: 0, zIndex: 5, isCenter: true },
  { id: "inner-right", slot: 3, x: 52, y: 4, rotate: 12, zIndex: 3 },
  { id: "outer-right", slot: 4, x: 102, y: 16, rotate: 19, zIndex: 2 },
];

const FALLBACK_GRADIENTS: readonly [string, string][] = [
  ["#232732", "#13151B"],
  ["#27252B", "#141418"],
  ["#282B33", "#16181D"],
  ["#2A2522", "#151314"],
  ["#22292E", "#121518"],
];

const CARD_SIZE = 152;
const SHUFFLE_INTERVAL_MS = 3000;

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

const SHUFFLE_SPRING = {
  damping: 20,
  stiffness: 52,
  mass: 1.25,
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

function renderFallbackContent(cardIndex: number, displayInitial: string) {
  const colors = FALLBACK_GRADIENTS[cardIndex % FALLBACK_GRADIENTS.length];
  let icon: React.ReactNode;

  switch (cardIndex) {
    case 0:
      icon = <IconSparkles size={24} color="#6E7681" strokeWidth={1.6} />;
      break;
    case 1:
      icon = <IconHanger size={26} color="#6E7681" strokeWidth={1.6} />;
      break;
    case 2:
      icon = <Text style={styles.initialText}>{displayInitial}</Text>;
      break;
    case 3:
      icon = <IconBookmark size={24} color="#6E7681" strokeWidth={1.6} />;
      break;
    default:
      icon = <IconCamera size={24} color="#6E7681" strokeWidth={1.6} />;
      break;
  }

  return (
    <LinearGradient
      colors={[colors[0], colors[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.cardPlaceholder}
    >
      {icon}
    </LinearGradient>
  );
}

interface DraggableFannedCardProps {
  cardIndex: number;
  pose: FannedCardConfig;
  imageUri?: string;
  displayInitial: string;
  isPortrait: boolean;
  isTop: boolean;
  onActivate: (cardIndex: number) => void;
  onDeactivate: (cardIndex: number) => void;
  onPressPortrait?: () => void;
}

function DraggableFannedCard({
  cardIndex,
  pose,
  imageUri,
  displayInitial,
  isPortrait,
  isTop,
  onActivate,
  onDeactivate,
  onPressPortrait,
}: DraggableFannedCardProps) {
  const tx = useSharedValue(pose.x);
  const ty = useSharedValue(pose.y);
  const rot = useSharedValue(pose.rotate);
  const scale = useSharedValue(1);

  const hasMountedRef = useRef(false);
  const poseRef = useRef(pose);
  poseRef.current = pose;

  const isTopRef = useRef(isTop);
  isTopRef.current = isTop;

  const callbacksRef = useRef({
    onActivate,
    onDeactivate,
    onPressPortrait,
  });
  callbacksRef.current = { onActivate, onDeactivate, onPressPortrait };

  useEffect(() => {
    if (isTopRef.current) return;

    if (!hasMountedRef.current || isJestEnv()) {
      hasMountedRef.current = true;
      tx.value = pose.x;
      ty.value = pose.y;
      rot.value = pose.rotate;
      scale.value = 1;
      return;
    }

    // Slow, fluid glide when cards shuffle positions
    tx.value = withSpring(pose.x, SHUFFLE_SPRING);
    ty.value = withSpring(pose.y, SHUFFLE_SPRING);
    rot.value = withSpring(pose.rotate, SHUFFLE_SPRING);
    scale.value = withSpring(1, SHUFFLE_SPRING);
  }, [pose.x, pose.y, pose.rotate, rot, scale, tx, ty]);

  useEffect(() => {
    return () => {
      cancelAnimation(tx);
      cancelAnimation(ty);
      cancelAnimation(rot);
      cancelAnimation(scale);
    };
  }, [rot, scale, tx, ty]);

  const liftCard = useRef(() => {
    const currentPose = poseRef.current;
    callbacksRef.current.onActivate(cardIndex);

    if (isJestEnv()) {
      scale.value = 1.15;
      rot.value = 0;
      ty.value = currentPose.y - 14;
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    scale.value = withSpring(1.15, TACTILE_SPRING);
    rot.value = withSpring(0, TACTILE_SPRING);
    ty.value = withSpring(currentPose.y - 14, TACTILE_SPRING);
  }).current;

  const snapBack = useRef((isQuickTap: boolean) => {
    const currentPose = poseRef.current;
    callbacksRef.current.onDeactivate(cardIndex);

    if (isJestEnv()) {
      tx.value = currentPose.x;
      ty.value = currentPose.y;
      rot.value = currentPose.rotate;
      scale.value = 1;
    } else {
      tx.value = withSpring(currentPose.x, SNAP_SPRING);
      ty.value = withSpring(currentPose.y, SNAP_SPRING);
      rot.value = withSpring(currentPose.rotate, SNAP_SPRING);
      scale.value = withSpring(1, SNAP_SPRING);
    }

    if (isQuickTap && isPortrait && callbacksRef.current.onPressPortrait) {
      callbacksRef.current.onPressPortrait();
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
          const currentPose = poseRef.current;
          tx.value = currentPose.x + gesture.dx;
          ty.value = currentPose.y - 14 + gesture.dy;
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

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${rot.value}deg` },
      { scale: scale.value },
    ],
  }));

  const webPointerProps = {
    onPointerEnter: () => liftCard(),
    onPointerLeave: () => snapBack(false),
  } as Record<string, unknown>;

  const cardInner = imageUri ? (
    isPortrait ? (
      <Image source={{ uri: imageUri }} style={styles.cardFill} />
    ) : (
      <ExpoImage
        source={{ uri: imageUri }}
        style={styles.cardFill}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    )
  ) : (
    renderFallbackContent(cardIndex, displayInitial)
  );

  const strokeColor = pose.isCenter
    ? "rgba(255, 255, 255, 0.28)"
    : "rgba(255, 255, 255, 0.16)";
  const strokeWidth = pose.isCenter ? 2 : 1.5;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      {...webPointerProps}
      accessibilityLabel={
        isPortrait ? "Edit profile photo" : `Showcase card ${cardIndex + 1}`
      }
      style={[
        styles.cardOuter,
        {
          zIndex: isTop ? 50 : pose.zIndex,
          elevation: Platform.OS === "ios" ? isTop ? 20 : pose.zIndex * 2 : 0,
        },
        animatedStyle,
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
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      </Svg>
    </Animated.View>
  );
}

export interface HeroCardCollageProps {
  displayAvatar?: string;
  displayInitial: string;
  showcaseImages: string[];
  onEditProfile: () => void;
}

export function HeroCardCollage({
  displayAvatar,
  displayInitial,
  showcaseImages,
  onEditProfile,
}: HeroCardCollageProps) {
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const jestEnv = isJestEnv();
  const groupY = useSharedValue(jestEnv ? 0 : 42);
  const groupOpacity = useSharedValue(jestEnv ? 1 : 0);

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
    };
  }, [groupOpacity, groupY]);

  // Slowly shuffle cards among the 5 fanned slots when user isn't dragging one
  useEffect(() => {
    if (isJestEnv() || activeCardIndex !== null) {
      return;
    }

    const timer = setInterval(() => {
      setShuffleOffset((prev) => (prev + 1) % FANNED_STACK_CARDS.length);
    }, SHUFFLE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [activeCardIndex]);

  const groupAnimatedStyle = useAnimatedStyle(() => ({
    opacity: groupOpacity.value,
    transform: [{ translateY: groupY.value }],
  }));

  // Fixed card identities (portrait card starts at center slot 2)
  const cardImages: (string | undefined)[] = [
    showcaseImages[0],
    showcaseImages[1],
    displayAvatar,
    showcaseImages[2],
    showcaseImages[3],
  ];

  return (
    <Animated.View style={[styles.collageWrap, groupAnimatedStyle]}>
      {cardImages.map((imageUri, cardIndex) => {
        const targetSlot =
          (cardIndex + shuffleOffset) % FANNED_STACK_CARDS.length;
        const pose = FANNED_STACK_CARDS[targetSlot];

        return (
          <DraggableFannedCard
            key={cardIndex}
            cardIndex={cardIndex}
            pose={pose}
            imageUri={imageUri}
            displayInitial={displayInitial}
            isPortrait={cardIndex === 2}
            isTop={activeCardIndex === cardIndex}
            onActivate={setActiveCardIndex}
            onDeactivate={(idx) =>
              setActiveCardIndex((prev) => (prev === idx ? null : prev))
            }
            onPressPortrait={onEditProfile}
          />
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  collageWrap: {
    width: "100%",
    height: 214,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  cardOuter: {
    position: "absolute",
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
