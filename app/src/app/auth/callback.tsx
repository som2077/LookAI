import { useAuth } from "@/shared/auth";
import { completeOAuthFromUrl } from "@/shared/auth/oauth";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";

export default function AuthCallbackScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const linkingUrl = Linking.useLinkingURL();
  const handledUrlRef = useRef<string | null>(null);

  const returnToSignIn = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(auth)/sign-in");
    }
  };

  useEffect(() => {
    let cancelled = false;

    const processUrl = async (rawUrl: string | null | undefined) => {
      if (!rawUrl || handledUrlRef.current === rawUrl) return;
      if (!rawUrl.includes("auth/callback")) return;

      const hasPayload =
        rawUrl.includes("code=") ||
        rawUrl.includes("access_token=") ||
        rawUrl.includes("error=") ||
        rawUrl.includes("error_description=");

      if (!hasPayload) return;

      handledUrlRef.current = rawUrl;
      const result = await completeOAuthFromUrl(rawUrl);
      if (!cancelled && !result.ok) {
        returnToSignIn();
      }
    };

    if (linkingUrl) {
      void processUrl(linkingUrl);
    } else {
      void Linking.getInitialURL().then((initialUrl) => {
        if (!cancelled) {
          void processUrl(initialUrl);
        }
      });
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkingUrl]);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;

    const timer = setTimeout(() => {
      returnToSignIn();
    }, 4000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  return (
    <View className="flex-1 items-center justify-center bg-[#030305]">
      <ActivityIndicator size="large" color="#EFF3F4" />
    </View>
  );
}
