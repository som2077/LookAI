import { clearRealtimeSubscriptions } from "@/shared/realtime/manager";
import { setSupabaseGlobalUserId, supabase } from "@/shared/supabase/client";
import type { Session, User } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState, Platform } from "react-native";

export interface AppUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  username: string | null;
  imageUrl: string | undefined;
  primaryEmailAddress: { emailAddress: string } | null;
  raw: User;
}

interface AuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: AppUser | null;
  session: Session | null;
  getToken: (_opts?: { template?: string }) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(supaUser: User | null | undefined): AppUser | null {
  if (!supaUser) return null;

  const meta = (supaUser.user_metadata ?? {}) as Record<string, unknown>;
  const fullNameRaw =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim()) ||
    null;

  const parts = fullNameRaw ? fullNameRaw.split(/\s+/) : [];
  const firstName =
    (typeof meta.first_name === "string" && meta.first_name.trim()) ||
    parts[0] ||
    null;
  const lastName =
    (typeof meta.last_name === "string" && meta.last_name.trim()) ||
    (parts.length > 1 ? parts.slice(1).join(" ") : null);

  const imageUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    undefined;

  const username =
    (typeof meta.username === "string" && meta.username) ||
    (typeof meta.user_name === "string" && meta.user_name) ||
    (typeof meta.preferred_username === "string" && meta.preferred_username) ||
    null;

  const email = supaUser.email ?? null;

  return {
    id: supaUser.id,
    email,
    firstName,
    lastName,
    fullName: fullNameRaw,
    username,
    imageUrl,
    primaryEmailAddress: email ? { emailAddress: email } : null,
    raw: supaUser,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const nextSession = data.session ?? null;
        setSession(nextSession);
        setSupabaseGlobalUserId(nextSession?.user?.id ?? null);
        setIsLoaded(true);
      })
      .catch((err) => {
        console.warn("[Auth] Failed to restore Supabase session:", err);
        if (!mounted) return;
        setSession(null);
        setSupabaseGlobalUserId(null);
        setIsLoaded(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setSupabaseGlobalUserId(nextSession?.user?.id ?? null);
      setIsLoaded(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Keep Supabase Auth token auto-refresh active only while app is foregrounded.
  useEffect(() => {
    if (Platform.OS === "web") return;

    supabase.auth.startAutoRefresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => {
      sub.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, []);

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const signOut = useCallback(async () => {
    clearRealtimeSubscriptions(supabase);
    setSupabaseGlobalUserId(null);
    await supabase.auth.signOut();
  }, []);

  const user = useMemo(
    () => mapSupabaseUser(session?.user),
    [session?.user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoaded,
      isSignedIn: Boolean(session?.user),
      userId: session?.user?.id ?? null,
      user,
      session,
      getToken,
      signOut,
    }),
    [isLoaded, session, user, getToken, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return {
    isLoaded: ctx.isLoaded,
    isSignedIn: ctx.isSignedIn,
    userId: ctx.userId,
    session: ctx.session,
    getToken: ctx.getToken,
    signOut: ctx.signOut,
  };
}

export function useUser() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useUser must be used inside <AuthProvider>");
  }
  return {
    isLoaded: ctx.isLoaded,
    isSignedIn: ctx.isSignedIn,
    user: ctx.user,
  };
}
