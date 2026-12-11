/**
 * PromptInput — Clean modern AI card matching Screenshot:
 * White rounded card, multiline input with "Ask’s everything" placeholder,
 * and solid black circular Send button on the bottom-right.
 */
import {
  IconArrowUp,
  IconPlayerStopFilled,
  IconPlus,
  IconWaveSine,
} from "@tabler/icons-react-native";
import React, { useCallback, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { colors, FONT_FAMILY, space } from "./theme";

const MAX_LINES = 5;
const LINE_HEIGHT = 22;
const MIN_INPUT_HEIGHT = 24;

export interface PromptInputProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  isStreaming?: boolean;
  /** Rendered in the left tools slot (above the card). */
  tools?: React.ReactNode;
  /** Optional handler for the left '+' attachment button. */
  onPressPlus?: () => void;
  placeholder?: string;
  style?: ViewStyle;
  /** Max characters; default 2000. */
  maxLength?: number;
}

export function PromptInput({
  value,
  onChange,
  onSubmit,
  isStreaming = false,
  tools,
  onPressPlus,
  placeholder = "Ask me. Style me.",
  style,
  maxLength = 2000,
}: PromptInputProps) {
  const [contentHeight, setContentHeight] = useState(MIN_INPUT_HEIGHT);
  const inputRef = useRef<TextInput>(null);

  const handleContentSizeChange = useCallback(
    (e: { nativeEvent: { contentSize: { height: number; width: number } } }) => {
      const next = Math.min(
        e.nativeEvent.contentSize.height,
        MAX_LINES * LINE_HEIGHT,
      );
      setContentHeight(Math.max(MIN_INPUT_HEIGHT, next));
    },
    [],
  );

  const canSubmit = value.trim().length > 0 && !isStreaming;

  const handleSubmitPress = useCallback(() => {
    if (isStreaming) {
      onSubmit();
      return;
    }
    if (canSubmit) {
      Keyboard.dismiss();
      onSubmit();
    }
  }, [isStreaming, canSubmit, onSubmit]);

  return (
    <View style={[styles.outer, style]}>
      {tools ? <View style={styles.tools}>{tools}</View> : null}
      <View style={styles.card}>
        <Pressable
          onPress={onPressPlus}
          hitSlop={8}
          style={({ pressed }) => [styles.plusBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Add context"
        >
          <IconPlus size={20} color="#E7E9EA" strokeWidth={2} />
        </Pressable>

        {/* Multiline Text Input */}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#71767B"
          multiline
          maxLength={maxLength}
          onContentSizeChange={handleContentSizeChange}
          onSubmitEditing={() => {
            if (canSubmit) {
              Keyboard.dismiss();
              onSubmit();
            }
          }}
          blurOnSubmit={false}
          scrollEnabled
          autoCapitalize="none"
          autoCorrect={false}
          textAlignVertical="center"
          style={[
            styles.input,
            { height: Math.max(MIN_INPUT_HEIGHT, contentHeight) },
          ]}
        />

        {/* Right Action Button (Send / Stop / Voice-style idle) */}
        <Pressable
          onPress={handleSubmitPress}
          disabled={!canSubmit && !isStreaming}
          hitSlop={10}
          style={({ pressed }) => [
            styles.sendBtn,
            canSubmit && styles.sendBtnActive,
            isStreaming && styles.sendBtnStop,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={isStreaming ? "Stop generating" : "Send message"}
        >
          {isStreaming ? (
            <IconPlayerStopFilled size={14} color="#FFFFFF" />
          ) : canSubmit ? (
            <IconArrowUp size={20} color="#0F1419" strokeWidth={2.5} />
          ) : (
            <IconWaveSine size={19} color="#8B98A5" strokeWidth={2} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 14,
    paddingTop: 8,
    marginBottom: Platform.OS === "ios" ? 16 : 14,
    backgroundColor: colors.bg,
  },
  tools: {
    marginBottom: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#181818",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.11)",
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 54,
    columnGap: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#242424",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: "#E7E9EA",
    fontFamily: FONT_FAMILY["400"],
    paddingHorizontal: 2,
    paddingTop: 0,
    paddingBottom: 0,
    minHeight: MIN_INPUT_HEIGHT,
    maxHeight: MAX_LINES * LINE_HEIGHT + 10,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#242424",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnActive: {
    backgroundColor: "#EFF3F4",
  },
  sendBtnStop: {
    backgroundColor: colors.error,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.94 }],
  },
});
