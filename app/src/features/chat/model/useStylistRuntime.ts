import { useMemo } from "react";
import { useLocalRuntime } from "@assistant-ui/react-native";
import { supabase } from "@/shared/supabase/client";
import { createOpenAIStreamingAdapter } from "./assistantUiAdapter";

export function useStylistRuntime() {
  const chatModelAdapter = useMemo(
    () =>
      createOpenAIStreamingAdapter({
        endpoint: `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/openai-proxy`,
        getAuthToken: async () => {
          const { data: session } = await supabase.auth.getSession();
          return session?.session?.access_token ?? null;
        },
        model: "gpt-4o-mini",
        stream: true,
        buildBody: (payload) => ({
          model: "gpt-4o-mini",
          body: payload,
        }),
      }),
    [],
  );

  return useLocalRuntime(chatModelAdapter);
}
