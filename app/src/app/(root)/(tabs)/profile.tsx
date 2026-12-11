import { useDeleteAccount } from "@/features/profile/api/useDeleteAccount";
import { useUserProfile } from "@/features/profile/api/useProfile";
import LearningsPills from "@/features/profile/ui/LearningsPills";
import {
  CardContainer,
  ListItem,
  SectionTitle,
  Text,
} from "@/features/profile/ui/SectionPrimitives";
import {
  getFCMToken,
  requestUserPermission,
} from "@/shared/notifications/firebase-service";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { WardrobeView } from "@/features/wardrobe/ui/WardrobeView";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import { useScrollToHideTabBar } from "@/shared/ui/useScrollToHideTabBar";
import { useAuth, useUser } from "@/shared/auth";
import {
  IconBellFilled as IconBell,
  IconLogout,
  IconMailFilled as IconMail,
  IconFileTextFilled as IconNotes,
  IconShieldFilled as IconShield,
  IconMessageFilled as IconSpeakerphone,
  IconUserFilled as IconUser,
  IconTrashFilled as IconUserMinus,
} from "@tabler/icons-react-native";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Pressable,
  Text as RNText,
  ScrollView,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
        backgroundColor: value ? "#7C6AFF" : "#2F3336",
        justifyContent: "center",
        paddingHorizontal: 2,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: "#FFFFFF",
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

const ProfileHeaderBar = ({
  user,
  activeTab,
  setActiveTab,
}: {
  user: any;
  activeTab: "wardrobe" | "settings";
  setActiveTab: (tab: "wardrobe" | "settings") => void;
}) => {
  const { data: userProfile } = useUserProfile();

  const displayName = userProfile?.nickname || user?.fullName || "Your Name";
  const displayAge = userProfile?.age;
  const displayAvatar = userProfile?.avatar_url || user?.imageUrl;
  const displayInitial = displayName.charAt(0).toUpperCase();

  return (
    <View style={{ paddingHorizontal: 20, marginTop: 7 }}>
      {/* Compact User Info Card */}
      <CardContainer
        style={{
          padding: 14,
          marginBottom: 10,
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 22,
        }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 46,
            borderWidth: 2,
            borderColor: "#2F3336",
            backgroundColor: "#202327",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 14,
            overflow: "hidden",
          }}
        >
          {displayAvatar ? (
            <Image
              source={{ uri: displayAvatar }}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Text style={{ fontSize: 18, fontWeight: "700", color: "#E7E9EA" }}>
              {displayInitial}
            </Text>
          )}
        </View>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <RNText style={{ fontSize: 17, fontWeight: "700", color: "#E7E9EA" }}>
            {displayName}
          </RNText>
          {displayAge ? (
            <RNText style={{ fontSize: 13, color: "#71767B", marginTop: 2 }}>
              {displayAge} years old
            </RNText>
          ) : null}
        </View>
      </CardContainer>

      {/* Profile Segmented Tabs: Wardrobe | Settings */}
      <View
        style={{
          flexDirection: "row",
          backgroundColor: "#16181C",
          borderRadius: 16,
          padding: 4,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.08)",
        }}
      >
        {(["wardrobe", "settings"] as const).map((tabKey) => {
          const isActive = activeTab === tabKey;
          return (
            <Pressable
              key={tabKey}
              onPress={() => setActiveTab(tabKey)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: isActive ? "#EFF3F4" : "transparent",
              }}
            >
              <RNText
                style={{
                  fontSize: 14,
                  fontFamily: isActive ? "Inter_700Bold" : "Inter_500Medium",
                  color: isActive ? "#0F1419" : "#71767B",
                }}
              >
                {tabKey === "wardrobe" ? "Wardrobe" : "Settings"}
              </RNText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

// ─── Profile Settings UI ───────────────────────────────────────────────────────

const ProfileScreenUI = ({
  router,
  notificationsEnabled,
  setNotificationsEnabled,
  handleDeleteAccount,
  isLoggingOut,
  isDeletingAccount,
  onLogoutPress,
}: any) => {
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 90, marginTop: 4 }}>
      {/* Unlock Pro Card */}
      <CardContainer>
        <Pressable
          onPress={() => {
            mixpanelAnalytics.captureEvent("upgrade_clicked", { source: "profile_banner" });
            router.push("/(root)/subscription" as never);
          }}
          style={{
            width: "100%",
            height: 150,
            borderRadius: 20,
            overflow: "hidden",
            position: "relative",
            // marginBottom: 10,
          }}
        >
          <ImageBackground
            source={{
              uri: "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?q=80&w=1170&auto=format&fit=crop",
            }}
            style={{ width: "100%", height: "100%" }}
          />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              justifyContent: "center",
              alignItems: "center",
              padding: 16,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 24,
                fontWeight: "800",
                textAlign: "center",
                marginBottom: 4,
              }}
            >
              Advanced Analysis
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.9)",
                fontSize: 14,
                fontWeight: "800",
                textAlign: "center",
                marginBottom: 20,
              }}
            >
              Unlock unlimited outfit combinations.
            </Text>

            <View
              style={{
                backgroundColor: "#EFF3F4",
                paddingHorizontal: 24,
                paddingVertical: 11,
                borderRadius: 24,
              }}
            >
              <Text
                style={{ color: "#0F1419", fontSize: 14, fontWeight: "700" }}
              >
                Upgrade Now
              </Text>
            </View>
          </View>
        </Pressable>
      </CardContainer>

      {/* AI Style DNA (Phia-Signal LearningsPills) */}
      <LearningsPills />

      <View>
        {/* Account Section */}
        <SectionTitle title="Account Details" />
        <CardContainer>
          <ListItem
            icon={<IconUser size={18} color="#E7E9EA" />}
            title="Personal details"
            onPress={() => router.push("/(root)/personal-details" as never)}
          />

          <ListItem
            icon={<IconBell size={18} color="#E7E9EA" />}
            title="Notification"
            hasBorder={false}
            rightElement={
              <CustomSwitch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
              />
            }
          />
        </CardContainer>

        {/* Support & Legal Section */}
        <SectionTitle title="Support & Legal" />
        <CardContainer>
          <ListItem
            icon={<IconSpeakerphone size={18} color="#E7E9EA" />}
            title="Request a feature"
            onPress={() => Linking.openURL("https://tally.so/r/9qx7e1")}
          />
          <ListItem
            icon={<IconMail size={18} color="#E7E9EA" />}
            title="Support Email"
            onPress={() =>
              Linking.openURL(
                "mailto:somgoutam0@gmail.com?subject=Look AI Support&body=Hi Look AI Team,",
              )
            }
          />
          <ListItem
            icon={<IconNotes size={18} color="#E7E9EA" />}
            title="Terms and Conditions"
            onPress={() => Linking.openURL("https://www.look-ai.app/tos")}
          />
          <ListItem
            icon={<IconShield size={18} color="#E7E9EA" />}
            title="Privacy Policy"
            onPress={() => Linking.openURL("https://www.look-ai.app/privacy")}
            hasBorder={false}
          />
        </CardContainer>

        {/* Account Action Section */}
        <SectionTitle title="Account Actions" />
        <CardContainer>
          <ListItem
            icon={
              isDeletingAccount ? (
                <ActivityIndicator size="small" color="#F4212E" />
              ) : (
                <IconUserMinus size={18} color="#F4212E" />
              )
            }
            title="Delete account"
            onPress={isDeletingAccount ? undefined : handleDeleteAccount}
          />
          <ListItem
            icon={
              isLoggingOut ? (
                <ActivityIndicator size="small" color="#E7E9EA" />
              ) : (
                <IconLogout size={18} color="#E7E9EA" />
              )
            }
            title="Logout"
            onPress={onLogoutPress}
            hasBorder={false}
          />
        </CardContainer>

        {/* Version Display */}
        <View style={{ alignItems: "center", marginTop: 12 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: "400",
              color: "#71767B",
              letterSpacing: 0.2,
            }}
          >
            VERSION{" "}
            {Constants.expoConfig?.version ??
              Application.nativeApplicationVersion ??
              "4.2.9"}
          </Text>
        </View>
      </View>
    </View>
  );
};

// ─── Main Profile Screen ───────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { onScroll } = useScrollToHideTabBar();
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
  const { supabase } = useSupabase();
  const { deleteAccount, isDeleting: isDeletingAccount } = useDeleteAccount();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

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
        // If the column doesn't exist yet, we can catch it or ignore.
        // Alert.alert("Error", "Failed to save settings.");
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

  return (
    <SwipeTabWrapper tabIndex={2}>
      <AppGradientBackground>
        <StatusBar style="light" />
        <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
          <ProfileHeaderBar
            user={user}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
          {activeTab === "wardrobe" ? (
            <View style={{ flex: 1 }}>
              <WardrobeView />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              onScroll={onScroll}
              scrollEventThrottle={16}
            >
              <ProfileScreenUI
                router={router}
                notificationsEnabled={notificationsEnabled}
                setNotificationsEnabled={handleToggleNotifications}
                handleDeleteAccount={handleDeleteAccount}
                isLoggingOut={isLoggingOut}
                isDeletingAccount={isDeletingAccount}
                onLogoutPress={onLogoutPress}
              />
            </ScrollView>
          )}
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
      </AppGradientBackground>
    </SwipeTabWrapper>
  );
}
