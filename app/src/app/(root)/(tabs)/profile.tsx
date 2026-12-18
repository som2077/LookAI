import { useRevenueCat } from "@/features/payments/model/useRevenueCat";
import { useDeleteAccount } from "@/features/profile/api/useDeleteAccount";
import { useUserProfile } from "@/features/profile/api/useProfile";
import { AddOptionsBottomSheet } from "@/features/profile/ui/AddOptionsBottomSheet";
import { HeroCardCollage } from "@/features/profile/ui/HeroCardCollage";
import { Text } from "@/features/profile/ui/SectionPrimitives";
import { useCommunityPosts } from "@/features/social/api/useCommunityPosts";
import {
  subscribeToWardrobeRealtime,
  useUserWardrobeStore,
} from "@/features/wardrobe/model/user-wardrobe-store";
import {
  getFCMToken,
  requestUserPermission,
} from "@/shared/notifications/firebase-service";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { useUIStore } from "@/shared/ui/ui-store";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import { useAuth, useUser } from "@/shared/auth";
import { useIsFocused } from "@react-navigation/native";
import {
  IconActivity,
  IconArrowLeft,
  IconBell,
  IconBookmark,
  IconCalendar,
  IconChevronRight,
  IconDiamond,
  IconEye,
  IconFileText,
  IconHeartFilled,
  IconHanger,
  IconHistory,
  IconLogout,
  IconMail,
  IconMenu2,
  IconMessage,
  IconPlus,
  IconReceipt,
  IconSearch,
  IconShield,
  IconTrash,
  IconUserCircle,
  IconX,
} from "@tabler/icons-react-native";
import { BlurView } from "expo-blur";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { Image as ExpoImage } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text as RNText,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// ─── Shared Components ───────────────────────────────────────────────────────

const CustomSwitch = ({
  value,
  onValueChange,
}: {
  value: boolean;
  onValueChange: (val: boolean) => void;
}) => {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        backgroundColor: value ? "#FFFFFF" : "#2F3336",
        justifyContent: "center",
        paddingHorizontal: 2,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: value ? "#0F1419" : "#FFFFFF",
          alignSelf: value ? "flex-end" : "flex-start",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 2,
          // elevation: 2,
        }}
      />
    </Pressable>
  );
};

const DeleteAccountModal = ({
  visible,
  onClose,
  onConfirm,
  isDeleting,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}) => (
  <Modal visible={visible} transparent animationType="fade">
    <View
      style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <View
        style={{
          backgroundColor: "#16181C",
          borderWidth: 1,
          borderColor: "#2F3336",
          borderRadius: 24,
          padding: 23,
          width: "100%",
          maxWidth: 450,
        }}
      >
        <Text
          style={{
            fontSize: 20,
            fontWeight: "800",
            color: "#E7E9EA",
            marginBottom: 12,
          }}
        >
          Delete Account?
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: "#8B98A5",
            lineHeight: 22,
            marginBottom: 24,
          }}
        >
          Are you sure you want to delete your account and data permanently?
          {"\n\n"}
          This action cannot be undone. Your profile, wardrobe, saved outfits,
          preferences, and all associated data will be permanently removed.
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Pressable
            onPress={onClose}
            disabled={isDeleting}
            style={{
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              backgroundColor: "#202327",
              borderWidth: 1,
              borderColor: "#2F3336",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#E7E9EA" }}>
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={onConfirm}
            disabled={isDeleting}
            style={{
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              backgroundColor: "#F4212E",
              alignItems: "center",
              opacity: isDeleting ? 0.7 : 1,
            }}
          >
            {isDeleting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text
                style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}
              >
                Delete
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);

const LogoutModal = ({
  visible,
  onClose,
  onConfirm,
  isLoggingOut,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoggingOut: boolean;
}) => (
  <Modal visible={visible} transparent animationType="fade">
    <View
      style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <View
        style={{
          backgroundColor: "#16181C",
          borderWidth: 1,
          borderColor: "#2F3336",
          borderRadius: 24,
          padding: 23,
          width: "100%",
          maxWidth: 450,
        }}
      >
        <Text
          style={{
            fontSize: 20,
            fontWeight: "800",
            color: "#E7E9EA",
            marginBottom: 12,
          }}
        >
          Logout?
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: "#8B98A5",
            lineHeight: 22,
            marginBottom: 24,
          }}
        >
          Are you sure you want to log out of your account? You will need to log
          back in to access your saved outfits and preferences.
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Pressable
            onPress={onClose}
            disabled={isLoggingOut}
            style={{
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              backgroundColor: "#202327",
              borderWidth: 1,
              borderColor: "#2F3336",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#E7E9EA" }}>
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={onConfirm}
            disabled={isLoggingOut}
            style={{
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              backgroundColor: "#EFF3F4",
              alignItems: "center",
              opacity: isLoggingOut ? 0.7 : 1,
            }}
          >
            {isLoggingOut ? (
              <ActivityIndicator color="#0F1419" size="small" />
            ) : (
              <Text
                style={{ fontSize: 15, fontWeight: "700", color: "#0F1419" }}
              >
                Logout
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PROFILE_HEADER_PADDING = 14;
const GRID_COLUMNS = 3;
const GRID_GAP = 2;
const CARD_WIDTH =
  (SCREEN_WIDTH - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
const CARD_HEIGHT = Math.round(CARD_WIDTH * (4 / 3));

const formatCompactCount = (count: number): string => {
  if (count >= 1_000_000) {
    const val = count / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (count >= 1_000) {
    const val = count / 1_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(count);
};

interface ProfileGridItem {
  id: string;
  image?: string;
  label: string;
  wears: number;
  isFavorite?: boolean;
  isSaved: boolean;
  createdAt: string;
}

const ProfileHeroHeader = ({
  displayName,
  displayUsername,
  displayAvatar,
  displayInitial,
  styleTags,
  styleBio,
  itemsCount,
  postsCount,
  totalWears,
  onAddClothes,
  onEditProfile,
}: {
  displayName: string;
  displayUsername: string;
  displayAvatar?: string;
  displayInitial: string;
  styleTags: string[];
  styleBio: string;
  itemsCount: number;
  postsCount: number;
  totalWears: number;
  onAddClothes: () => void;
  onEditProfile: () => void;
}) => {
  const isJest =
    typeof process !== "undefined" && Boolean(process.env?.JEST_WORKER_ID);
  const headingOpacity = useSharedValue(isJest ? 1 : 0);
  const headingY = useSharedValue(isJest ? 0 : 12);

  useEffect(() => {
    if (typeof process !== "undefined" && process.env?.JEST_WORKER_ID) {
      headingOpacity.value = 1;
      headingY.value = 0;
      return;
    }

    headingOpacity.value = withDelay(180, withTiming(1, { duration: 400 }));
    headingY.value = withDelay(
      180,
      withSpring(0, { damping: 16, stiffness: 130, mass: 0.9 }),
    );

    return () => {
      cancelAnimation(headingOpacity);
      cancelAnimation(headingY);
    };
  }, [headingOpacity, headingY]);

  const headingAnimatedStyle = useAnimatedStyle(() => ({
    opacity: headingOpacity.value,
    transform: [{ translateY: headingY.value }],
    alignItems: "center",
    width: "100%",
  }));

  return (
    <View style={{ alignItems: "center", paddingTop: 6, paddingBottom: 0 }}>
      {/* Single Profile Photo Card */}
      <HeroCardCollage
        displayAvatar={displayAvatar}
        displayInitial={displayInitial}
        onEditProfile={onEditProfile}
      />

      {/* Delayed Fade-In Centered Heading, Bio & Round Arrow Action Button */}
      <Animated.View style={headingAnimatedStyle}>
        <RNText
          numberOfLines={1}
          style={{
            marginTop: 12,
            fontSize: 22,
            fontFamily: "Inter_700Bold",
            color: "#FFFFFF",
            textAlign: "center",
            letterSpacing: -0.3,
            paddingHorizontal: 24,
          }}
        >
          {displayName}
        </RNText>

        <RNText
          numberOfLines={1}
          style={{
            marginTop: 2,
            fontSize: 14,
            fontFamily: "Inter_400Regular",
            color: "#8B98A5",
            textAlign: "center",
          }}
        >
          {displayUsername}
        </RNText>

        {/* Orange Accent Hashtags */}
        <View style={heroStyles.tagsRow}>
          {styleTags.map((tag) => (
            <RNText key={tag} style={heroStyles.tagText}>
              {tag}
            </RNText>
          ))}
        </View>

        {/* Centered Bio */}
        <RNText
          numberOfLines={2}
          style={{
            marginTop: 8,
            paddingHorizontal: 34,
            fontSize: 13,
            lineHeight: 19,
            fontFamily: "Inter_400Regular",
            color: "#D1D5DB",
            textAlign: "center",
          }}
        >
          {styleBio}
        </RNText>
      </Animated.View>

      {/* 3-Column Centered Stats */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-evenly",
          alignItems: "center",
          width: "100%",
          paddingHorizontal: 18,
          marginTop: 18,
        }}
      >
        <View style={{ alignItems: "center", minWidth: 68 }}>
          <RNText
            style={{
              fontSize: 19,
              fontFamily: "Inter_700Bold",
              color: "#FFFFFF",
            }}
          >
            {itemsCount}
          </RNText>
          <RNText
            style={{
              fontSize: 12,
              fontFamily: "Inter_500Medium",
              color: "#9CA3AF",
              marginTop: 2,
            }}
          >
            Items
          </RNText>
        </View>

        <View style={{ alignItems: "center", minWidth: 68 }}>
          <RNText
            style={{
              fontSize: 19,
              fontFamily: "Inter_700Bold",
              color: "#FFFFFF",
            }}
          >
            {postsCount}
          </RNText>
          <RNText
            style={{
              fontSize: 12,
              fontFamily: "Inter_500Medium",
              color: "#9CA3AF",
              marginTop: 2,
            }}
          >
            Posts
          </RNText>
        </View>

        <View style={{ alignItems: "center", minWidth: 68 }}>
          <RNText
            style={{
              fontSize: 19,
              fontFamily: "Inter_700Bold",
              color: "#FFFFFF",
            }}
          >
            {totalWears}
          </RNText>
          <RNText
            style={{
              fontSize: 12,
              fontFamily: "Inter_500Medium",
              color: "#9CA3AF",
              marginTop: 2,
            }}
          >
            Wears
          </RNText>
        </View>
      </View>

      {/* Two Equal Action Buttons */}
      <View
        style={{
          flexDirection: "row",
          gap: 10,
          width: "100%",
          paddingHorizontal: PROFILE_HEADER_PADDING,
          marginTop: 18,
        }}
      >
        <Pressable
          onPress={onAddClothes}
          style={{
            flex: 1,
            height: 44,
            borderRadius: 12,
            backgroundColor: "#E5192D",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <RNText
            style={{
              fontSize: 14,
              fontFamily: "Inter_700Bold",
              color: "#FFFFFF",
            }}
          >
            Add Clothes
          </RNText>
        </Pressable>

        <Pressable
          onPress={onEditProfile}
          style={{
            flex: 1,
            height: 44,
            borderRadius: 12,
            backgroundColor: "#202226",
            borderWidth: 1,
            borderColor: "rgba(255, 255, 255, 0.08)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <RNText
            style={{
              fontSize: 14,
              fontFamily: "Inter_700Bold",
              color: "#FFFFFF",
            }}
          >
            Edit Profile
          </RNText>
        </Pressable>
      </View>

      <View
        style={{
          width: "100%",
          height: StyleSheet.hairlineWidth,
          backgroundColor: "rgba(255, 255, 255, 0.10)",
          marginTop: 16,
        }}
      />
    </View>
  );
};

const heroStyles = StyleSheet.create({
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
    paddingHorizontal: 24,
  },
  tagText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#E07A3A",
  },
});

// ─── Profile Settings UI ───────────────────────────────────────────────────────

interface SettingsRowConfig {
  id: string;
  title: string;
  subtitle?: string;
  valueText?: string;
  icon: React.ReactNode;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  danger?: boolean;
}

interface SettingsSectionConfig {
  id: string;
  title: string;
  rows: SettingsRowConfig[];
}

const ProfileScreenUI = ({
  router,
  isPro,
  notificationsEnabled,
  setNotificationsEnabled,
  handleDeleteAccount,
  isLoggingOut,
  isDeletingAccount,
  onLogoutPress,
  searchQuery,
}: {
  router: ReturnType<typeof useRouter>;
  isPro: boolean;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (val: boolean) => void;
  handleDeleteAccount: () => void;
  isLoggingOut: boolean;
  isDeletingAccount: boolean;
  onLogoutPress: () => void;
  searchQuery: string;
}) => {
  const sections = useMemo<SettingsSectionConfig[]>(
    () => [
      {
        id: "account",
        title: "Your account",
        rows: [
          {
            id: "personal-details",
            title: "Look AI Account",
            subtitle:
              "Personal details, body profile, style preferences & appearance",
            icon: (
              <IconUserCircle size={24} color="#FFFFFF" strokeWidth={1.7} />
            ),
            onPress: () => router.push("/(root)/personal-details" as never),
          },
        ],
      },
      {
        id: "usage",
        title: "How you use Look AI",
        rows: [
          {
            id: "saved",
            title: "Saved",
            icon: <IconBookmark size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => router.push("/(root)/(wardrobe)/saved" as never),
          },
          {
            id: "scan-history",
            title: "Scan history",
            icon: <IconHistory size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => router.push("/(root)/scan-history" as never),
          },
          {
            id: "activity",
            title: "Your activity & score",
            icon: <IconActivity size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => router.push("/(root)/(analytics)/score" as never),
          },
          {
            id: "notifications",
            title: "Notifications",
            icon: <IconBell size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => router.push("/(root)/notifications" as never),
            rightElement: (
              <CustomSwitch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
              />
            ),
          },
          {
            id: "calendar",
            title: "Outfit calendar",
            icon: <IconCalendar size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => router.push("/(root)/calendar" as never),
          },
        ],
      },
      {
        id: "subscriptions",
        title: "Subscriptions",
        rows: [
          {
            id: "pro",
            title: "Look AI Pro",
            valueText: isPro ? "Active" : "Not subscribed",
            icon: <IconDiamond size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => {
              mixpanelAnalytics.captureEvent("upgrade_clicked", {
                source: "profile_settings",
              });
              router.push("/(root)/(subscription)/subscription" as never);
            },
          },
          {
            id: "manage-subscription",
            title: "All subscriptions",
            icon: <IconReceipt size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () =>
              router.push(
                "/(root)/(subscription)/manage-subscription" as never,
              ),
          },
        ],
      },
      {
        id: "support",
        title: "More info and support",
        rows: [
          {
            id: "feature",
            title: "Request a feature",
            icon: <IconMessage size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => Linking.openURL("https://tally.so/r/9qx7e1"),
          },
          {
            id: "support-email",
            title: "Support email",
            icon: <IconMail size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () =>
              Linking.openURL(
                "mailto:somgoutam0@gmail.com?subject=Look AI Support&body=Hi Look AI Team,",
              ),
          },
          {
            id: "terms",
            title: "Terms and Conditions",
            icon: <IconFileText size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => Linking.openURL("https://www.look-ai.app/tos"),
          },
          {
            id: "privacy",
            title: "Privacy Policy",
            icon: <IconShield size={23} color="#FFFFFF" strokeWidth={1.7} />,
            onPress: () => Linking.openURL("https://www.look-ai.app/privacy"),
          },
        ],
      },
      {
        id: "login",
        title: "Login",
        rows: [
          {
            id: "logout",
            title: "Log out",
            danger: true,
            icon: isLoggingOut ? (
              <ActivityIndicator size="small" color="#F4212E" />
            ) : (
              <IconLogout size={23} color="#F4212E" strokeWidth={1.7} />
            ),
            onPress: onLogoutPress,
            rightElement: null,
          },
          {
            id: "delete",
            title: "Delete account",
            danger: true,
            icon: isDeletingAccount ? (
              <ActivityIndicator size="small" color="#F4212E" />
            ) : (
              <IconTrash size={23} color="#F4212E" strokeWidth={1.7} />
            ),
            onPress: isDeletingAccount ? undefined : handleDeleteAccount,
            rightElement: null,
          },
        ],
      },
    ],
    [
      router,
      isPro,
      notificationsEnabled,
      setNotificationsEnabled,
      isLoggingOut,
      isDeletingAccount,
      onLogoutPress,
      handleDeleteAccount,
    ],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleSections = useMemo(() => {
    if (!normalizedQuery) return sections;
    return sections
      .map((sec) => ({
        ...sec,
        rows: sec.rows.filter(
          (r) =>
            r.title.toLowerCase().includes(normalizedQuery) ||
            (r.subtitle &&
              r.subtitle.toLowerCase().includes(normalizedQuery)) ||
            sec.title.toLowerCase().includes(normalizedQuery),
        ),
      }))
      .filter((sec) => sec.rows.length > 0);
  }, [sections, normalizedQuery]);

  return (
    <View>
      {visibleSections.length === 0 ? (
        <View style={{ alignItems: "center", paddingVertical: 48 }}>
          <RNText
            style={{
              fontSize: 14,
              fontFamily: "Inter_500Medium",
              color: "#8B98A5",
            }}
          >
            No settings matching &ldquo;{searchQuery}&rdquo;
          </RNText>
        </View>
      ) : (
        visibleSections.map((section, idx) => (
          <View key={section.id}>
            {idx > 0 ? (
              <View
                style={{
                  height: 5,
                  backgroundColor: "rgba(255, 255, 255, 0.06)",
                  marginTop: 6,
                }}
              />
            ) : null}

            <RNText
              style={{
                fontSize: 13,
                fontFamily: "Inter_600SemiBold",
                color: "#9CA3AF",
                paddingHorizontal: 16,
                paddingTop: 14,
                paddingBottom: 6,
              }}
            >
              {section.title}
            </RNText>

            {section.rows.map((row) => (
              <TouchableOpacity
                key={row.id}
                onPress={row.onPress}
                activeOpacity={row.onPress ? 0.65 : 1}
                disabled={!row.onPress && row.rightElement === undefined}
                style={settingsStyles.row}
              >
                <View style={settingsStyles.iconWrap}>{row.icon}</View>

                <View style={settingsStyles.textWrap}>
                  <RNText
                    style={[
                      settingsStyles.rowTitle,
                      row.danger ? settingsStyles.rowTitleDanger : null,
                    ]}
                  >
                    {row.title}
                  </RNText>
                  {row.subtitle ? (
                    <RNText style={settingsStyles.rowSubtitle}>
                      {row.subtitle}
                    </RNText>
                  ) : null}
                </View>

                {row.rightElement !== undefined ? (
                  <View style={settingsStyles.rightWrap}>
                    {row.rightElement}
                  </View>
                ) : (
                  <View style={settingsStyles.rightWrap}>
                    {row.valueText ? (
                      <RNText style={settingsStyles.valueText}>
                        {row.valueText}
                      </RNText>
                    ) : null}
                    <IconChevronRight
                      size={19}
                      color="#9CA3AF"
                      strokeWidth={1.8}
                    />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))
      )}

      {/* Version Display */}
      <View
        style={{
          alignItems: "center",
          marginTop: 16,
          paddingTop: 20,
          paddingBottom: 12,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: "rgba(255, 255, 255, 0.08)",
        }}
      >
        <RNText
          style={{
            fontSize: 13,
            fontFamily: "Inter_600SemiBold",
            color: "#8B98A5",
            letterSpacing: 0.2,
          }}
        >
          Look AI
        </RNText>
        <View
          style={{
            marginTop: 6,
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: "rgba(255, 255, 255, 0.06)",
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: "rgba(255, 255, 255, 0.10)",
          }}
        >
          <RNText
            style={{
              fontSize: 11.5,
              fontFamily: "Inter_500Medium",
              color: "#71767B",
              letterSpacing: 0.3,
            }}
          >
            Version{" "}
            {Constants.expoConfig?.version ??
              Application.nativeApplicationVersion ??
              "4.2.9"}
          </RNText>
        </View>
      </View>
    </View>
  );
};

const settingsStyles = StyleSheet.create({
  row: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  textWrap: {
    flex: 1,
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: "#FFFFFF",
  },
  rowTitleDanger: {
    color: "#F4212E",
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
    marginTop: 2,
  },
  rightWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  valueText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
  },
});

// ─── Main Profile Screen ───────────────────────────────────────────────────────

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const setTabBarVisible = useUIStore((state) => state.setTabBarVisible);
  const { signOut } = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<"wardrobe" | "settings">(
    params.tab === "settings" ? "settings" : "wardrobe",
  );
  useEffect(() => {
    if (params.tab === "wardrobe" || params.tab === "settings") {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  useEffect(() => {
    setTabBarVisible(!(isFocused && activeTab === "settings"));
  }, [isFocused, activeTab, setTabBarVisible]);

  useEffect(() => {
    return () => {
      setTabBarVisible(true);
    };
  }, [setTabBarVisible]);

  const { onScroll: hideTabBarOnScroll } = useScrollToHideTabBar({
    enabled: activeTab === "wardrobe",
  });

  const { supabase } = useSupabase();
  const { isPro } = useRevenueCat();
  const { data: userProfile } = useUserProfile();
  const userItems = useUserWardrobeStore((s) => s.items);
  const syncWithDatabase = useUserWardrobeStore((s) => s.syncWithDatabase);
  const isSyncing = useUserWardrobeStore((s) => s.isSyncing);
  const { posts } = useCommunityPosts();
  const { deleteAccount, isDeleting: isDeletingAccount } = useDeleteAccount();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [selectedSavedImage, setSelectedSavedImage] = useState<string | null>(
    null,
  );
  const [settingsSearchQuery, setSettingsSearchQuery] = useState("");
  const [settingsHeaderHeight, setSettingsHeaderHeight] = useState(
    insets.top + 106,
  );

  useEffect(() => {
    if (!user?.id) return;
    syncWithDatabase(user.id);
    const unsubscribe = subscribeToWardrobeRealtime(user.id);
    return () => {
      unsubscribe();
    };
  }, [user?.id, syncWithDatabase]);

  useEffect(() => {
    if (!user) return;
    async function loadSettings() {
      if (!user) return;
      const { data } = await supabase
        .from("user_profiles")
        .select("notifications_enabled")
        .eq("user_id", user.id)
        .single();

      // We check undefined because the column might not exist yet
      if (
        data &&
        data.notifications_enabled !== undefined &&
        data.notifications_enabled !== null
      ) {
        setNotificationsEnabled(data.notifications_enabled);
      }
    }
    loadSettings();
  }, [user, supabase]);

  const handleToggleNotifications = async (val: boolean) => {
    setNotificationsEnabled(val); // optimistic update
    if (!user) return;

    try {
      let fcm_token = null;
      if (val) {
        const hasPermission = await requestUserPermission();
        if (hasPermission) {
          fcm_token = await getFCMToken();
        } else {
          Alert.alert(
            "Permission Required",
            "Please enable notifications in your phone settings.",
          );
          setNotificationsEnabled(false); // revert
          return;
        }
      }

      const updates: any = { notifications_enabled: val };
      if (fcm_token) updates.fcm_token = fcm_token;

      if (!user) return;
      const { error } = await supabase
        .from("user_profiles")
        .update(updates)
        .eq("user_id", user.id);

      if (error) {
        console.error("Failed to update notification settings", error);
      }
    } catch (e) {
      console.error(e);
      setNotificationsEnabled(!val);
    }
  };

  const onLogoutPress = () => setShowLogoutModal(true);

  const confirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const handleDeleteAccount = () => setShowDeleteModal(true);

  const confirmDeleteAccount = async () => {
    try {
      await deleteAccount();
      setShowDeleteModal(false);
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Failed to delete account");
    }
  };

  const displayName = userProfile?.nickname || user?.fullName || "Your Name";
  const displayUsername =
    userProfile?.username ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "lookai";
  const displayAvatar = user?.imageUrl || userProfile?.avatar_url;
  const displayInitial = displayName.charAt(0).toUpperCase();

  const styleTags = useMemo(() => {
    const prefs = userProfile?.style_preferences;
    if (Array.isArray(prefs) && prefs.length > 0) {
      return prefs
        .slice(0, 3)
        .map((pref) => `#${pref.trim().replace(/\s+/g, "")}`)
        .filter((t) => t.length > 1);
    }
    return ["#Style", "#Wardrobe", "#LookAI"];
  }, [userProfile?.style_preferences]);

  const styleBio = useMemo(() => {
    const prefs = userProfile?.style_preferences;
    if (Array.isArray(prefs) && prefs.length > 0) {
      return `Curating ${prefs.slice(0, 2).join(" & ").toLowerCase()} looks and daily wardrobe inspiration`;
    }
    return "Curating daily looks & wardrobe pieces with Look AI";
  }, [userProfile?.style_preferences]);

  const postsCount = useMemo(
    () => (user?.id ? posts.filter((p) => p.user_id === user.id).length : 0),
    [posts, user?.id],
  );
  const totalWears = useMemo(
    () => userItems.reduce((sum, item) => sum + (item.wearCount ?? 0), 0),
    [userItems],
  );

  const gridItems = useMemo<ProfileGridItem[]>(() => {
    const mapped = userItems.map<ProfileGridItem>((item) => ({
      id: item.id,
      image: item.imageUrl,
      label: item.customName || item.subCategory || item.category,
      wears: item.wearCount ?? 0,
      isFavorite: item.isFavorite,
      isSaved: false,
      createdAt: item.createdAt || new Date(0).toISOString(),
    }));

    return [...mapped].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [userItems]);

  const renderGridItem = useCallback(
    ({ item }: { item: ProfileGridItem }) => (
      <Pressable
        onPress={() => {
          if (item.isSaved) {
            setSelectedSavedImage(item.image ?? null);
          } else {
            router.push(`/(root)/cloth-details/${item.id}` as never);
          }
        }}
        style={{
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          overflow: "hidden",
          backgroundColor: "#14161A",
        }}
      >
        {item.image ? (
          <ExpoImage
            source={{ uri: item.image }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            recyclingKey={item.id}
            cachePolicy="memory-disk"
          />
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#1B1D22",
            }}
          >
            <IconHanger size={24} color="#536471" />
          </View>
        )}

        {item.wears > 0 || item.isFavorite ? (
          <LinearGradient
            colors={["transparent", "rgba(0, 0, 0, 0.55)"]}
            locations={[0.45, 1]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 7,
              paddingTop: 18,
              paddingBottom: 6,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {item.wears > 0 ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <IconEye size={13} color="#FFFFFF" strokeWidth={2} />
                <RNText
                  numberOfLines={1}
                  style={{
                    fontSize: 11.5,
                    fontFamily: "Inter_600SemiBold",
                    color: "#FFFFFF",
                  }}
                >
                  {formatCompactCount(item.wears)}
                </RNText>
              </View>
            ) : (
              <View />
            )}
            {item.isFavorite ? (
              <IconHeartFilled size={11} color="#FFFFFF" />
            ) : null}
          </LinearGradient>
        ) : null}
      </Pressable>
    ),
    [router],
  );

  const heroHeader = (
    <ProfileHeroHeader
      displayName={displayName}
      displayUsername={displayUsername}
      displayAvatar={displayAvatar}
      displayInitial={displayInitial}
      styleTags={styleTags}
      styleBio={styleBio}
      itemsCount={userItems.length}
      postsCount={postsCount}
      totalWears={totalWears}
      onAddClothes={() => router.push("/(root)/add-clothes" as never)}
      onEditProfile={() => router.push("/(root)/personal-details" as never)}
    />
  );

  return (
    <SwipeTabWrapper tabIndex={3}>
      <View style={{ flex: 1, backgroundColor: "#000000" }}>
        <StatusBar style="light" translucent backgroundColor="transparent" />
        <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
          {activeTab === "wardrobe" ? (
            <>
              {/* Profile-adaptive top ambient backdrop fading smoothly to OLED black */}
              {displayAvatar ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: insets.top + 380,
                    overflow: "hidden",
                  }}
                >
                  <ExpoImage
                    source={{ uri: displayAvatar }}
                    blurRadius={Platform.OS === "ios" ? 90 : 55}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    style={{
                      ...StyleSheet.absoluteFillObject,
                      opacity: 0.62,
                      transform: [{ scale: 1.25 }],
                    }}
                  />
                  <LinearGradient
                    colors={["transparent", "rgba(0, 0, 0, 0.45)"]}
                    start={{ x: 0.1, y: 0 }}
                    end={{ x: 0.9, y: 0.9 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                  <LinearGradient
                    colors={[
                      "rgba(0, 0, 0, 0.24)",
                      "rgba(0, 0, 0, 0.46)",
                      "rgba(0, 0, 0, 0.86)",
                      "#000000",
                      "#000000",
                    ]}
                    locations={[0, 0.36, 0.72, 0.9, 1]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                </View>
              ) : null}

              {/* Top Action Bar */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 16,
                  paddingTop: insets.top + 6,
                  paddingBottom: 4,
                }}
              >
                <Pressable
                  onPress={() => setIsAddSheetOpen(true)}
                  accessibilityLabel="Add clothes or outfit"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: "rgba(255, 255, 255, 0.10)",
                    borderWidth: 1,
                    borderColor: "rgba(255, 255, 255, 0.12)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconPlus size={19} color="#FFFFFF" strokeWidth={2.1} />
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab("settings")}
                  accessibilityLabel="Open settings"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: "rgba(255, 255, 255, 0.10)",
                    borderWidth: 1,
                    borderColor: "rgba(255, 255, 255, 0.12)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconMenu2 size={18} color="#FFFFFF" strokeWidth={2} />
                </Pressable>
              </View>

              <FlatList
                data={gridItems}
                keyExtractor={(item) => item.id}
                numColumns={GRID_COLUMNS}
                ListHeaderComponent={heroHeader}
                renderItem={renderGridItem}
                onScroll={hideTabBarOnScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                columnWrapperStyle={{
                  gap: GRID_GAP,
                }}
                contentContainerStyle={{
                  gap: GRID_GAP,
                  paddingBottom: 120,
                }}
                ListEmptyComponent={
                  isSyncing ? (
                    <View style={{ paddingVertical: 48, alignItems: "center" }}>
                      <InstagramLoader size={36} />
                    </View>
                  ) : (
                    <View
                      style={{
                        alignItems: "center",
                        paddingVertical: 42,
                        paddingHorizontal: 32,
                      }}
                    >
                      <View
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 32,
                          backgroundColor: "#181A1E",
                          borderWidth: 1,
                          borderColor: "rgba(255, 255, 255, 0.08)",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: 14,
                        }}
                      >
                        <IconHanger
                          size={28}
                          color="#8B98A5"
                          strokeWidth={1.4}
                        />
                      </View>
                      <RNText
                        style={{
                          fontSize: 16,
                          fontFamily: "Inter_700Bold",
                          color: "#FFFFFF",
                          marginBottom: 6,
                        }}
                      >
                        No items yet
                      </RNText>
                      <RNText
                        style={{
                          fontSize: 13,
                          fontFamily: "Inter_400Regular",
                          color: "#8B98A5",
                          textAlign: "center",
                          lineHeight: 19,
                          marginBottom: 16,
                        }}
                      >
                        Add your clothes to see your wardrobe grid and build
                        outfits.
                      </RNText>
                      <Pressable
                        onPress={() =>
                          router.push("/(root)/add-clothes" as never)
                        }
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "#EFF3F4",
                          borderRadius: 20,
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                        }}
                      >
                        <IconPlus size={15} color="#0F1419" strokeWidth={2.5} />
                        <RNText
                          style={{
                            fontSize: 13,
                            fontFamily: "Inter_700Bold",
                            color: "#0F1419",
                          }}
                        >
                          Add Item
                        </RNText>
                      </Pressable>
                    </View>
                  )
                }
              />
            </>
          ) : (
            <View style={{ flex: 1 }}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingTop: settingsHeaderHeight + 4,
                  paddingBottom: 32,
                }}
              >
                <ProfileScreenUI
                  router={router}
                  isPro={isPro}
                  notificationsEnabled={notificationsEnabled}
                  setNotificationsEnabled={handleToggleNotifications}
                  handleDeleteAccount={handleDeleteAccount}
                  isLoggingOut={isLoggingOut}
                  isDeletingAccount={isDeletingAccount}
                  onLogoutPress={onLogoutPress}
                  searchQuery={settingsSearchQuery}
                />
              </ScrollView>

              {/* Sticky Frosted-Glass Settings Header & Search Bar */}
              <View
                onLayout={(e) => {
                  const h = e.nativeEvent.layout.height;
                  if (h > 0 && Math.abs(h - settingsHeaderHeight) > 1) {
                    setSettingsHeaderHeight(h);
                  }
                }}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  zIndex: 20,
                  overflow: "hidden",
                  backgroundColor: "transparent",
                  paddingTop: insets.top,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: "rgba(255, 255, 255, 0.14)",
                }}
              >
                <BlurView
                  intensity={Platform.OS === "ios" ? 80 : 20}
                  tint={
                    Platform.OS === "ios"
                      ? "systemUltraThinMaterialDark"
                      : "dark"
                  }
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

                {/* Top Action Bar */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                  }}
                >
                  <Pressable
                    onPress={() => {
                      setSettingsSearchQuery("");
                      setActiveTab("wardrobe");
                    }}
                    accessibilityLabel="Back to profile"
                    hitSlop={10}
                    style={{ paddingRight: 16, paddingVertical: 2 }}
                  >
                    <IconArrowLeft size={23} color="#FFFFFF" strokeWidth={2} />
                  </Pressable>
                  <RNText
                    style={{
                      fontSize: 19,
                      fontFamily: "Inter_700Bold",
                      color: "#FFFFFF",
                    }}
                  >
                    Settings and activity
                  </RNText>
                </View>

                {/* Glassy Search Bar */}
                <View
                  style={{
                    marginHorizontal: 16,
                    marginBottom: 10,
                    height: 42,
                    borderRadius: 12,
                    backgroundColor: "#101010",
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 14,
                    gap: 10,
                  }}
                >
                  <IconSearch size={18} color="#B4BDC6" strokeWidth={2} />
                  <TextInput
                    value={settingsSearchQuery}
                    onChangeText={setSettingsSearchQuery}
                    placeholder="Search"
                    placeholderTextColor="#9CA3AF"
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontFamily: "Inter_400Regular",
                      color: "#FFFFFF",
                      paddingVertical: 0,
                    }}
                  />
                  {settingsSearchQuery ? (
                    <Pressable
                      onPress={() => setSettingsSearchQuery("")}
                      hitSlop={8}
                    >
                      <IconX size={16} color="#9CA3AF" strokeWidth={2} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          )}

          {/* Black Glossy Add Options Bottom Sheet */}
          <AddOptionsBottomSheet
            visible={isAddSheetOpen}
            onClose={() => setIsAddSheetOpen(false)}
            onSelectRoute={(route) => router.push(route as never)}
          />

          {/* Saved Image Preview Modal */}
          <Modal
            visible={!!selectedSavedImage}
            transparent
            animationType="fade"
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.95)",
                justifyContent: "center",
              }}
            >
              <Pressable
                onPress={() => setSelectedSavedImage(null)}
                style={{
                  position: "absolute",
                  top: 50,
                  right: 20,
                  zIndex: 10,
                  padding: 8,
                  backgroundColor: "rgba(255,255,255,0.1)",
                  borderRadius: 20,
                }}
              >
                <IconX size={24} color="#FFFFFF" strokeWidth={2} />
              </Pressable>
              {selectedSavedImage ? (
                <ExpoImage
                  source={{ uri: selectedSavedImage }}
                  style={{ width: "100%", height: "80%" }}
                  contentFit="contain"
                />
              ) : null}
            </View>
          </Modal>

          <DeleteAccountModal
            visible={showDeleteModal}
            onClose={() => setShowDeleteModal(false)}
            onConfirm={confirmDeleteAccount}
            isDeleting={isDeletingAccount}
          />
          <LogoutModal
            visible={showLogoutModal}
            onClose={() => setShowLogoutModal(false)}
            onConfirm={confirmLogout}
            isLoggingOut={isLoggingOut}
          />
        </SafeAreaView>
      </View>
    </SwipeTabWrapper>
  );
}
