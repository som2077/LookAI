import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import {
  pickImageFromLibrary,
  takePhotoWithCamera,
} from "@/features/social/model/commentMedia";
import { useUser } from "@/shared/auth";
import { FONTS } from "@/shared/constants/fonts";
import { COLORS } from "@/shared/theme/tokens";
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

export interface CreatePostSheetProps {
  visible: boolean;
  uploading: boolean;
  initialImageUri?: string | null;
  onClose: () => void;
  onSubmit: (imageUri: string, caption: string) => Promise<boolean>;
}

export function CreatePostSheet({
  visible,
  uploading,
  initialImageUri = null,
  onClose,
  onSubmit,
}: CreatePostSheetProps) {
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = useOnboardingState((s) => s.username);
  const nickname = useOnboardingState((s) => s.nickname);

  const [caption, setCaption] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(initialImageUri);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (initialImageUri) {
      setImageUri(initialImageUri);
    }
  }, [initialImageUri]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [visible]);

  const handleClose = () => {
    if (uploading) return;
    Keyboard.dismiss();
    onClose();
  };

  const handlePickFromLibrary = async () => {
    const uri = await pickImageFromLibrary();
    if (uri) setImageUri(uri);
  };

  const handleTakePhoto = async () => {
    const uri = await takePhotoWithCamera();
    if (uri) setImageUri(uri);
  };

  const canPost = (caption.trim().length > 0 || Boolean(imageUri)) && !uploading;

  const handlePost = async () => {
    if (!canPost) return;
    const success = await onSubmit(imageUri || "", caption.trim());
    if (success) {
      setCaption("");
      setImageUri(null);
      Keyboard.dismiss();
      onClose();
    }
  };

  const displayHandle =
    username ||
    user?.username ||
    nickname ||
    user?.firstName ||
    "you";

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
        {/* Top Bar */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={handleClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close composer"
              style={styles.closeBtn}
            >
              <IconX size={22} color={COLORS.textPure} strokeWidth={2} />
            </Pressable>
            <Text style={styles.headerTitle}>New post</Text>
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
            <View style={styles.threadRow}>
              {/* Left Avatar + Thread Rail */}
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
                <View style={styles.threadLine} />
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

              {/* Right Composer Column */}
              <View style={styles.composerCol}>
                <Text style={styles.username}>{displayHandle}</Text>

                <TextInput
                  ref={inputRef}
                  value={caption}
                  onChangeText={setCaption}
                  placeholder="What's new?"
                  placeholderTextColor={COLORS.textSecondary}
                  multiline
                  textAlignVertical="top"
                  style={styles.textInput}
                  maxLength={500}
                />

                {imageUri ? (
                  <View style={styles.previewWrap}>
                    <Image
                      source={{ uri: imageUri }}
                      style={styles.previewImage}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      onPress={() => setImageUri(null)}
                      accessibilityRole="button"
                      accessibilityLabel="Remove image"
                      style={styles.removeImageBtn}
                    >
                      <IconX size={15} color={COLORS.textPure} strokeWidth={2.2} />
                    </TouchableOpacity>
                  </View>
                ) : null}

                {/* Attachment Actions */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={handlePickFromLibrary}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Add photo from library"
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
                    accessibilityLabel="Take a photo"
                    style={styles.mediaBtn}
                  >
                    <IconCamera
                      size={22}
                      color={COLORS.textSecondary}
                      strokeWidth={1.75}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={styles.threadHint}>Share a look with Explore</Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Bar */}
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <Text style={styles.bottomHint}>Anyone on Explore can reply</Text>

            <TouchableOpacity
              onPress={handlePost}
              disabled={!canPost}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Post"
              style={[
                styles.postButton,
                canPost ? styles.postButtonActive : styles.postButtonDisabled,
              ]}
            >
              {uploading ? (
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
    paddingTop: 18,
    paddingBottom: 24,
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
  threadLine: {
    width: 2,
    flex: 1,
    minHeight: 36,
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
  composerCol: {
    flex: 1,
    paddingBottom: 4,
  },
  username: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  textInput: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: FONTS.regular,
    color: COLORS.textPrimary,
    minHeight: 56,
    paddingTop: 2,
    paddingBottom: 10,
  },
  previewWrap: {
    marginTop: 6,
    marginBottom: 10,
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.borderHairline,
    backgroundColor: COLORS.bgElevated,
  },
  previewImage: {
    width: "100%",
    height: 240,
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
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 4,
    marginBottom: 16,
  },
  mediaBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  threadHint: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    marginTop: 2,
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
