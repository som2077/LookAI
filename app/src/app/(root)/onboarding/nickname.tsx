import { useOnboardingState } from "@/features/onboarding/model/onboarding-store";
import { ContinueButton } from "@/features/onboarding/ui/ContinueButton";
import { OnboardingHeader } from "@/features/onboarding/ui/OnboardingHeader";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { useUser } from "@/shared/auth";
import { useLocalSearchParams, useRouter } from "expo-router";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

const MAX_LENGTH = 15;

export default function NicknameScreen() {

  const router = useRouter();
  const { fromProfile } = useLocalSearchParams<{ fromProfile?: string }>();
  const { user } = useUser();
  const { supabase, isInitializing } = useSupabase();
  const {
    nickname,
    setNickname,
    username,
    setUsername,
    completeOnboarding,
    isSaving,
    error: onboardingError,
  } = useOnboardingState();
  const [usernameError, setUsernameError] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const prefilledRef = useRef(false);

  // Prefill nickname from Google account once so onboarding feels effortless
  useEffect(() => {
    if (prefilledRef.current || !user) return;
    prefilledRef.current = true;
    if (!nickname.trim()) {
      const candidate = (user.firstName || user.fullName || "").trim();
      if (candidate) setNickname(candidate.slice(0, MAX_LENGTH));
    }
    if (!username.trim()) {
      const rawHandle =
        user.username ||
        user.email?.split("@")[0] ||
        user.firstName ||
        "";
      const cleanHandle = rawHandle
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, MAX_LENGTH);
      if (cleanHandle) setUsername(cleanHandle);
    }
  }, [user, nickname, username, setNickname, setUsername]);

  const handleContinue = async () => {
    mixpanelAnalytics.captureEvent("onboarding_step_completed", { step: "nickname" });
    if (!nickname.trim() || !username.trim()) return;

    setUsernameError("");
    setIsChecking(true);

    try {
      // 1. Check globally if the username is available using RPC (bypasses RLS)
      const { data: isAvailable, error } = await supabase.rpc(
        "check_username_available",
        { check_username: username.trim() },
      );

      if (error) {
        console.error("Username check error:", error);
        setUsernameError("Failed to verify username.");
        setIsChecking(false);
        return;
      }

      let taken = !isAvailable;

      // 2. If it's taken globally, check if it belongs to the current user.
      // RLS only allows selecting our OWN profile, so if it returns a row here, it's ours.
      if (taken) {
        const { data: ownProfile } = await supabase
          .from("user_profiles")
          .select("user_id")
          .eq("username", username.trim())
          .maybeSingle();

        if (ownProfile) {
          taken = false; // It's their own, they can keep it
        }
      }

      if (taken) {
        setUsernameError("Username is already taken.");
        setIsChecking(false);
        return;
      }

      if (fromProfile === "true") {
        if (user) await completeOnboarding(user.id, supabase);
        router.back();
        return;
      }

      if (isInitializing || !user?.id) {
        setUsernameError("Session is still loading. Please try again.");
        return;
      }

      const success = await completeOnboarding(user.id, supabase, user.imageUrl);
      if (success) {
        mixpanelAnalytics.captureEvent("onboarding_completed", {
          photo_count: 0,
          total_steps: 5,
        });
        router.replace("/(root)/(tabs)" as never);
      }
    } catch (e) {
      console.error(e);
      setUsernameError("An unexpected error occurred.");
    } finally {
      setIsChecking(false);
    }
  };

  const displayError = usernameError || onboardingError || "";

  return (
    <View className="flex-1 px-6 pb-8">
      <OnboardingHeader step={5} showProgress={fromProfile !== "true"} />

      <View className="mt-4">
        <Text className="text-4xl font-sans font-semibold tracking-tight text-white">
          Create nickname
        </Text>
        <Text className="mt-3 text-[15px] font-sans leading-relaxed text-[#8B98A5]">
          This can be anything you like and can be changed later.
        </Text>
      </View>

      {/* Nickname Input Section */}
      <View className="mt-8">
        <Text className="text-base font-sans font-semibold text-[#E7E9EA] mb-2">
          Nickname
        </Text>
        <TextInput
          value={nickname}
          onChangeText={(text) => {
            if (text.length <= MAX_LENGTH) setNickname(text);
          }}
          placeholder="Add your nickname"
          placeholderTextColor="#71767B"
          maxLength={MAX_LENGTH}
          className="rounded-xl border bg-[#16181C] border-[#2F3336] px-5 py-5 text-base font-sans font-medium text-white"
        />
        <Text className="mt-2 text-sm font-sans text-[#71767B]">
          {nickname.length}/{MAX_LENGTH}
        </Text>
      </View>

      {/* Username Input Section */}
      <View className="mt-6">
        <Text className="text-base font-sans font-semibold text-[#E7E9EA] mb-2">
          Username
        </Text>
        <TextInput
          value={username}
          onChangeText={(text) => {
            setUsernameError(""); // Clear error when typing
            const filtered = text.replace(/[^a-zA-Z0-9_]/g, "");
            if (filtered.length <= MAX_LENGTH) setUsername(filtered);
          }}
          placeholder="Add your handle"
          placeholderTextColor="#71767B"
          maxLength={MAX_LENGTH}
          autoCapitalize="none"
          className={`rounded-xl border bg-[#16181C] px-5 py-5 text-base font-sans font-medium text-white ${
            displayError ? "border-red-500" : "border-[#2F3336]"
          }`}
        />
        <View className="flex-row justify-between items-start mt-2">
          <View className="flex-1">
            <Text className="text-xs font-sans text-[#71767B]">
              Only letters, numbers, and underscores
            </Text>
            {!!displayError && (
              <Text className="text-sm font-sans font-medium text-red-500 mt-1">
                {displayError}
              </Text>
            )}
          </View>
          <Text className="text-sm font-sans text-[#71767B]">
            {username.length}/{MAX_LENGTH}
          </Text>
        </View>
      </View>

      <View className="mt-auto">
        <ContinueButton
          onPress={handleContinue}
          disabled={!nickname.trim() || !username.trim()}
          loading={isChecking || isSaving}
          label={fromProfile === "true" ? "Save" : "Finish"}
        />
      </View>
    </View>
  );
}
