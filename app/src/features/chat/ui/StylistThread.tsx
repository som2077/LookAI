/**
 * StylistThread — Look AI Stylist chat surface built on `@assistant-ui/react-native`.
 */
import {
  ActionBarPrimitive,
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react-native";
import {
  IconCheck,
  IconChevronLeft,
  IconCopy,
  IconDotsVertical,
  IconPlayerStopFilled,
  IconRefresh,
  IconThumbDown,
  IconThumbUp,
} from "@tabler/icons-react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import React, { useCallback } from "react";
import {
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Loader,
  MessageResponse,
  colors,
  font,
  FONT_FAMILY,
  radii,
  space,
} from "@/components/ai-elements";
import { BlurHeader } from "./BlurHeader";
import { ChatEmptyState } from "./ChatEmptyState";

const AVATAR_SIZE = 36;

function StylistAvatar() {
  const pulse = useSharedValue(1);
  React.useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1.6, { duration: 1400, easing: Easing.out(Easing.ease) }),
      -1,
      true,
    );
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 2 - pulse.value,
  }));
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarMonogram} allowFontScaling={false}>
        L
      </Text>
      <View style={styles.dotWrap}>
        <Animated.View style={[styles.dotPulse, pulseStyle]} />
        <View style={styles.dot} />
      </View>
    </View>
  );
}

function HeaderBackButton() {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressed]}
    >
      <IconChevronLeft size={22} color={colors.text} strokeWidth={2.2} />
    </Pressable>
  );
}

function HeaderOverflow() {
  const aui = useAui();
  return (
    <Pressable
      onPress={() => {
        aui.thread().reset([]);
      }}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Start new chat"
      style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressed]}
    >
      <IconDotsVertical size={20} color={colors.text} strokeWidth={2.2} />
    </Pressable>
  );
}

function UserMessageBubble() {
  return (
    <View style={styles.userRow}>
      <View style={styles.userBubble}>
        <MessagePrimitive.Parts
          components={{
            Text: ({ text }: { text: string }) => (
              <Text style={styles.userText}>{text}</Text>
            ),
          }}
        />
      </View>
    </View>
  );
}

function AssistantMessageBubble() {
  const isRunning = useAuiState((s) => s.message.status?.type === "running");
  return (
    <View style={styles.aiRow}>
      <MessagePrimitive.Parts
        components={{
          Text: ({ text }: { text: string }) => (
            <MessageResponse content={text} isStreaming={isRunning} />
          ),
          Reasoning: () => null,
        }}
      />
      <AuiIf condition={(s) => s.message.isLast && s.message.status?.type !== "running"}>
        <View style={styles.actions}>
          <ActionBarPrimitive.Copy
            copyToClipboard={(text) => void Clipboard.setStringAsync(text)}
            style={styles.iconAction}
            accessibilityLabel="Copy response"
          >
            {({ isCopied }) =>
              isCopied ? (
                <IconCheck size={15} color={colors.success} strokeWidth={2.2} />
              ) : (
                <IconCopy size={15} color={colors.textMuted} strokeWidth={2} />
              )
            }
          </ActionBarPrimitive.Copy>

          <ActionBarPrimitive.Reload
            style={styles.iconAction}
            accessibilityLabel="Regenerate response"
          >
            <IconRefresh size={15} color={colors.textMuted} strokeWidth={2} />
          </ActionBarPrimitive.Reload>

          <ActionBarPrimitive.FeedbackPositive
            style={styles.iconAction}
            accessibilityLabel="Helpful"
          >
            {({ isSubmitted }) => (
              <IconThumbUp
                size={15}
                color={isSubmitted ? colors.success : colors.textMuted}
                strokeWidth={2}
              />
            )}
          </ActionBarPrimitive.FeedbackPositive>

          <ActionBarPrimitive.FeedbackNegative
            style={styles.iconAction}
            accessibilityLabel="Not helpful"
          >
            {({ isSubmitted }) => (
              <IconThumbDown
                size={15}
                color={isSubmitted ? colors.statusError : colors.textMuted}
                strokeWidth={2}
              />
            )}
          </ActionBarPrimitive.FeedbackNegative>
        </View>
      </AuiIf>
    </View>
  );
}

export const StylistThread = ({ runtime }: { runtime?: any }) => {
  const insets = useSafeAreaInsets();
  const aui = useAui();

  const scrollY = useSharedValue(0);
  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.value = e.nativeEvent.contentOffset.y;
    },
    [scrollY],
  );

  const handleSelectPrompt = useCallback(
    (message: string) => {
      if (runtime?.thread) {
        runtime.thread.append({
          role: "user",
          content: [{ type: "text", text: message }],
        });
      } else {
        aui.thread().append({
          role: "user",
          content: [{ type: "text", text: message }],
        });
      }
    },
    [runtime, aui],
  );

  return (
    <ThreadPrimitive.Root style={styles.root}>
      <View style={styles.root}>
        <View style={styles.body}>
          <ThreadPrimitive.Empty>
            <View style={styles.emptyWrap}>
              <ChatEmptyState onSelectPrompt={handleSelectPrompt} />
            </View>
          </ThreadPrimitive.Empty>

          <ThreadPrimitive.MessagesFlatList
            style={styles.list}
            contentContainerStyle={styles.listContent}
            autoScroll
            scrollToBottomOnRunStart
            onScroll={handleScroll}
            scrollEventThrottle={16}
            components={{
              UserMessage: UserMessageBubble,
              AssistantMessage: AssistantMessageBubble,
            }}
          />

          <BlurHeader
            scrollY={scrollY}
            left={<HeaderBackButton />}
            right={<HeaderOverflow />}
            title="Look AI Stylist"
            subtitle="Online · ready to style"
            identity={<StylistAvatar />}
          />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={0}
          style={styles.composerWrap}
        >
          <AuiIf condition={(s) => s.thread.isRunning}>
            <View style={styles.streamingBanner}>
              <Loader caption="StyleAI is curating your look…" size={6} />
            </View>
          </AuiIf>
          <ComposerPrimitive.Root
            style={[
              styles.composerPad,
              { paddingBottom: Math.max(insets.bottom, space.sm) + space.xs },
            ]}
          >
            <View style={styles.composerBar}>
              <ComposerPrimitive.Input
                placeholder="Ask StyleAI…"
                placeholderTextColor={colors.textSubtle}
                multiline
                style={styles.input}
              />
              <AuiIf condition={(s) => s.thread.isRunning}>
                <ComposerPrimitive.Cancel
                  style={styles.sendBtn}
                  accessibilityLabel="Stop generating"
                >
                  <IconPlayerStopFilled size={16} color={colors.textInverse} />
                </ComposerPrimitive.Cancel>
              </AuiIf>
              <AuiIf condition={(s) => !s.thread.isRunning}>
                <ComposerPrimitive.Send
                  style={({ pressed }: { pressed: boolean }) => [
                    styles.sendBtn,
                    pressed && styles.sendPressed,
                  ]}
                  accessibilityLabel="Send message"
                >
                  <Text style={styles.sendGlyph}>↑</Text>
                </ComposerPrimitive.Send>
              </AuiIf>
            </View>
          </ComposerPrimitive.Root>
        </KeyboardAvoidingView>
      </View>
    </ThreadPrimitive.Root>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  body: { flex: 1, position: "relative" },
  emptyWrap: { flex: 1 },
  list: { flex: 1 },
  listContent: {
    paddingTop: space.lg,
    paddingBottom: space.lg,
  },

  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.5 },

  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "#2F3336",
    overflow: "visible",
  },
  avatarMonogram: {
    color: "#FFFFFF",
    fontFamily: FONT_FAMILY["700"],
    fontSize: 16,
    letterSpacing: -0.5,
  },
  dotWrap: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dotPulse: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.bg,
  },

  userRow: {
    paddingHorizontal: space.lg,
    marginBottom: space.md,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  userBubble: {
    maxWidth: "80%",
    backgroundColor: colors.userBubble,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.sm + 2,
    borderRadius: radii.xl,
    borderBottomRightRadius: 6,
  },
  userText: {
    color: "#FFFFFF",
    fontFamily: FONT_FAMILY["400"],
    fontSize: font.body + 1,
    lineHeight: 22,
  },

  aiRow: { paddingHorizontal: space.lg, marginBottom: space.lg },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 4,
    marginTop: space.xs + 2,
    marginLeft: -4,
  },
  iconAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
    borderWidth: 0.5,
    borderColor: colors.border,
  },

  composerWrap: {
    backgroundColor: colors.bg,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderSubtle,
  },
  streamingBanner: {
    paddingHorizontal: space.lg,
    paddingTop: space.xs + 2,
    paddingBottom: 0,
  },
  composerPad: { paddingHorizontal: space.lg, paddingTop: space.sm },
  composerBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: colors.surface,
    borderRadius: radii.xl + 6,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.xs,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontFamily: FONT_FAMILY["400"],
    fontSize: font.body + 1,
    color: colors.text,
    paddingTop: Platform.OS === "ios" ? 8 : 10,
    paddingBottom: Platform.OS === "ios" ? 8 : 10,
    paddingHorizontal: 2,
    minHeight: 36,
    maxHeight: 120,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: space.sm,
  },
  sendPressed: { opacity: 0.85 },
  sendGlyph: {
    color: colors.textInverse,
    fontFamily: FONT_FAMILY["700"],
    fontSize: 18,
    lineHeight: 20,
  },
});
