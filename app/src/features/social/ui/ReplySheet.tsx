import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import {
  pickImageFromLibrary,
  takePhotoWithCamera,
} from "@/features/social/model/commentMedia";
import { useUser } from "@/shared/auth";
import { FONTS } from "@/shared/constants/fonts";
import { COLORS } from "@/shared/theme/tokens";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { IconCamera, IconPhoto, IconX } from "@tabler/icons-react-native";
import { Image } from "expo-image";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface ReplySheetProps {
  visible: boolean;
  onClose: () => void;
  post: any;
  authorHandle: string;
  authorAvatar: string;
  formattedTime: string;
  aspectRatio?: number;
  comments: any[];
  isLoading?: boolean;
  addComment: (
    postId: string,
    content: string,
    imageUri?: string | null,
  ) => Promise<boolean>;
  onAddReply?: (content: string, imageUri?: string | null) => void;
}

export function ReplySheet({
  visible,
  onClose,
  post,
  authorHandle,
  authorAvatar,
  formattedTime,
  aspectRatio = 4 / 3,
  comments,
  isLoading = false,
  addComment,
  onAddReply,
}: ReplySheetProps) {
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = useOnboardingState((s) => s.username);
  const nickname = useOnboardingState((s) => s.nickname);

  const [replyText, setReplyText] = useState("");
  const [replyImageUri, setReplyImageUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [visible]);

  const handleClose = () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    onClose();
  };

  const handlePickImage = async () => {
    const uri = await pickImageFromLibrary();
    if (uri) setReplyImageUri(uri);
  };

  const handleTakePhoto = async () => {
    const uri = await takePhotoWithCamera();
    if (uri) setReplyImageUri(uri);
  };

  const canPost =
    (replyText.trim().length > 0 || Boolean(replyImageUri)) && !isSubmitting;

  const handleSubmit = async () => {
    if (!canPost) return;
    const trimmed = replyText.trim();
    const attachedUri = replyImageUri;
    setIsSubmitting(true);
    const success = await addComment(post.id, trimmed, attachedUri);
    setIsSubmitting(false);
    if (success) {
      onAddReply?.(trimmed, attachedUri);
      setReplyText("");
      setReplyImageUri(null);
      Keyboard.dismiss();
    }
  };

  const myHandle =
    username || user?.username || nickname || user?.firstName || "you";
  const replyPlaceholderHandle = authorHandle.replace(/^@/, "");
  const authorNickname = post.user_profiles?.nickname;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.screen,
          { paddingTop: Math.max(insets.top, 12) },
        ]}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={handleClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close reply"
              style={styles.closeBtn}
            >
              <IconX size={22} color={COLORS.textPure} strokeWidth={2} />
            </Pressable>
            <Text style={styles.headerTitle}>Reply</Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Original Post + Author Profile */}
            <View style={styles.threadRow}>
              <View style={styles.avatarRail}>
                <Image
                  source={{ uri: authorAvatar }}
                  style={styles.avatar}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={styles.postThreadLine} />
              </View>

              <View style={styles.postCol}>
                <View style={styles.authorHeader}>
                  <Text style={styles.authorName} numberOfLines={1}>
                    {authorNickname || authorHandle}
                  </Text>
                  {authorNickname && authorHandle !== authorNickname ? (
                    <Text style={styles.authorHandle} numberOfLines={1}>
                      {authorHandle}
                    </Text>
                  ) : null}
                  <Text style={styles.postTime}>{formattedTime}</Text>
                </View>

                {post.caption ? (
                  <Text style={styles.postCaption}>{post.caption}</Text>
                ) : null}

                {post.image_url ? (
                  <View style={styles.postImageWrap}>
                    <Image
                      source={{ uri: post.image_url }}
                      style={[
                        styles.postImage,
                        { aspectRatio: Math.max(0.75, Math.min(aspectRatio, 1.6)) },
                      ]}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  </View>
                ) : null}
              </View>
            </View>

            {/* Reply Composer */}
            <View style={styles.threadRow}>
              <View style={styles.avatarRail}>
                <Image
                  source={
                    user?.imageUrl
                      ? { uri: user.imageUrl }
                      : require("@/assets/images/kribb.png")
                  }
                  style={styles.avatar}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={styles.composerThreadLine} />
                <Image
                  source={
                    user?.imageUrl
                      ? { uri: user.imageUrl }
                      : require("@/assets/images/kribb.png")
                  }
                  style={styles.miniAvatar}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              </View>

              <View style={styles.composerCol}>
                <Text style={styles.myHandle}>{myHandle}</Text>

                <TextInput
                  ref={inputRef}
                  value={replyText}
                  onChangeText={setReplyText}
                  placeholder={`Reply to ${replyPlaceholderHandle}...`}
                  placeholderTextColor={COLORS.textSecondary}
                  multiline
                  textAlignVertical="top"
                  style={styles.replyInput}
                  maxLength={500}
                />

                {replyImageUri ? (
                  <View style={styles.replyPreviewWrap}>
                    <Image
                      source={{ uri: replyImageUri }}
                      style={styles.replyPreviewImage}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      onPress={() => setReplyImageUri(null)}
                      accessibilityRole="button"
                      accessibilityLabel="Remove reply photo"
                      style={styles.removeImageBtn}
                    >
                      <IconX
                        size={15}
                        color={COLORS.textPure}
                        strokeWidth={2.2}
                      />
                    </TouchableOpacity>
                  </View>
                ) : null}

                <View style={styles.mediaRow}>
                  <TouchableOpacity
                    onPress={handlePickImage}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Add photo to reply"
                    style={styles.mediaBtn}
                  >
                    <IconPhoto
                      size={22}
                      color={COLORS.textSecondary}
                      strokeWidth={1.75}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleTakePhoto}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Take photo for reply"
                    style={styles.mediaBtn}
                  >
                    <IconCamera
                      size={22}
                      color={COLORS.textSecondary}
                      strokeWidth={1.75}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={styles.addAnotherHint}>Add another reply</Text>
              </View>
            </View>

            {/* Existing Replies */}
            {isLoading || comments.length > 0 ? (
              <View style={styles.repliesSection}>
                <Text style={styles.repliesHeading}>
                  Replies {comments.length > 0 ? `(${comments.length})` : ""}
                </Text>

                {isLoading ? (
                  <View style={styles.loadingWrap}>
                    <InstagramLoader size={28} />
                  </View>
                ) : (
                  comments.map((comment: any) => (
                    <View key={comment.id} style={styles.commentRow}>
                      <Image
                        source={{
                          uri:
                            comment.user_profiles?.avatar_url ||
                            "https://i.pravatar.cc/80?img=1",
                        }}
                        style={styles.commentAvatar}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                      <View style={styles.commentBody}>
                        <Text style={styles.commentAuthor}>
                          {comment.user_profiles?.nickname ||
                            comment.user_profiles?.username ||
                            "Style Explorer"}
                        </Text>
                        {comment.content ? (
                          <Text style={styles.commentText}>
                            {comment.content}
                          </Text>
                        ) : null}
                        {comment.image_url ? (
                          <Image
                            source={{ uri: comment.image_url }}
                            style={styles.commentImage}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                          />
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Action Bar */}
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <Text style={styles.bottomHint}>Anyone on Explore can reply</Text>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!canPost}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Post reply"
              style={[
                styles.postButton,
                canPost ? styles.postButtonActive : styles.postButtonDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.ctaWhiteText} />
              ) : (
                <Text
                  style={[
                    styles.postButtonText,
                    canPost
                      ? styles.postButtonTextActive
                      : styles.postButtonTextDisabled,
                  ]}
                >
                  Post
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: "#101010",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderHairline,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.textPure,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  threadRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  avatarRail: {
    alignItems: "center",
    width: 40,
    marginRight: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.bgHover,
  },
  postThreadLine: {
    width: 2,
    flex: 1,
    minHeight: 18,
    backgroundColor: COLORS.borderHairline,
    borderRadius: 1,
    marginTop: 6,
    marginBottom: 6,
  },
  composerThreadLine: {
    width: 2,
    flex: 1,
    minHeight: 28,
    backgroundColor: COLORS.borderHairline,
    borderRadius: 1,
    marginVertical: 8,
  },
  miniAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    opacity: 0.45,
    backgroundColor: COLORS.bgHover,
  },
  postCol: {
    flex: 1,
    paddingBottom: 16,
  },
  authorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    marginBottom: 4,
  },
  authorName: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
  },
  authorHandle: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  postTime: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginLeft: "auto",
  },
  postCaption: {
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FONTS.regular,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  postImageWrap: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.borderHairline,
    backgroundColor: COLORS.bgElevated,
  },
  postImage: {
    width: "100%",
    maxHeight: 280,
  },
  composerCol: {
    flex: 1,
    paddingBottom: 4,
  },
  myHandle: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  replyInput: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: FONTS.regular,
    color: COLORS.textPrimary,
    minHeight: 48,
    paddingTop: 2,
    paddingBottom: 8,
  },
  replyPreviewWrap: {
    marginTop: 4,
    marginBottom: 10,
    position: "relative",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.borderHairline,
    backgroundColor: COLORS.bgElevated,
  },
  replyPreviewImage: {
    width: "100%",
    height: 200,
  },
  removeImageBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  mediaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 2,
    marginBottom: 14,
  },
  mediaBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  addAnotherHint: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
  },
  repliesSection: {
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderHairline,
    gap: 12,
  },
  repliesHeading: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  loadingWrap: {
    paddingVertical: 18,
    alignItems: "center",
  },
  commentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  commentAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.bgHover,
  },
  commentBody: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: COLORS.borderGlassSoft,
    borderRadius: 14,
    padding: 10,
  },
  commentAuthor: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 19,
    fontFamily: FONTS.regular,
    color: "#B8C0C8",
  },
  commentImage: {
    width: "100%",
    height: 160,
    borderRadius: 10,
    marginTop: 8,
    backgroundColor: COLORS.bgElevated,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    backgroundColor: "#101010",
  },
  bottomHint: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  postButton: {
    minWidth: 74,
    height: 36,
    borderRadius: 999,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  postButtonActive: {
    backgroundColor: COLORS.ctaWhite,
  },
  postButtonDisabled: {
    backgroundColor: COLORS.bgSubtle,
  },
  postButtonText: {
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  postButtonTextActive: {
    color: COLORS.ctaWhiteText,
  },
  postButtonTextDisabled: {
    color: COLORS.textMuted,
  },
});
