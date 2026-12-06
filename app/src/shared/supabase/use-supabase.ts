import { useAuth } from "@/shared/auth";
import { setSupabaseGlobalUserId, supabase } from "@/shared/supabase/client";
import { useEffect } from "react";

export const useSupabase = () => {
  const { isLoaded, userId } = useAuth();

  useEffect(() => {
    setSupabaseGlobalUserId(userId ?? null);
  }, [userId]);

  return {
    supabase,
    isInitializing: !isLoaded,
  };
};
