import { useCommunityPosts } from "@/features/social/api/useCommunityPosts";
import { useNotifications } from "@/features/social/api/useNotifications";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { FlashList } from "@shopify/flash-list";
import { PhiaDiscoverySection } from "@/features/social/ui/PhiaDiscoverySection";
import {
  IconArrowNarrowUp,
  IconBell,
  IconDots,
  IconMoodPlus,
  IconPlus,
  IconPlusFilled,
  IconTrash,
  IconX,
} from "@tabler/icons-react-native";
import { ResizeMode, Video } from "expo-av";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useGlobalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { Suspense, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  RefreshControl,
  Image as RNImage,
  Text as RNText,
  TextInput as RNTextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
// Defer the image-zoom-viewer library until the user actually opens the
// full-screen viewer. The library is a few hundred KB and only matters
// for the rare "tap post to zoom" path — keep it out of the initial bundle.
// Typed as ComponentType<any> because the library's Props type is
// incompatible with React.lazy's IntrinsicAttributes constraint — the
// runtime is fine, only the TS narrowing is too strict.
const LazyImageViewer = React.lazy(() =>
  import("react-native-image-zoom-viewer").then((m) => ({
    default: (m as any).default ?? m,
  })),
) as unknown as React.ComponentType<any>;

const Text = (props: any) => {
  const { style, ...rest } = props;
  const flatStyle = StyleSheet.flatten(style || {});
  let fontFamily = flatStyle.fontFamily || "BricolageGrotesque_400Regular";

  if (flatStyle.fontWeight === "500")
    fontFamily = "BricolageGrotesque_500Medium";
  else if (flatStyle.fontWeight === "600")
    fontFamily = "BricolageGrotesque_600SemiBold";
  else if (flatStyle.fontWeight === "700" || flatStyle.fontWeight === "bold")
    fontFamily = "BricolageGrotesque_700Bold";
  else if (flatStyle.fontWeight === "800")
    fontFamily = "BricolageGrotesque_800ExtraBold";

  const { fontWeight, ...cleanStyle } = flatStyle;
  return <RNText {...rest} style={[cleanStyle, { fontFamily }]} />;
};

const TextInput = (props: any) => {
  const { style, ...rest } = props;
  const flatStyle = StyleSheet.flatten(style || {});
  let fontFamily = flatStyle.fontFamily || "BricolageGrotesque_400Regular";

  if (flatStyle.fontWeight === "500")
    fontFamily = "BricolageGrotesque_500Medium";
  else if (flatStyle.fontWeight === "600")
    fontFamily = "BricolageGrotesque_600SemiBold";
  else if (flatStyle.fontWeight === "700" || flatStyle.fontWeight === "bold")
    fontFamily = "BricolageGrotesque_700Bold";
  else if (flatStyle.fontWeight === "800")
    fontFamily = "BricolageGrotesque_800ExtraBold";

  const { fontWeight, ...cleanStyle } = flatStyle;
  return <RNTextInput {...rest} style={[cleanStyle, { fontFamily }]} />;
};

import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import { useUser } from "@/shared/auth";
import { LinearGradient } from "expo-linear-gradient";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPostDateTime(dateString: string): string {
  if (!dateString) return "Just now";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "Just now";
  return (
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    " at " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

const POPULAR_REACTIONS = ["🔥", "👍", "😂", "❤️"];

// ─── Replies Bottom Sheet ─────────────────────────────────────────────────────

function RepliesBottomSheet({
  visible,
  onClose,
  comments,
  post,
  isMyPost,
  isLoading,
  addComment,
  onAddReply,
}: {
  visible: boolean;
  onClose: () => void;
  comments: any[];
  post: any;
  isMyPost: boolean;
  isLoading?: boolean;
  addComment: (postId: string, content: string) => Promise<boolean>;
  onAddReply?: (content: string) => void;
}) {
  const { height: SCREEN_HEIGHT } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  React.useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          gestureState.dy > 0 &&
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
        );
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 100 || gestureState.vy > 0.5) {
          Animated.timing(slideAnim, {
            toValue: SCREEN_HEIGHT,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            onClose();
          });
        } else {
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          {/* Overlay Background */}
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "rgba(0,0,0,0.72)",
            }}
          >
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={onClose}
              activeOpacity={1}
            />
          </View>

          <Animated.View
            style={{
              backgroundColor: "#16181C",
              borderTopWidth: 1,
              borderTopColor: "rgba(255, 255, 255, 0.12)",
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingBottom: 20,
              maxHeight: SCREEN_HEIGHT * 0.85,
              flexShrink: 1,
              marginTop: insets.top + 10,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View {...panResponder.panHandlers} style={{ paddingBottom: 16 }}>
              <View
                style={{
                  alignItems: "center",
                  paddingTop: 14,
                  paddingBottom: 6,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: "#2F3336",
                  }}
                />
              </View>
            </View>

            <ScrollView
              style={{ paddingHorizontal: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {isLoading ? (
                <View
                  style={{
                    alignItems: "center",
                    marginTop: 24,
                    marginBottom: 24,
                    gap: 8,
                  }}
                >
                  <ActivityIndicator color="#7C6AFF" size="small" />
                  <Text
                    style={{
                      textAlign: "center",
                      color: "#71767B",
                      fontSize: 13,
                    }}
                  >
                    Loading replies...
                  </Text>
                </View>
              ) : comments.length === 0 ? (
                <Text
                  style={{
                    textAlign: "center",
                    color: "#71767B",
                    marginTop: 20,
                    marginBottom: 20,
                  }}
                >
                  No replies yet. Be the first!
                </Text>
              ) : (
                comments.map((comment: any) => (
                  <View
                    key={comment.id}
                    style={{ flexDirection: "row", marginBottom: 10, gap: 8 }}
                  >
                    <Image
                      source={{
                        uri:
                          comment.user_profiles?.avatar_url ||
                          "https://i.pravatar.cc/80?img=1",
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: "#202327",
                      }}
                      contentFit="cover"
                    />
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: "#202327",
                        borderWidth: 1,
                        borderColor: "#2F3336",
                        padding: 10,
                        borderRadius: 12,
                      }}
                    >
                      <RNText
                        style={{
                          fontWeight: "600",
                          fontSize: 13,
                          color: "#E7E9EA",
                          marginBottom: 2,
                        }}
                      >
                        {comment.user_profiles?.nickname ||
                          comment.user_profiles?.username ||
                          "Style Explorer"}
                      </RNText>
                      <Text style={{ fontSize: 14, color: "#8B98A5" }}>
                        {comment.content}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {!isMyPost && (
              <View
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  paddingBottom: 10,
                  borderTopWidth: 1,
                  borderTopColor: "#2F3336",
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                    backgroundColor: "#202327",
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    paddingHorizontal: 6,
                    paddingVertical: 4,
                    minHeight: 44,
                  }}
                >
                  <TextInput
                    placeholder="Type your reply..."
                    placeholderTextColor="#71767B"
                    value={replyText}
                    onChangeText={setReplyText}
                    style={{
                      flex: 1,
                      fontSize: 14,
                      color: "#E7E9EA",
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  />
                  <TouchableOpacity
                    disabled={isSubmittingReply || !replyText.trim()}
                    onPress={async () => {
                      setIsSubmittingReply(true);
                      const success = await addComment(
                        post.id,
                        replyText.trim(),
                      );
                      setIsSubmittingReply(false);
                      if (success) {
                        onAddReply?.(replyText.trim());
                        setReplyText("");
                      }
                    }}
                    style={{
                      backgroundColor: replyText.trim() ? "#EFF3F4" : "#2F3336",
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      justifyContent: "center",
                      alignItems: "center",
                      marginLeft: 4,
                    }}
                  >
                    {isSubmittingReply ? (
                      <ActivityIndicator
                        size="small"
                        color={replyText.trim() ? "#0F1419" : "#71767B"}
                      />
                    ) : (
                      <IconArrowNarrowUp
                        strokeWidth={2.5}
                        size={16}
                        color={replyText.trim() ? "#0F1419" : "#71767B"}
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Timeline Post Card ───────────────────────────────────────────────────────

const TimelinePostCard = React.memo(function TimelinePostCard({
  post,
  toggleReaction,
  deletePost,
  addComment,
  fetchComments,
}: {
  post: any;
  toggleReaction: (postId: string, reactionType: string) => void;
  deletePost: (postId: string) => void;
  addComment: (postId: string, content: string) => Promise<boolean>;
  fetchComments: (postId: string) => Promise<any[]>;
}) {
  const { user } = useUser();
  const { nickname, username } = useOnboardingState();
  const [showReactions, setShowReactions] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number>(4 / 3);
  const [showRepliesBottomSheet, setShowRepliesBottomSheet] = useState(false);
  // Replies are fetched per-post on demand (not part of the feed select).
  const [comments, setComments] = useState<any[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(false);

  const isMyPost = post.user_id === user?.id;

  useEffect(() => {
    if (typeof post.image_url === "string" && post.image_url) {
      RNImage.getSize(
        post.image_url,
        (width: number, height: number) => {
          if (width && height) setAspectRatio(width / height);
        },
        () => {
          setAspectRatio(4 / 3);
        },
      );
    }
  }, [post.image_url]);

  const reactions = post.post_reactions || [];
  const myReactions = reactions
    .filter((r: any) => r.user_id === user?.id)
    .map((r: any) => r.reaction_type);

  const reactionCounts: Record<string, number> = {};
  reactions.forEach((r: any) => {
    if (r.reaction_type) {
      reactionCounts[r.reaction_type] =
        (reactionCounts[r.reaction_type] || 0) + 1;
    }
  });
  const uniqueReactions = Object.keys(reactionCounts);

  // Feed only carries a cheap count aggregate — actual comments load on demand.
  const countAggregate =
    (post as any).comments_count?.[0]?.count ??
    (post as any).post_comments?.[0]?.count;
  const replyCount = commentsLoaded ? comments.length : (countAggregate ?? 0);

  // Use loaded comments if available, otherwise use recent_comments from feed
  const sourceComments = commentsLoaded
    ? comments
    : (post as any).recent_comments || [];

  // Get one avatar per comment (up to 4), keeping duplicates so count matches.
  const replierAvatars = sourceComments
    .map(
      (c: any) =>
        c.user_profiles?.avatar_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(c.user_profiles?.username || "U")}&background=random`,
    )
    .slice(0, 4) as string[];

  const openReplies = React.useCallback(async () => {
    setShowRepliesBottomSheet(true);
    if (commentsLoaded) return;
    setIsLoadingComments(true);
    const rows = await fetchComments(post.id);
    setComments(rows);
    setCommentsLoaded(true);
    setIsLoadingComments(false);
  }, [post.id, fetchComments, commentsLoaded]);

  const handleReplySent = React.useCallback(
    (content: string) => {
      const newComment = {
        id:
          "opt_" +
          Date.now().toString() +
          Math.random().toString(36).slice(2, 7),
        content,
        created_at: new Date().toISOString(),
        user_profiles: {
          nickname: nickname || user?.firstName || "You",
          username: username || "you",
          avatar_url: user?.imageUrl,
        },
      };
      setComments((prev) => [...prev, newComment]);
    },
    [nickname, username, user],
  );

  const formattedTime = post.created_at
    ? formatPostDateTime(post.created_at)
    : `Just now`;

  const isCurrentUser =
    post.user_id === user?.id || post.user_profiles?.user_id === user?.id;

  const displayUsername = isCurrentUser
    ? username
      ? `@${username}`
      : user?.username
        ? `@${user.username}`
        : "User"
    : post.user_profiles?.username
      ? `@${post.user_profiles.username}`
      : "User";

  const avatarUrl =
    isCurrentUser && user?.imageUrl
      ? user.imageUrl
      : post.user_profiles?.avatar_url ||
        "https://api.dicebear.com/7.x/avataaars/png?seed=" + post.user_id;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: 20,
        paddingBottom: 20,
        borderBottomWidth: 0.5,
        borderBottomColor: "#2F3336",
      }}
    >
      {/* Left Column: Squircle Avatar */}
      <Image
        source={{ uri: avatarUrl }}
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: "#202327",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.10)",
        }}
        contentFit="cover"
      />

      {/* Right Column: Post Body */}
      <View style={{ flex: 1, marginLeft: 12 }}>
        {/* Author Name + Inline Time */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 1,
            marginTop: -4,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <RNText
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: "#E7E9EA",
              }}
            >
              {displayUsername}
            </RNText>
            <Text
              style={{
                fontSize: 13,
                color: "#71767B",
                fontWeight: "400",
              }}
            >
              {formattedTime}
            </Text>
          </View>
          {isCurrentUser && (
            <View style={{ position: "relative", zIndex: 10 }}>
              <TouchableOpacity
                onPress={() => setShowOptions((prev) => !prev)}
                style={{ padding: 4 }}
              >
                <IconDots size={20} color="#71767B" />
              </TouchableOpacity>

              {showOptions && (
                <View
                  style={{
                    position: "absolute",
                    top: 30,
                    right: 1,
                    backgroundColor: "#16181C",
                    borderRadius: 12,
                    padding: 4,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.45,
                    shadowRadius: 12,
                    elevation: 6,
                    width: 115,
                    zIndex: 100,
                    borderWidth: 1,
                    borderColor: "#2F3336",
                  }}
                >
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      padding: 10,
                      borderRadius: 8,
                    }}
                    onPress={() => {
                      setShowOptions(false);
                      deletePost(post.id);
                    }}
                  >
                    <IconTrash size={18} color="#F4212E" />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "500",
                        color: "#F4212E",
                      }}
                    >
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Caption */}
        {post.caption ? (
          <Text
            style={{
              fontSize: 15,
              color: "#E7E9EA",
              lineHeight: 22,
              marginBottom: post.image_url ? 12 : 6,
            }}
          >
            {post.caption}
          </Text>
        ) : null}

        {/* Media Image */}
        {post.image_url ? (
          <>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setShowFullImage(true)}
              style={{
                width: "100%",
                borderRadius: 22,
                overflow: "hidden",
                backgroundColor: "#16181C",
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.12)",
                marginBottom: 10,
              }}
            >
              <Image
                source={{ uri: post.image_url }}
                style={{
                  width: "100%",
                  aspectRatio: aspectRatio,
                }}
                contentFit="cover"
              />
            </TouchableOpacity>

            <Modal
              visible={showFullImage}
              transparent={true}
              animationType="fade"
              onRequestClose={() => setShowFullImage(false)}
            >
              <Suspense
                fallback={<View style={{ flex: 1, backgroundColor: "#030305" }} />}
              >
                <LazyImageViewer
                  imageUrls={[{ url: post.image_url }]}
                  enableSwipeDown={true}
                  onSwipeDown={() => setShowFullImage(false)}
                  onCancel={() => setShowFullImage(false)}
                  renderIndicator={() => <View />}
                  renderHeader={() => (
                    <TouchableOpacity
                      style={{
                        position: "absolute",
                        top: 50,
                        right: 20,
                        zIndex: 9999,
                        padding: 8,
                      }}
                      onPress={() => setShowFullImage(false)}
                    >
                      <IconX size={32} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                />
              </Suspense>
            </Modal>
          </>
        ) : null}

        {/* Reactions Row */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {uniqueReactions.map((emoji) => {
            const isMine = myReactions.includes(emoji);
            return (
              <TouchableOpacity
                key={emoji}
                activeOpacity={0.7}
                onPress={() => toggleReaction(post.id, emoji)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: isMine
                    ? "rgba(29, 155, 240, 0.18)"
                    : "rgba(255, 255, 255, 0.06)",
                  borderColor: isMine
                    ? "rgba(29, 155, 240, 0.45)"
                    : "rgba(255, 255, 255, 0.10)",
                  borderWidth: 1,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 18,
                }}
              >
                <Text style={{ fontSize: 14 }}>{emoji}</Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: isMine ? "#1D9BF0" : "#E7E9EA",
                    marginLeft: 5,
                  }}
                >
                  {reactionCounts[emoji]}
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* Add Reaction Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowReactions((prev) => !prev)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              borderColor: "rgba(255, 255, 255, 0.12)",
              borderWidth: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <IconMoodPlus size={18} color="#8B98A5" />
          </TouchableOpacity>
        </View>

        {/* Expandable Reaction Picker */}
        {showReactions && (
          <View
            style={{
              alignSelf: "flex-start",
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 3,
              backgroundColor: "#16181C",
              borderColor: "#2F3336",
              borderWidth: 1,
              borderRadius: 50,
              padding: 5,
              marginTop: 8,
            }}
          >
            {POPULAR_REACTIONS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                activeOpacity={0.7}
                onPress={() => {
                  toggleReaction(post.id, emoji);
                  setShowReactions(false);
                }}
                style={{
                  padding: 7,
                  borderRadius: 50,
                  backgroundColor: myReactions.includes(emoji)
                    ? "rgba(255, 255, 255, 0.14)"
                    : "transparent",
                }}
              >
                <Text style={{ fontSize: 20 }}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Replies Section */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openReplies}
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: 16,
          }}
        >
          {/* Overlapping Avatars */}
          {replierAvatars.length > 0 && (
            <View style={{ flexDirection: "row", marginRight: 10 }}>
              {replierAvatars.map((url, index) => (
                <Image
                  key={index}
                  source={{ uri: url }}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: "#000000",
                    marginLeft: index > 0 ? -12 : 0,
                    backgroundColor: "#202327",
                  }}
                  contentFit="cover"
                />
              ))}
            </View>
          )}

          <Text
            style={{
              fontSize: 16,
              fontWeight: "500",
              color: "#1D9BF0",
            }}
          >
            {replyCount} {replyCount === 1 ? "reply" : "replies"}
          </Text>

          <Text
            style={{
              fontSize: 14,
              fontWeight: "500",
              color: "#71767B",
              marginLeft: "auto",
            }}
          >
            {formattedTime}
          </Text>
        </TouchableOpacity>

        {/* Expanded Replies Section */}
        <RepliesBottomSheet
          visible={showRepliesBottomSheet}
          onClose={() => setShowRepliesBottomSheet(false)}
          comments={comments}
          post={post}
          isMyPost={isMyPost}
          isLoading={isLoadingComments}
          addComment={addComment}
          onAddReply={handleReplySent}
        />
      </View>
    </View>
  );
});

// ─── Feed Tab ────────────────────────────────────────────────────────────────

function FeedTab() {
  const router = useRouter();
  const {
    posts,
    loading,
    uploading,
    createPost,
    toggleReaction,
    addComment,
    fetchComments,
    refetch,
    deletePost,
    loadMore,
    loadingMore,
    hasMore,
  } = useCommunityPosts();
  const { unreadCount } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const [inputText, setInputText] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const inputRef = useRef<RNTextInput>(null);
  const scrollViewRef = useRef<any>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);

  const params = useGlobalSearchParams();

  useEffect(() => {
    if (params.attachedImage) {
      setImageUri(params.attachedImage as string);
      setIsComposing(true);
      setTimeout(() => inputRef.current?.focus(), 200);
      router.setParams({ attachedImage: "" });
    }
  }, [params.attachedImage]);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hideSub = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardHeight(0),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (
      keyboardHeight === 0 &&
      !inputText.trim() &&
      !imageUri &&
      !isPickingImage
    ) {
      setIsComposing(false);
    }
  }, [keyboardHeight, inputText, imageUri, isPickingImage]);

  const pickImage = async () => {
    setIsPickingImage(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
    } catch (e) {
      console.log("Image picker error:", e);
    } finally {
      setIsPickingImage(false);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() && !imageUri) return;
    const success = await createPost(imageUri || "", inputText.trim());
    if (success) {
      setInputText("");
      setImageUri(null);
      setIsComposing(false);
      Keyboard.dismiss();
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const sortedPosts = React.useMemo(() => {
    return [...posts].sort((a, b) => {
      const timeA = new Date(a.created_at || 0).getTime();
      const timeB = new Date(b.created_at || 0).getTime();
      return timeA - timeB;
    });
  }, [posts]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "transparent",
        paddingBottom: keyboardHeight > 0 ? keyboardHeight : 90,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          paddingHorizontal: 20,
          paddingTop: 4,
          marginTop: 7,
        }}
      >
        <Text
          allowFontScaling={false}
          style={{
            fontSize: 24,
            fontWeight: "800",
            fontFamily: "BricolageGrotesque_800ExtraBold",
            color: "#FFFFFF",
            letterSpacing: -0.5,
          }}
        >
          Explore
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            style={{
              width: 40,
              height: 40,
              borderRadius: 100,
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.14)",
              backgroundColor: "rgba(22, 24, 28, 0.80)",
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => {
              setIsComposing(true);
              setTimeout(() => inputRef.current?.focus(), 100);
            }}
          >
            <IconPlus size={20} color="#E7E9EA" strokeWidth={1.8} />
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              width: 40,
              height: 40,
              borderRadius: 100,
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.14)",
              backgroundColor: "rgba(22, 24, 28, 0.80)",
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => router.push("/(root)/notifications")}
          >
            <IconBell size={20} color="#E7E9EA" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <View
                style={{
                  position: "absolute",
                  top: 8,
                  right: 10,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: "#F4212E",
                  borderWidth: 1,
                  borderColor: "#16181C",
                }}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content Area */}
      <View style={{ flex: 1, paddingHorizontal: 20, marginTop: 10 }}>
        {loading ? (
          <View
            style={{
              alignItems: "center",
              marginTop: 350,
              justifyContent: "center",
            }}
          >
            <Video
              // className="items-center justify-center"
              source={require("@/assets/loading_starting.webm")}
              style={{ width: 50, height: 50 }}
              shouldPlay
              isLooping
              isMuted
              resizeMode={ResizeMode.CONTAIN}
            />
          </View>
        ) : posts.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 32,
            }}
          >
            <Text
              style={{
                textAlign: "center",
                fontSize: 15,
                color: "#71767B",
                lineHeight: 22,
              }}
            >
              No posts yet. Be the first to share your style!
            </Text>
          </View>
        ) : (
          <FlashList
            ref={scrollViewRef}
            data={sortedPosts}
            keyExtractor={(item: any) => item.id}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#EFF3F4"
              />
            }
            contentContainerStyle={{ paddingBottom: 40 }}
            ListHeaderComponent={<PhiaDiscoverySection />}
            renderItem={({ item: post }: { item: any }) => (
              <TimelinePostCard
                post={post}
                toggleReaction={toggleReaction}
                deletePost={deletePost}
                addComment={addComment}
                fetchComments={fetchComments}
              />
            )}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              loadingMore ? (
                <View style={{ paddingVertical: 24, alignItems: "center" }}>
                  <ActivityIndicator color="#7C6AFF" />
                </View>
              ) : hasMore ? null : (
                <Text
                  style={{
                    textAlign: "center",
                    color: "#71767B",
                    fontSize: 12,
                    paddingVertical: 16,
                  }}
                >
                  You&apos;re all caught up
                </Text>
              )
            }
          />
        )}
      </View>

      {/* Composer Bar */}
      {isComposing && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: "#2F3336",
            backgroundColor: "rgba(10, 10, 12, 0.92)",
            paddingHorizontal: 12,
            paddingVertical: 12,
          }}
        >
          {imageUri && (
            <View
              style={{
                marginBottom: 10,
                position: "relative",
                alignSelf: "flex-start",
              }}
            >
              <Image
                source={{ uri: imageUri }}
                style={{ width: 80, height: 80, borderRadius: 12 }}
              />
              <TouchableOpacity
                onPress={() => setImageUri(null)}
                style={{
                  position: "absolute",
                  top: -8,
                  right: -8,
                  backgroundColor: "#16181C",
                  borderWidth: 1,
                  borderColor: "#2F3336",
                  borderRadius: 12,
                  width: 34,
                  height: 34,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconX size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#16181C",
              borderRadius: 24,
              borderWidth: 1,
              borderColor: "#2F3336",
              paddingHorizontal: 6,
              paddingVertical: 4,
              minHeight: 48,
            }}
          >
            <TouchableOpacity
              onPress={pickImage}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "#202327",
                borderWidth: 1,
                borderColor: "#2F3336",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 8,
              }}
            >
              <IconPlusFilled size={18} color="#EFF3F4" />
            </TouchableOpacity>

            <TextInput
              ref={inputRef}
              placeholder="Type a message..."
              placeholderTextColor="#71767B"
              value={inputText}
              onChangeText={setInputText}
              style={{
                flex: 1,
                fontSize: 15,
                color: "#E7E9EA",
                paddingVertical: 8,
              }}
            />

            <TouchableOpacity
              onPress={handleSend}
              disabled={uploading || (!inputText.trim() && !imageUri)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor:
                  inputText.trim() || imageUri ? "#EFF3F4" : "#2F3336",
                justifyContent: "center",
                alignItems: "center",
                marginLeft: 8,
              }}
            >
              {uploading ? (
                <ActivityIndicator
                  size="small"
                  color={inputText.trim() || imageUri ? "#0F1419" : "#71767B"}
                />
              ) : (
                <IconArrowNarrowUp
                  strokeWidth={2.5}
                  size={18}
                  color={inputText.trim() || imageUri ? "#0F1419" : "#71767B"}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Explore Screen ────────────────────────────────────────────────────────────

export default function ExploreScreen() {
  React.useEffect(() => {
    mixpanelAnalytics.captureEvent("explore_viewed");
  }, []);
  return (
    <SwipeTabWrapper tabIndex={2}>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: "#030305" }}>
        <LinearGradient
          colors={["rgba(29, 155, 240, 0.12)", "rgba(124, 106, 255, 0.08)", "#030305"]}
          locations={[0, 0.15, 0.35]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "transparent" }}
          edges={["top", "bottom"]}
        >
          <FeedTab />
        </SafeAreaView>
      </View>
    </SwipeTabWrapper>
  );
}
