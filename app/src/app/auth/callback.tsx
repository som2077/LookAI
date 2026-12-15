import { useAuth } from "@/shared/auth";
import {
  completeOAuthFromUrl,
  hasOAuthCallbackPayload,
  setLastOAuthError,
} from "@/shared/auth/oauth";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { View } from "react-native";

export default function AuthCallbackScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const linkingUrl = Linking.useLinkingURL();
  const handledUrlRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);

  const returnToSignIn = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(auth)/sign-in");
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const processUrl = async (rawUrl: string | null | undefined) => {
      if (!rawUrl || handledUrlRef.current === rawUrl) return;
      if (!hasOAuthCallbackPayload(rawUrl)) return;

      handledUrlRef.current = rawUrl;
      inFlightRef.current = true;
      try {
        const result = await completeOAuthFromUrl(rawUrl);
        if (!cancelled && !result.ok) {
          setLastOAuthError(result.error);
          returnToSignIn();
        }
      } finally {
        inFlightRef.current = false;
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

    const urlSub = Linking.addEventListener("url", ({ url }) => {
      if (!cancelled) {
        void processUrl(url);
      }
    });

    return () => {
      cancelled = true;
      urlSub.remove();
    };
  }, [linkingUrl, returnToSignIn]);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;

    const timer = setTimeout(() => {
      if (!inFlightRef.current) {
        returnToSignIn();
      }
    }, 8000);

    return () => clearTimeout(timer);
  }, [isLoaded, isSignedIn, returnToSignIn]);

  return (
    <View className="flex-1 items-center justify-center bg-black">
      <InstagramLoader size={42} />
    </View>
  );
}
