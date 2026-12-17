import { IconArrowLeft } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared sub-screen header matching `design.md` §8.2:
 * - Left-aligned 23px Tabler `IconArrowLeft`
 * - Left-aligned 19px `Inter_700Bold` title
 * - Hairline bottom rule (`rgba(255, 255, 255, 0.14)`)
 * - Pure `#000000` background (no Android `dimezisBlurView` on Stack routes)
 */
export const ScreenHeader = React.memo(function ScreenHeader({
  title,
  onBack,
  rightElement,
  style,
}: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.bar}>
        <Pressable
          onPress={onBack ?? (() => router.back())}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.backBtn}
        >
          <IconArrowLeft size={23} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {rightElement ? <View style={styles.right}>{rightElement}</View> : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#000000",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.14)",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    paddingRight: 16,
    paddingVertical: 2,
  },
  title: {
    flex: 1,
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  right: {
    marginLeft: 12,
    flexDirection: "row",
    alignItems: "center",
  },
});
