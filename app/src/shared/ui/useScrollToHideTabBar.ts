import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useUIStore } from "./ui-store";

interface UseScrollToHideTabBarOptions {
  enabled?: boolean;
}

const HIDE_SCROLL_THRESHOLD = 14;
const SHOW_SCROLL_THRESHOLD = 10;
const TOP_ALWAYS_VISIBLE_OFFSET = 20;

export function useScrollToHideTabBar(
  options: UseScrollToHideTabBarOptions = {},
) {
  const { enabled = true } = options;
  const setTabBarVisible = useUIStore((state) => state.setTabBarVisible);
  const lastOffsetY = useRef<number | null>(null);
  const accumulatedDelta = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      lastOffsetY.current = null;
      accumulatedDelta.current = 0;
      setTabBarVisible(true);
    }, [enabled, setTabBarVisible]),
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!enabled) return;

      const { contentOffset, contentSize, layoutMeasurement } =
        event.nativeEvent;
      const currentY = contentOffset.y;

      // Always keep the tab bar visible near the top (including iOS bounce)
      if (currentY <= TOP_ALWAYS_VISIBLE_OFFSET) {
        lastOffsetY.current = Math.max(0, currentY);
        accumulatedDelta.current = 0;
        if (!useUIStore.getState().isTabBarVisible) {
          setTabBarVisible(true);
        }
        return;
      }

      const hasDimensions =
        contentSize?.height > 0 && layoutMeasurement?.height > 0;
      if (hasDimensions) {
        const maxScrollableY = contentSize.height - layoutMeasurement.height;
        if (maxScrollableY <= 24) {
          lastOffsetY.current = currentY;
          return;
        }

        // Ignore bottom overscroll bounce so hitting the end doesn't pop the bar back up
        if (currentY >= maxScrollableY - 4) {
          lastOffsetY.current = Math.min(currentY, maxScrollableY);
          accumulatedDelta.current = 0;
          return;
        }
      }

      if (lastOffsetY.current === null) {
        lastOffsetY.current = currentY;
        return;
      }

      const deltaY = currentY - lastOffsetY.current;
      lastOffsetY.current = currentY;

      if (Math.abs(deltaY) < 0.5) return;

      if (
        (deltaY > 0 && accumulatedDelta.current < 0) ||
        (deltaY < 0 && accumulatedDelta.current > 0)
      ) {
        accumulatedDelta.current = 0;
      }

      accumulatedDelta.current += deltaY;

      const isCurrentlyVisible = useUIStore.getState().isTabBarVisible;

      if (accumulatedDelta.current >= HIDE_SCROLL_THRESHOLD) {
        accumulatedDelta.current = 0;
        if (isCurrentlyVisible) {
          setTabBarVisible(false);
        }
      } else if (accumulatedDelta.current <= -SHOW_SCROLL_THRESHOLD) {
        accumulatedDelta.current = 0;
        if (!isCurrentlyVisible) {
          setTabBarVisible(true);
        }
      }
    },
    [enabled, setTabBarVisible],
  );

  return { onScroll };
}
