import {
  IconBookmark,
  IconCalendar,
  IconCamera,
  IconHanger,
  IconLayoutGrid,
  IconSparkles,
} from "@tabler/icons-react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableHighlight,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface AddSheetOption {
  id: string;
  title: string;
  route: string;
  badge?: string;
}

export const PROFILE_ADD_OPTIONS: AddSheetOption[] = [
  {
    id: "add-clothes",
    title: "Add Clothes",
    route: "/(root)/add-clothes",
  },
  {
    id: "batch-scan",
    title: "Batch Scan",
    route: "/(root)/add-clothes/batch-scan",
    badge: "New",
  },
  {
    id: "create-outfit",
    title: "Create Outfit",
    route: "/(root)/create-outfit",
  },
  {
    id: "log-outfit",
    title: "Log Daily Outfit",
    route: "/(root)/log-outfit/camera",
  },
  {
    id: "plan-outfit",
    title: "Plan Outfit",
    route: "/(root)/plan-outfit",
  },
  {
    id: "virtual-try-on",
    title: "Virtual Try-On",
    route: "/(root)/outfit",
  },
];

const SCREEN_HEIGHT = Dimensions.get("window").height;
const DISMISS_DRAG_THRESHOLD = 80;
const DISMISS_VELOCITY_THRESHOLD = 0.55;

const isJestEnv = () =>
  typeof process !== "undefined" && Boolean(process.env?.JEST_WORKER_ID);

function renderOptionIcon(id: string) {
  const props = { size: 23, color: "#F3F4F6", strokeWidth: 1.75 };

  switch (id) {
    case "add-clothes":
      return <IconHanger {...props} />;
    case "batch-scan":
      return <IconCamera {...props} />;
    case "create-outfit":
      return <IconLayoutGrid {...props} />;
    case "log-outfit":
      return <IconBookmark {...props} />;
    case "plan-outfit":
      return <IconCalendar {...props} />;
    default:
      return <IconSparkles {...props} />;
  }
}

export interface AddOptionsBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectRoute: (route: string) => void;
  title?: string;
  maxHeightRatio?: number;
  blurIntensity?: number;
  enableSwipeToDismiss?: boolean;
  enableHaptics?: boolean;
}

export function AddOptionsBottomSheet({
  visible,
  onClose,
  onSelectRoute,
  title = "Create",
  maxHeightRatio = 0.84,
  blurIntensity = Platform.OS === "ios" ? 85 : 36,
  enableSwipeToDismiss = true,
  enableHaptics = true,
}: AddOptionsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(visible);
  const slideY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const isDismissingRef = useRef(false);
  const scrollOffsetRef = useRef(0);

  const triggerHaptic = useCallback(() => {
    if (enableHaptics && !isJestEnv()) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [enableHaptics]);

  const dismissWithAnimation = useCallback(() => {
    if (isDismissingRef.current) return;
    isDismissingRef.current = true;

    if (isJestEnv()) {
      slideY.setValue(SCREEN_HEIGHT);
      backdropOpacity.setValue(0);
      setRendered(false);
      isDismissingRef.current = false;
      onClose();
      return;
    }

    Animated.parallel([
      Animated.timing(slideY, {
        toValue: SCREEN_HEIGHT,
        duration: 210,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      isDismissingRef.current = false;
      if (finished) {
        setRendered(false);
        onClose();
      }
    });
  }, [backdropOpacity, onClose, slideY]);

  useEffect(() => {
    if (isJestEnv()) {
      setRendered(visible);
      slideY.setValue(visible ? 0 : SCREEN_HEIGHT);
      backdropOpacity.setValue(visible ? 1 : 0);
      return;
    }

    if (visible) {
      isDismissingRef.current = false;
      setRendered(true);
      slideY.setValue(SCREEN_HEIGHT);
      backdropOpacity.setValue(0);
      triggerHaptic();

      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          damping: 26,
          stiffness: 320,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered && !isDismissingRef.current) {
      Animated.parallel([
        Animated.timing(slideY, {
          toValue: SCREEN_HEIGHT,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [backdropOpacity, rendered, slideY, triggerHaptic, visible]);

  const snapSheetBack = useCallback(() => {
    Animated.parallel([
      Animated.spring(slideY, {
        toValue: 0,
        damping: 26,
        stiffness: 340,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, slideY]);

  const buildDragPanResponder = useCallback(
    (claimOnStart: boolean) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () =>
          claimOnStart && enableSwipeToDismiss,
        onStartShouldSetPanResponderCapture: () =>
          claimOnStart && enableSwipeToDismiss,
        onMoveShouldSetPanResponder: (_, gesture) =>
          enableSwipeToDismiss &&
          Math.abs(gesture.dy) > 4 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx) &&
          (claimOnStart || (gesture.dy > 0 && scrollOffsetRef.current <= 0)),
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          !claimOnStart &&
          enableSwipeToDismiss &&
          gesture.dy > 8 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx) &&
          scrollOffsetRef.current <= 0,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gesture) => {
          if (!enableSwipeToDismiss) return;
          if (gesture.dy >= 0) {
            slideY.setValue(gesture.dy);
            const progress = Math.max(0, 1 - gesture.dy / 300);
            backdropOpacity.setValue(progress);
          } else {
            // Rubber-band resistance when pulling above resting height
            const resisted = -Math.pow(Math.abs(gesture.dy), 0.72) * 0.45;
            slideY.setValue(resisted);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (!enableSwipeToDismiss) return;
          if (
            gesture.dy > DISMISS_DRAG_THRESHOLD ||
            gesture.vy > DISMISS_VELOCITY_THRESHOLD
          ) {
            triggerHaptic();
            dismissWithAnimation();
          } else {
            snapSheetBack();
          }
        },
        onPanResponderTerminate: () => {
          snapSheetBack();
        },
      }),
    [
      backdropOpacity,
      dismissWithAnimation,
      enableSwipeToDismiss,
      slideY,
      snapSheetBack,
      triggerHaptic,
    ],
  );

  // Grabbing anywhere on the handle bar or "Create" title immediately drags the sheet
  const handlePanResponder = useMemo(
    () => buildDragPanResponder(true),
    [buildDragPanResponder],
  );

  // Swiping downward over the list body when scrolled to top also drags to dismiss
  const bodyPanResponder = useMemo(
    () => buildDragPanResponder(false),
    [buildDragPanResponder],
  );

  const handleSelect = (route: string) => {
    triggerHaptic();
    onClose();
    setTimeout(() => {
      onSelectRoute(route);
    }, isJestEnv() ? 0 : 180);
  };

  if (!rendered) return null;

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismissWithAnimation}
    >
      <View style={styles.root}>
        {/* Synced Blurred Scrim */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, { opacity: backdropOpacity }]}
        >
          <BlurView
            intensity={Platform.OS === "ios" ? 24 : 14}
            tint="dark"
            blurReductionFactor={Platform.OS === "android" ? 2 : 1}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFillObject}
          />
          <Pressable
            onPress={dismissWithAnimation}
            accessibilityRole="button"
            accessibilityLabel="Close add menu"
            style={styles.scrim}
          />
        </Animated.View>

        {/* Social-Media-Grade Frosted Black Blurry Bottom Sheet */}
        <Animated.View
          accessibilityViewIsModal
          {...bodyPanResponder.panHandlers}
          style={[
            styles.sheet,
            {
              maxHeight: Math.round(SCREEN_HEIGHT * maxHeightRatio),
              paddingBottom: Math.max(insets.bottom + 10, 20),
              transform: [{ translateY: slideY }],
            },
          ]}
        >
          {/* Deep Black Blurry Glass Surface */}
          <BlurView
            intensity={blurIntensity}
            tint="dark"
            blurReductionFactor={Platform.OS === "android" ? 2 : 1}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFillObject}
          />
          <View pointerEvents="none" style={styles.sheetDarkTint} />

          {/* Subtle Glossy Top Highlight */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              "rgba(255, 255, 255, 0.04)",
              "rgba(0, 0, 0, 0)",
            ]}
            locations={[0, 0.25]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Dedicated Handle Zone (Grabber Pill + "Create" Header) */}
          <View
            accessibilityLabel="Drag down to close"
            {...handlePanResponder.panHandlers}
          >
            <View style={styles.grabberRow}>
              <View style={styles.grabber} />
            </View>

            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
            </View>
          </View>

          {/* Clean Scroll-Safe Full-Width Row List */}
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            contentContainerStyle={styles.list}
          >
            {PROFILE_ADD_OPTIONS.map((option, idx) => (
              <View key={option.id}>
                <TouchableHighlight
                  onPress={() => handleSelect(option.route)}
                  underlayColor="rgba(255, 255, 255, 0.08)"
                  accessibilityRole="button"
                  accessibilityLabel={option.title}
                  style={styles.rowTouchable}
                >
                  <View style={styles.rowInner}>
                    <View style={styles.iconSlot}>
                      {renderOptionIcon(option.id)}
                    </View>

                    <Text style={styles.rowTitle}>{option.title}</Text>

                    {option.badge ? (
                      <View style={styles.newPill}>
                        <Text style={styles.newPillText}>{option.badge}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableHighlight>

                {idx < PROFILE_ADD_OPTIONS.length - 1 ? (
                  <View style={styles.rowDivider} />
                ) : null}
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.56)",
  },
  sheet: {
    width: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.88)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.85,
    shadowRadius: 24,
    elevation: 24,
  },
  sheetDarkTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.84)",
  },
  grabberRow: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.32)",
  },
  header: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  title: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  list: {
    paddingTop: 4,
    paddingBottom: 4,
  },
  rowTouchable: {
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  rowInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  iconSlot: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "#F9FAFB",
    letterSpacing: -0.1,
  },
  newPill: {
    backgroundColor: "#4F5BF5",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  newPillText: {
    fontSize: 11.5,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
  },
  rowDivider: {
    marginLeft: 64,
    marginRight: 16,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
  },
});
