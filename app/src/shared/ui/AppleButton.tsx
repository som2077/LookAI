import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AppleButtonVariant = "glass" | "primary" | "tinted" | "circle";

export interface AppleButtonProps {
  label?: string;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  variant?: AppleButtonVariant;
  /** Diameter when `variant === "circle"` (default 40). */
  size?: number;
  /** Optional small blue notification dot (top-right, used on circle buttons). */
  badgeDot?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * Apple / Kimi-style dark glass pill & circle button.
 *
 * Properties derived from Kimi mobile UI:
 * - Surface fill: `#1C1C1C` (elevated charcoal over `#111111` canvas)
 * - Hairline rim: `rgba(255, 255, 255, 0.11)` 1px border
 * - Top specular sheen: subtle `rgba(255, 255, 255, 0.08 -> 0)` gradient
 * - Pill radius: `9999`
 * - Tactile Apple spring press feedback (`scale: 0.955`)
 */
export const AppleButton = React.memo(function AppleButton({
  label,
  icon,
  trailing,
  variant = "glass",
  size = 40,
  badgeDot = false,
  disabled = false,
  onPress,
  style,
  textStyle,
  accessibilityLabel,
}: AppleButtonProps) {
  const scale = useSharedValue(1);
  const pressedOpacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: pressedOpacity.value,
  }));

  const handlePressIn = useCallback(() => {
    if (disabled) return;
    scale.value = withSpring(0.955, { damping: 16, stiffness: 400 });
    pressedOpacity.value = withSpring(0.86, { damping: 16, stiffness: 400 });
  }, [disabled, scale, pressedOpacity]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 360 });
    pressedOpacity.value = withSpring(1, { damping: 14, stiffness: 360 });
  }, [scale, pressedOpacity]);

  const isCircle = variant === "circle";
  const isPrimary = variant === "primary";
  const isTinted = variant === "tinted";

  const surfaceStyle: ViewStyle = isCircle
    ? {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "#1C1C1C",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.11)",
        paddingHorizontal: 0,
        paddingVertical: 0,
      }
    : isPrimary
      ? {
          backgroundColor: "#EFF3F4",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.24)",
        }
      : isTinted
        ? {
            backgroundColor: "rgba(59, 130, 246, 0.16)",
            borderWidth: 1,
            borderColor: "rgba(59, 130, 246, 0.34)",
          }
        : {
            backgroundColor: "#1C1C1C",
            borderWidth: 1,
            borderColor: "rgba(255, 255, 255, 0.11)",
          };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      hitSlop={isCircle ? 8 : 4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={[
        styles.base,
        surfaceStyle,
        disabled && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      {/* Subtle Apple-style top glass specular highlight */}
      {!isPrimary && (
        <LinearGradient
          colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.0)"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          pointerEvents="none"
          style={StyleSheet.absoluteFillObject}
        />
      )}

      {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
      {label ? (
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            isPrimary && styles.labelPrimary,
            isTinted && styles.labelTinted,
            textStyle,
          ]}
        >
          {label}
        </Text>
      ) : null}
      {trailing ? <View style={styles.trailingSlot}>{trailing}</View> : null}

      {badgeDot ? <View style={styles.badgeDot} /> : null}
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9999,
    paddingHorizontal: 15,
    paddingVertical: 10,
    columnGap: 7,
    overflow: "hidden",
    position: "relative",
  },
  disabled: {
    opacity: 0.42,
  },
  iconSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  trailingSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: "#E7E9EA",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: -0.15,
  },
  labelPrimary: {
    color: "#0F1419",
    fontWeight: "600",
  },
  labelTinted: {
    color: "#60A5FA",
    fontWeight: "600",
  },
  badgeDot: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#3B82F6",
  },
});
