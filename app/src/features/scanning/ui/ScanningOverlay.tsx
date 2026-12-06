import { useAnalysisCompleteNotification } from "@/shared/notifications/notification-service";
import React, { useEffect, useRef } from "react";
import { Modal, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface ScanningOverlayProps {
  visible: boolean;
  onComplete: () => void;
}

export function ScanningOverlay({ visible, onComplete }: ScanningOverlayProps) {
  const spin = useSharedValue(0);
  const notifyComplete = useAnalysisCompleteNotification();
  const notifyRef = useRef(notifyComplete);
  notifyRef.current = notifyComplete;

  useEffect(() => {
    if (!visible) return;
    spin.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.linear }),
      -1,
      false,
    );

    // Two staged timeouts. Both must live in the effect's scope so the
    // cleanup below can clear BOTH — otherwise the inner one outlives the
    // component and calls onComplete() on an unmounted overlay.
    const outer = setTimeout(() => {
      notifyRef.current();
    }, 4000);
    const inner = setTimeout(() => {
      onComplete();
    }, 4600);
    return () => {
      clearTimeout(outer);
      clearTimeout(inner);
    };
  }, [visible, spin, onComplete]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-black/75 items-center justify-center">
        {/* Elevated Dark Glass Card */}
        <View className="bg-[#16181C] border border-[#2F3336] w-[88%] rounded-[48px] px-6 py-10 pb-12 shadow-sm">
          <View className="mb-8 pl-2">
            <Text className="text-[26px] font-extrabold text-white tracking-tight">
              Scanning your item...
            </Text>
            <Text className="text-[15px] text-[#8B98A5] font-medium mt-1">
              Based on your selections
            </Text>
          </View>

          <View className="items-center py-6">
            <View className="relative w-32 h-32 mb-8">
              <View className="absolute inset-0 border-[6px] border-[#2F3336] rounded-full" />
              <Animated.View style={spinStyle} className="absolute inset-0">
                <View
                  className="w-full h-full border-[6px] border-transparent rounded-full"
                  style={{
                    borderTopColor: "#EFF3F4",
                    borderRightColor: "#EFF3F4",
                  }}
                />
              </Animated.View>
            </View>

            <Text className="text-[24px] font-bold text-white mb-4">
              AI is styling you
            </Text>

            <View className="items-center mb-8">
              <Text className="text-[14px] text-[#8B98A5] font-medium">
                Scanning 2 cloths
              </Text>
              <Text className="text-[14px] text-[#8B98A5] font-medium">
                for the best item/s
              </Text>
            </View>

            <View className="flex-row items-center justify-center flex-wrap gap-2.5 px-2">
              {["Happy mood", "Office", "Sunny"].map((chip) => (
                <View
                  key={chip}
                  className="bg-[#202327] border border-[#2F3336] px-5 py-2.5 rounded-full"
                >
                  <Text className="text-[#E7E9EA] text-[11px] font-semibold">
                    {chip}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View className="mt-10 items-center">
            <Text className="text-[#71767B] font-medium text-[15px]">
              This takes just a moment...
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}
