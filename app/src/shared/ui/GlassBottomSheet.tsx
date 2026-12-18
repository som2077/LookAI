import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
} from "@gorhom/bottom-sheet";
import { IconX } from "@tabler/icons-react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height: INITIAL_SCREEN_HEIGHT } = Dimensions.get("window");

export interface GlassBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  showCloseButton?: boolean;
  footer?: React.ReactNode;
  maxHeightRatio?: number;
  keyboardAvoiding?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  surface?: "glass" | "solid";
  children: React.ReactNode;
}

/**
 * Shared frosted-glass surface layer used by both modal-based sheets and
 * @gorhom/bottom-sheet backgrounds so every sheet shares the same dark blur,
 * luminous top rim, and specular gradient.
 */
export function GlassSheetSurface({
  style,
  borderRadius = 28,
}: {
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFillObject,
        {
          borderTopLeftRadius: borderRadius,
          borderTopRightRadius: borderRadius,
          overflow: "hidden",
          backgroundColor: "rgba(18, 20, 26, 0.72)",
          borderTopWidth: 1,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderColor: "rgba(255, 255, 255, 0.18)",
        },
        style,
      ]}
    >
      <BlurView
        intensity={Platform.OS === "ios" ? 80 : 34}
        tint={Platform.OS === "ios" ? "systemChromeMaterialDark" : "dark"}
        blurReductionFactor={Platform.OS === "android" ? 2 : 1}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFillObject}
      />
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: "rgba(14, 16, 22, 0.56)" },
        ]}
      />
      <LinearGradient
        colors={[
          "rgba(255, 255, 255, 0.12)",
          "rgba(255, 255, 255, 0.03)",
          "transparent",
        ]}
        locations={[0, 0.25, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
}

/**
 * Drop-in `backgroundComponent` for @gorhom/bottom-sheet instances.
 */
export function GlassSheetBackground({ style }: BottomSheetBackgroundProps) {
  return <GlassSheetSurface style={style} borderRadius={28} />;
}

/**
 * Drop-in `backdropComponent` for @gorhom/bottom-sheet instances with subtle blur.
 */
export function renderGlassBackdrop(
  props: BottomSheetBackdropProps,
  appearsOnIndex = 0,
  disappearsOnIndex = -1,
) {
  return (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={appearsOnIndex}
      disappearsOnIndex={disappearsOnIndex}
      opacity={0.62}
      pressBehavior="close"
    >
      <BlurView
        intensity={Platform.OS === "ios" ? 26 : 14}
        tint="dark"
        blurReductionFactor={Platform.OS === "android" ? 2 : 1}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFillObject}
      />
    </BottomSheetBackdrop>
  );
}

/**
 * Industry-standard frosted glass bottom sheet:
 * - Keeps modal mounted until exit slide + fade completes
 * - Spring entrance & velocity/distance swipe-to-dismiss with rubber-band resistance
 * - Blurred backdrop synced to drag progress
 * - Accessible grabber, structured header with close button, sticky safe-area footer
 */
export function GlassBottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  headerRight,
  showCloseButton = true,
  footer,
  maxHeightRatio = 0.86,
  keyboardAvoiding = false,
  contentStyle,
  surface = "glass",
  children,
}: GlassBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(visible);

  const translateY = useRef(new Animated.Value(INITIAL_SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const isDismissingRef = useRef(false);

  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  useEffect(() => {
    if (visible) {
      isDismissingRef.current = false;
      setRendered(true);
      translateY.setValue(INITIAL_SCREEN_HEIGHT);
      backdropOpacity.setValue(0);
      triggerHaptic();

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 26,
          stiffness: 280,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: INITIAL_SCREEN_HEIGHT,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRendered(false);
        }
      });
    }
  }, [visible, rendered, translateY, backdropOpacity, triggerHaptic]);

  const dismissWithAnimation = useCallback(() => {
    if (isDismissingRef.current) return;
    isDismissingRef.current = true;
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: INITIAL_SCREEN_HEIGHT,
        duration: 210,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 190,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setRendered(false);
      onClose();
    });
  }, [translateY, backdropOpacity, onClose]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => {
          if (g.dy >= 0) {
            translateY.setValue(g.dy);
            const progress = Math.max(
              0.15,
              1 - g.dy / (INITIAL_SCREEN_HEIGHT * 0.45),
            );
            backdropOpacity.setValue(progress);
          } else {
            // Subtle rubber-band stretch when pulling slightly upward
            translateY.setValue(Math.max(-18, g.dy * 0.14));
          }
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 90 || g.vy > 0.45) {
            triggerHaptic();
            dismissWithAnimation();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 24,
                stiffness: 300,
                useNativeDriver: true,
              }),
              Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 160,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [translateY, backdropOpacity, dismissWithAnimation, triggerHaptic],
  );

  if (!rendered) return null;

  const bottomPadding = Math.max(insets.bottom, 16);
  const maxHeight = Math.round(INITIAL_SCREEN_HEIGHT * maxHeightRatio);

  const sheetBody = (
    <View style={styles.root} pointerEvents="box-none">
      {/* Blurred Scrim Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, { opacity: backdropOpacity }]}
      >
        <BlurView
          intensity={Platform.OS === "ios" ? 32 : 18}
          tint="dark"
          blurReductionFactor={Platform.OS === "android" ? 2 : 1}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.scrimOverlay} pointerEvents="none" />
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={dismissWithAnimation}
          accessibilityRole="button"
          accessibilityLabel="Close bottom sheet"
        />
      </Animated.View>

      {/* Frosted Glass Sheet */}
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheetContainer,
          {
            maxHeight,
            transform: [{ translateY }],
          },
          contentStyle,
        ]}
      >
        {surface === "glass" ? (
          <GlassSheetSurface borderRadius={28} />
        ) : (
          <View pointerEvents="none" style={styles.solidSurface} />
        )}

        {/* Drag Handle + Header */}
        <View {...panResponder.panHandlers}>
          <View style={styles.grabberRow}>
            <View style={styles.grabberPill} />
          </View>

          {(title || showCloseButton || headerRight) && (
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                {title ? (
                  <Text numberOfLines={1} style={styles.headerTitle}>
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text numberOfLines={1} style={styles.headerSubtitle}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <View style={styles.headerRight}>
                {headerRight}
                {showCloseButton && (
                  <Pressable
                    onPress={dismissWithAnimation}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss"
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.closeButton,
                      pressed && { opacity: 0.72, transform: [{ scale: 0.94 }] },
                    ]}
                  >
                    <IconX size={16} color="#E7E9EA" strokeWidth={2.2} />
                  </Pressable>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Sheet Body */}
        <View style={styles.bodyWrap}>{children}</View>

        {/* Sticky Footer */}
        {footer ? (
          <View style={[styles.footerWrap, { paddingBottom: bottomPadding }]}>
            {footer}
          </View>
        ) : (
          <View style={{ height: bottomPadding }} />
        )}
      </Animated.View>
    </View>
  );

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismissWithAnimation}
    >
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flexOne}
        >
          {sheetBody}
        </KeyboardAvoidingView>
      ) : (
        sheetBody
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrimOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.52)",
  },
  sheetContainer: {
    width: "100%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 20,
  },
  solidSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#17191D",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: "#343840",
  },
  grabberRow: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 8,
  },
  grabberPill: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.28)",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.10)",
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#8B98A5",
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.09)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  bodyWrap: {
    flexShrink: 1,
  },
  footerWrap: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.10)",
    backgroundColor: "rgba(12, 14, 18, 0.35)",
  },
});
