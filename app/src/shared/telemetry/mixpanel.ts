import AsyncStorage from "@react-native-async-storage/async-storage";
import { Mixpanel } from "mixpanel-react-native";

export type AnalyticsEventMap = {
  // Onboarding
  onboarding_started: { source?: string } | undefined;
  onboarding_step_viewed: { step: string; step_number: number; total_steps: number };
  onboarding_step_completed: { step: string; step_number?: number };
  style_preference_selected: { selected_style: string };
  body_profile_completed: { source?: string };
  photo_uploaded: { photo_count: number };
  onboarding_skipped: undefined;
  profile_created: undefined;
  onboarding_completed: { photo_count?: number; total_steps?: number } | undefined;

  // Home
  home_viewed: undefined;
  outfit_suggestion_viewed: undefined;
  outfit_suggestion_opened: undefined;
  outfit_suggestion_used: undefined;
  recent_style_opened: undefined;
  streak_opened: undefined;
  calendar_opened: undefined;

  // Streak
  streak_viewed: { streak_days: number };
  streak_extended: { streak_days: number };
  streak_milestone_reached: { milestone: number };
  badge_unlocked: { badge_name?: string };

  // Scan & Add
  scan_started: { source?: string };
  scan_type_selected: { scan_type: "camera" | "gallery" };
  clothing_photo_captured: { source?: string };
  clothing_analysis_started: { scan_type: string };
  clothing_analysis_completed: { category?: string; duration_ms: number };
  clothing_analysis_failed: { error_category: string; duration_ms: number; retry_count?: number };
  wardrobe_item_added: { source: "scan" | "manual" | "ai"; category?: string };
  cloth_added: { category?: string };

  // Cloth Label
  cloth_label_started: { source?: string };
  cloth_label_completed: { success: boolean; duration_ms: number };
  cloth_label_failed: { error_category: string; duration_ms: number };

  // Fit Check
  fit_check_started: { source?: string };
  fit_check_completed: { success: boolean; duration_ms: number };
  fit_check_failed: { error_category: string; duration_ms: number };

  // Virtual Try-On
  try_on_started: { source?: string };
  person_photo_selected: { source?: string };
  outfit_selected: { source?: string };
  try_on_generation_started: { generation_type: string };
  try_on_generation_completed: { duration_ms: number; success: boolean };
  try_on_generation_failed: { error_category: string; duration_ms: number };
  try_on_shared: { source?: string };
  try_on_downloaded: { source?: string };

  // Wardrobe
  wardrobe_viewed: undefined;
  wardrobe_item_opened: { category?: string };
  wardrobe_item_updated: { category?: string };
  wardrobe_item_removed: { category?: string };
  wardrobe_filter_used: { filter: string };
  wardrobe_sort_used: { sort: string };
  wardrobe_item_favorited: { category?: string };

  // Explore / Social
  explore_viewed: undefined;
  post_viewed: { content_type: string };
  post_created: { content_type: string };
  post_liked: { content_type: string };
  comment_added: { content_type: string };
  share_clicked: { content_type: string };
  notification_opened: { source?: string };

  // Calendar / Planner
  calendar_viewed: undefined;
  date_selected: undefined;
  outfit_plan_started: { source?: string };
  outfit_plan_created: { occasion?: string };
  occasion_selected: { occasion: string };
  reminder_enabled: undefined;
  reminder_disabled: undefined;
  planned_outfit_opened: { occasion?: string };

  // Profile / Settings
  profile_viewed: undefined;
  personal_details_opened: undefined;
  personal_details_updated: undefined;
  notification_setting_changed: { enabled: boolean };
  support_opened: undefined;
  feature_request_submitted: undefined;
  upgrade_clicked: { source?: string };
  logout: undefined;
  account_deletion_started: undefined;
  account_deleted: undefined;

  // Subscription / Monetization
  paywall_viewed: { source?: string };
  upgrade_viewed: { source?: string };
  checkout_started: { plan: string; currency?: string };
  subscription_started: { plan: string };
  subscription_completed: { plan: string };
  subscription_failed: { plan: string; error_category: string };

  // Screen
  screen_viewed: { screen_name: string };

  // AI Usage tracking (mirrors the ai_usage_events table)
  ai_usage_tracked: { feature_key: string };
  ai_usage_section_viewed: undefined;
};

let _client: Mixpanel | null = null;
let _initPromise: Promise<void> | null = null;

/**
 * Initialize Mixpanel in pure-JS mode backed by AsyncStorage so it works
 * uniformly across Android, iOS, Expo Go, and Web without extra native linking.
 */
export function initMixpanel(): Promise<void> {
  if (_initPromise) return _initPromise;

  const token = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN?.trim();
  if (!token) {
    console.warn("[Analytics] Mixpanel token missing, telemetry disabled.");
    return Promise.resolve();
  }

  try {
    const client = new Mixpanel(token, false, false, AsyncStorage);
    _client = client;
    _initPromise = client
      .init(false, {
        app_version: process.env.EXPO_PUBLIC_APP_VERSION || "unknown",
      })
      .catch((err) => {
        console.warn("[Analytics] Mixpanel init failed:", err);
      });
    return _initPromise;
  } catch (err) {
    console.warn("[Analytics] Mixpanel construction failed:", err);
    _client = null;
    return Promise.resolve();
  }
}

async function withClient(fn: (client: Mixpanel) => void | Promise<void>) {
  if (!_client) return;
  try {
    if (_initPromise) await _initPromise;
    await fn(_client);
  } catch (err) {
    console.warn("[Analytics] Mixpanel call failed:", err);
  }
}

export const mixpanelAnalytics = {
  /** Capture a strictly typed product event. */
  captureEvent: <K extends keyof AnalyticsEventMap>(
    eventName: K,
    ...args: AnalyticsEventMap[K] extends undefined
      ? []
      : undefined extends AnalyticsEventMap[K]
        ? [Exclude<AnalyticsEventMap[K], undefined>?]
        : [AnalyticsEventMap[K]]
  ) => {
    const properties = (args[0] ?? {}) as Record<string, unknown>;
    void withClient((client) => {
      client.track(eventName, properties);
    });
  },

  /** Track screen views. */
  screen: (screenName: string) => {
    void withClient((client) => {
      client.track("screen_viewed", { screen_name: screenName });
    });
  },

  /** Associate subsequent events with a stable user ID (never PII). */
  identifyUser: (
    userId: string,
    userProperties?: Record<string, string | number | boolean>,
  ) => {
    void withClient(async (client) => {
      await client.identify(userId);
      if (userProperties && Object.keys(userProperties).length > 0) {
        client.getPeople().set(userProperties);
      }
    });
  },

  /** Update user profile properties without re-identifying. */
  setUserProperties: (
    properties: Record<string, string | number | boolean>,
  ) => {
    void withClient((client) => {
      client.getPeople().set(properties);
    });
  },

  /** Clear user identity (call on logout / deletion). */
  resetUser: () => {
    void withClient((client) => {
      client.reset();
    });
  },
};
