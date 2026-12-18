import { useCommunityPosts } from "@/features/social/api/useCommunityPosts";
import { useNotifications } from "@/features/social/api/useNotifications";
import { CreatePostSheet } from "@/features/social/ui/CreatePostSheet";
import { ExploreTrendsView } from "@/features/social/ui/ExploreTrendsView";
import { ReplySheet } from "@/features/social/ui/ReplySheet";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { AppleButton } from "@/shared/ui/AppleButton";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import { FlashList } from "@shopify/flash-list";
import {
  IconBell,
  IconDots,
  IconMessageCircle,
  IconMoodPlus,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconTrendingUp,
  IconX,
} from "@tabler/icons-react-native";
import { ResizeMode, Video } from "expo-av";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { useGlobalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { Suspense, useEffect, useRef, useState } from "react";
import {
  Modal,
  Platform,
  RefreshControl,
  Image as RNImage,
  Text as RNText,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

type ExploreFeedTab = "for_you" | "style_talk" | "trends";

const EXPLORE_FEED_TABS: {
  key: ExploreFeedTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}[] = [
  { key: "for_you", label: "For you", Icon: IconSparkles },
  { key: "style_talk", label: "Style Talk", Icon: IconMessageCircle },
  { key: "trends", label: "Trends", Icon: IconTrendingUp },
];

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
  addComment: (
    postId: string,
    content: string,
    imageUri?: string | null,
  ) => Promise<boolean>;
  fetchComments: (postId: string) => Promise<any[]>;
}) {
  const { user } = useUser();
  const { nickname, username } = useOnboardingState();
  const [showReactions, setShowReactions] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number>(4 / 3);
  const [showReplySheet, setShowReplySheet] = useState(false);
  // Replies are fetched per-post on demand (not part of the feed select).
  const [comments, setComments] = useState<any[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(false);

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
    setShowReplySheet(true);
    if (commentsLoaded) return;
    setIsLoadingComments(true);
    const rows = await fetchComments(post.id);
    setComments(rows);
    setCommentsLoaded(true);
    setIsLoadingComments(false);
  }, [post.id, fetchComments, commentsLoaded]);

  const handleReplySent = React.useCallback(
    (content: string, imageUri?: string | null) => {
      const newComment = {
        id:
          "opt_" +
          Date.now().toString() +
          Math.random().toString(36).slice(2, 7),
        content,
        image_url: imageUri || null,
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

  const displayHandle = isCurrentUser
    ? username
      ? `@${username}`
      : user?.username
        ? `@${user.username}`
        : "@you"
    : post.user_profiles?.username
      ? `@${post.user_profiles.username}`
      : "@user";

  const displayName = isCurrentUser
    ? nickname || user?.firstName || displayHandle
    : post.user_profiles?.nickname || displayHandle;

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
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "#2F3336",
      }}
    >
      {/* Left Column: Circular Avatar (Twitter/X style) */}
      <Image
        source={{ uri: avatarUrl }}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: "#202327",
        }}
        contentFit="cover"
      />

      {/* Right Column: Post Body */}
      <View style={{ flex: 1, marginLeft: 12 }}>
        {/* Author Name + @handle · Time (Twitter/X style) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 4,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flex: 1,
              marginRight: 8,
              gap: 5,
            }}
          >
            <RNText
              numberOfLines={1}
              style={{
                fontSize: 15,
                fontFamily: "Inter_700Bold",
                color: "#E7E9EA",
                flexShrink: 1,
              }}
            >
              {displayName}
            </RNText>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 14,
                color: "#71767B",
                fontFamily: "Inter_400Regular",
                flexShrink: 2,
              }}
            >
              {displayHandle} · {formattedTime}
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
                fallback={
                  <View style={{ flex: 1, backgroundColor: "#000000" }} />
                }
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

        {/* Expanded Full-Screen Reply Sheet */}
        <ReplySheet
          visible={showReplySheet}
          onClose={() => setShowReplySheet(false)}
          post={post}
          authorHandle={displayHandle}
          authorAvatar={avatarUrl}
          formattedTime={formattedTime}
          aspectRatio={aspectRatio}
          comments={comments}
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
  const insets = useSafeAreaInsets();
  const { onScroll: hideTabBarOnScroll } = useScrollToHideTabBar();
  const [activeTab, setActiveTab] = useState<ExploreFeedTab>("for_you");
  const [headerHeight, setHeaderHeight] = useState(insets.top + 104);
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
    await Promise.all([
      refetch(),
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
    setRefreshing(false);
  }, [refetch]);

  const [attachedImageUri, setAttachedImageUri] = useState<string | null>(null);
  const scrollViewRef = useRef<any>(null);
  const [isComposing, setIsComposing] = useState(false);

  const params = useGlobalSearchParams();

  useEffect(() => {
    if (params.attachedImage) {
      setAttachedImageUri(params.attachedImage as string);
      setIsComposing(true);
      router.setParams({ attachedImage: "" });
    }
  }, [params.attachedImage, router]);

  const handleCreatePost = async (uri: string, caption: string) => {
    const success = await createPost(uri, caption);
    if (success) {
      setAttachedImageUri(null);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
    return success;
  };

  const sortedPosts = React.useMemo(() => {
    return [...posts].sort((a, b) => {
      const timeA = new Date(a.created_at || 0).getTime();
      const timeB = new Date(b.created_at || 0).getTime();
      return timeA - timeB;
    });
  }, [posts]);

  const displayedPosts = React.useMemo(() => {
    if (activeTab === "style_talk") {
      return sortedPosts.filter((post) => !post.image_url);
    }
    return sortedPosts;
  }, [sortedPosts, activeTab]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "transparent",
      }}
    >
      {/* Main Content Area (scrolls behind the frosted-glass header) */}
      {activeTab === "trends" ? (
        <ExploreTrendsView
          topPadding={headerHeight + 14}
          onScroll={hideTabBarOnScroll}
        />
      ) : (
        <View style={{ flex: 1 }}>
          {loading ? (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingTop: headerHeight,
                paddingBottom: 80,
              }}
            >
              <InstagramLoader size={42} />
            </View>
          ) : displayedPosts.length === 0 ? (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
                paddingTop: headerHeight,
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
                {activeTab === "style_talk"
                  ? "No style discussions yet. Start a thread!"
                  : "No posts yet. Be the first to share your style!"}
              </Text>
            </View>
          ) : (
            <FlashList
              ref={scrollViewRef}
              data={displayedPosts}
              keyExtractor={(item: any) => item.id}
              onScroll={hideTabBarOnScroll}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor="transparent"
                  colors={["transparent"]}
                  progressBackgroundColor="transparent"
                  progressViewOffset={-1000}
                />
              }
              ListHeaderComponent={
                refreshing ? (
                  <View
                    style={{
                      paddingTop: 4,
                      paddingBottom: 18,
                      alignItems: "center",
                    }}
                  >
                    <InstagramLoader size={30} />
                  </View>
                ) : null
              }
              contentContainerStyle={{
                paddingTop: headerHeight,
                paddingBottom: 120,
              }}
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
                    <InstagramLoader size={26} />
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
      )}

      {/* Frosted Glass Sticky Top Header (matches CustomTabBar blur + X-style tabs) */}
      <View
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0 && Math.abs(h - headerHeight) > 1) {
            setHeaderHeight(h);
          }
        }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 20,
          paddingTop: insets.top + 8,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: "rgba(255, 255, 255, 0.14)",
          overflow: "hidden",
          backgroundColor: "transparent",
        }}
      >
        <BlurView
          intensity={Platform.OS === "ios" ? 80 : 20}
          tint={Platform.OS === "ios" ? "systemUltraThinMaterialDark" : "dark"}
          blurReductionFactor={Platform.OS === "android" ? 2 : 1}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0, 0, 0, 0.42)" },
          ]}
        />

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingHorizontal: 16,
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
            <AppleButton
              variant="circle"
              size={40}
              onPress={() => setIsComposing(true)}
              accessibilityLabel="New post"
              icon={<IconPlus size={20} color="#F3F4F6" strokeWidth={2} />}
            />
            <AppleButton
              variant="circle"
              size={40}
              onPress={() => router.push("/(root)/notifications")}
              accessibilityLabel="Notifications"
              icon={
                <View style={{ position: "relative" }}>
                  <IconBell size={19} color="#F3F4F6" strokeWidth={2} />
                  {unreadCount > 0 && (
                    <View
                      style={{
                        position: "absolute",
                        top: -1,
                        right: -1,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "#F4212E",
                        borderWidth: 1,
                        borderColor: "#1C1C1C",
                      }}
                    />
                  )}
                </View>
              }
            />
          </View>
        </View>

        {/* X / Twitter Style Feed Tabs with Symbols */}
        <View
          style={{
            flexDirection: "row",
            marginTop: 8,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: "#2F3336",
          }}
        >
          {EXPLORE_FEED_TABS.map(({ key, label, Icon }) => {
            const isActive = activeTab === key;
            const tabColor = isActive ? "#E7E9EA" : "#71767B";
            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.75}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => setActiveTab(key)}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    paddingTop: 10,
                    paddingBottom: 12,
                    position: "relative",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Icon
                      size={15}
                      color={isActive ? "#1D9BF0" : "#71767B"}
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 14,
                        fontFamily: isActive
                          ? "Inter_700Bold"
                          : "Inter_500Medium",
                        color: tabColor,
                      }}
                    >
                      {label}
                    </Text>
                  </View>
                  {isActive && (
                    <View
                      style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: 3,
                        borderRadius: 1.5,
                        backgroundColor: "#1D9BF0",
                      }}
                    />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <CreatePostSheet
        visible={isComposing}
        uploading={uploading}
        initialImageUri={attachedImageUri}
        onClose={() => {
          setIsComposing(false);
          setAttachedImageUri(null);
        }}
        onSubmit={handleCreatePost}
      />
    </View>
  );
}

// ─── Explore Screen ────────────────────────────────────────────────────────────

export default function ExploreScreen() {
  React.useEffect(() => {
    mixpanelAnalytics.captureEvent("explore_viewed");
  }, []);
  return (
    <SwipeTabWrapper tabIndex={1}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <AppGradientBackground>
        <View style={{ flex: 1, backgroundColor: "transparent" }}>
          <FeedTab />
        </View>
      </AppGradientBackground>
    </SwipeTabWrapper>
  );
}
