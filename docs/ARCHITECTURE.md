# Look AI — Architecture Documentation

> **Status:** Living reference · **Last updated:** 2026-12-17

This document provides a technical architecture overview of the Look AI mobile application (`app/`), detailing every SDK, service, storage layer, AI pipeline, and security control currently in use.

---

## Table of Contents

- [System Overview](#system-overview)
- [Client Architecture](#client-architecture)
- [Authentication Flow (Supabase Auth)](#authentication-flow-supabase-auth)
- [Backend Architecture (Supabase)](#backend-architecture-supabase)
- [AI & Generative UI Architecture](#ai--generative-ui-architecture)
- [Edge Functions](#edge-functions)
- [State Management & Local Persistence](#state-management--local-persistence)
- [Image & Media Pipeline](#image--media-pipeline)
- [Weather, Location & Device Context](#weather-location--device-context)
- [Analytics, AI Usage & Error Handling](#analytics-ai-usage--error-handling)
- [Notifications & Audio Feedback](#notifications--audio-feedback)
- [Monetization (RevenueCat)](#monetization-revenuecat)
- [Realtime Architecture](#realtime-architecture)
- [Security Model](#security-model)
- [Performance Optimizations & Scalability](#performance-optimizations--scalability)

---

## System Overview

Look AI follows a **Feature-Sliced / Screaming Architecture** on React Native / Expo (SDK 54, React Native 0.81.5, Hermes, New Architecture + React Compiler enabled) paired with a **Supabase** backend and external AI/media providers.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                        React Native / Expo Client                        │
│   Expo Router v6 · NativeWind v4 · Reanimated v4 · FlashList · Zustand   │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  (auth)/   │  │  (root)/   │  │  features/   │  │     shared/      │  │
│  └────────────┘  └────────────┘  └──────────────┘  └──────────────────┘  │
└──────┬──────────────────┬─────────────────┬──────────────────┬───────────┘
       │                  │                 │                  │
       ▼                  ▼                 ▼                  ▼
┌─────────────┐  ┌────────────────┐  ┌─────────────┐  ┌──────────────────┐
│AsyncStorage │  │   Supabase     │  │ Open-Meteo  │  │  Mixpanel / FCM  │
│& SecureStore│  │Auth·DB·Storage │  │  (Weather)  │  │  & RevenueCat    │
└─────────────┘  │Realtime·EdgeFn │  └─────────────┘  └──────────────────┘
                 └────────┬───────┘
                          │
        ┌─────────────────┼─────────────────┬──────────────────┐
        ▼                 ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│    OpenAI    │  │   fal.ai     │  │  remove.bg   │  │    Cloudinary    │
│gpt-4o-mini/4o│  │fashn/tryon1.6│  │ (BG Cutout)  │  │(Images & CDN)    │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────────┘
```

---

## Client Architecture

### Directory Structure

```text
src/
├── app/                          # Expo Router v6 file-based navigation
│   ├── (auth)/                   # Unauthenticated routes (sign-in)
│   ├── (root)/                   # Authenticated workspace
│   │   ├── _layout.tsx           # Stack layout + daily app_open streak log
│   │   ├── (tabs)/               # Swipeable MaterialTopTabs + CustomTabBar
│   │   │   ├── index.tsx         # Home dashboard & digital wardrobe
│   │   │   ├── explore.tsx       # Community feed
│   │   │   ├── shop.tsx          # Smart shopping & Phia discovery
│   │   │   └── profile.tsx       # Profile, Style DNA, AI usage summary, settings
│   │   ├── (ai-features)/        # style-chat, stylist-chat, planner-chat, outfit (VTO), outfit-suggestion, outfit-log-detail, history, look-ai
│   │   ├── (analytics)/          # score
│   │   ├── (social)/             # trend-feed
│   │   ├── (subscription)/       # subscription paywall, manage-subscription
│   │   ├── (wardrobe)/           # saved, wardrobe-highlights
│   │   ├── add-clothes/          # camera, batch-scan, cloth-scan, scanning, scan-result, label-result, fitcheck-result, form, success, wardrobe-select
│   │   ├── log-outfit/           # camera, analyzing, confirm, details, info, success
│   │   ├── onboarding/           # gender, age, height, body-type, style-preference, full-length-pics, nickname, comparison, trust, where-did-you-hear, setup-account
│   │   ├── shopping/             # index (saved collections, rewards, thrift/receipt flows), browser (WebView scraper)
│   │   ├── ai-usage/[feature].tsx# Per-feature AI usage history
│   │   ├── calendar.tsx          # Outfit calendar & planned outfits
│   │   ├── create-outfit.tsx     # Interactive outfit collage canvas (view-shot export)
│   │   ├── plan-outfit.tsx       # Calendar & date picker scheduling
│   │   ├── cloth-details/[id].tsx
│   │   ├── post/[id].tsx, post-detail.tsx, user/[id].tsx, notifications.tsx, personal-details.tsx, scan-history.tsx, wardrobe-selection.tsx, privacy.tsx, terms.tsx
│   ├── api/                      # Expo web/SSR API route (affiliate-products RapidAPI proxy)
│   ├── _layout.tsx               # Root providers (GestureHandler, AuthProvider, SafeArea, Onboarding, ErrorBoundary, Toast)
│   └── get-started.tsx
├── components/
│   ├── ai-elements/              # Streaming chat UI components & markdown rendering
│   └── chat/                     # Generative cards (WeatherCard, OutfitSuggestionCard, StreakCard, CalendarDateCard, InlineDatePickerCard, CompareCard, RecentOutfitsCard, LoggedOutfitConfirmCard)
├── features/                     # Isolated business domains
│   ├── ai-styling/               # WeatherOutfitCard, OutfitAnalyzingCard, chat history, outfit analysis store
│   ├── calendar/                 # Calendar plan store
│   ├── chat/                     # PreparedOpenAI transport, messageWindow, useStylistRuntime, useChatLocation
│   ├── onboarding/               # Onboarding Zustand store & UI
│   ├── outfits/                  # Collage canvas items, user outfits store
│   ├── payments/                 # useRevenueCat, usePremiumLimits, PaywallScreen
│   ├── profile/                  # useProfile, phia-profiling, phia-profile-store, useAiUsage, useAiUsageHistory, useDeleteAccount
│   ├── scanning/                 # OpenAI vision/label/fitcheck APIs, Cloudinary + remove.bg pipeline, scan history
│   ├── shopping/                 # Phia search, should-i-buy, thrift identification, receipt import, price drops, rewards store
│   ├── social/                   # Community posts, notifications, TrendFeed, PhiaDiscoverySection, FittingRoomCard
│   ├── wardrobe/                 # Wardrobe store, wear logs, ring summary, batch banner
│   └── weather/                  # Open-Meteo + expo-location weather store
├── fixtures/                     # Cross-feature fallback data and bundled product catalog
├── widgets/                      # Home and navigation UI composed from multiple features
└── shared/                       # Cross-feature infrastructure
    ├── api/                      # http.ts request() wrapper + ApiError normalization
    ├── auth/                     # AuthContext (Supabase Auth provider, useAuth, useUser)
    ├── cloudinary/               # Signed upload client + cloudinaryUrl() transform presets
    ├── config/                   # env.ts validator, suppress-logs
    ├── constants/                # Inter font aliases, asset URLs, occasion icons
    ├── hooks/                    # useDebounce, useThrottle
    ├── notifications/            # Firebase FCM service + expo-audio/expo-haptics notification chime
    ├── realtime/                 # Singleton Supabase Realtime subscription manager
    ├── storage/                  # User-namespaced AsyncStorage & SecureStore wrappers
    ├── supabase/                 # Supabase client, database types, 30s cached query + dedup layer
    ├── telemetry/                # Mixpanel pure-JS analytics + trackAiUsage()
    ├── ui/                       # Reusable UI primitives, ErrorStateView, Toast
    └── utils/                    # Date, platform, timing helpers
```

### Key Design Principles

1. **Dependency Direction**: `shared/` contains reusable infrastructure and cannot import from `features/`, `widgets/`, `fixtures/`, or `app/`. The ESLint rule in `app/eslint.config.js` enforces this for alias imports. `widgets/` composes feature APIs for home and navigation UI; `fixtures/` holds fallback data and the bundled product catalog used by shopping and social UI.
2. **Bundler Optimization (`metro.config.js`)**: `@tabler/icons-react-native` is aliased directly to its pre-built CommonJS bundle, `inlineRequires: true` enables lazy module loading, and heavy viewers like `react-native-image-zoom-viewer` are loaded with `React.lazy`.
3. **Deferred Startup Work**: RevenueCat initialization, FCM token sync, onboarding store hydration, and connectivity probes are deferred via `InteractionManager.runAfterInteractions()` so they never delay initial paint.

---

## Authentication Flow (Supabase Auth)

Look AI uses **Supabase Auth** (`@supabase/supabase-js`) wrapped by `src/shared/auth/AuthContext.tsx` (Clerk has been completely removed).

```text
┌────────────────────┐     ┌────────────────────┐     ┌─────────────────────┐
│   Sign-In / Email  │────▶│   Supabase Auth    │────▶│    PostgreSQL       │
│  (Google / OTP)    │     │  (JWT + Refresh)   │     │ RLS (auth.jwt()->>'sub') │
└────────────────────┘     └────────────────────┘     └─────────────────────┘
```

1. **Google OAuth (`src/app/(auth)/sign-in.tsx`)**: Starts OAuth via `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } })`, opens the session in `expo-web-browser` with redirect scheme `look-ai://auth/callback` (`expo-linking`), and exchanges the authorization code (`exchangeCodeForSession`) or sets tokens (`setSession`).
2. **Session Persistence (`src/shared/supabase/client.ts`)**: Persisted in `@react-native-async-storage/async-storage` (`SupabaseAuthStorage`) because `expo-secure-store` enforces a 2KB per-item ceiling that full JWT + refresh + metadata payloads can exceed.
3. **Foreground Auto-Refresh**: `AuthProvider` calls `supabase.auth.startAutoRefresh()` only while `AppState` is `"active"` and stops it when backgrounded.
4. **User-Scoped Local Storage**: On sign-in / sign-out, `syncStoresWithUser(userId)` resets and rehydrates user-namespaced Zustand stores, and `clearRealtimeSubscriptions(supabase)` tears down active Realtime channels.
5. **Account Deletion (`useDeleteAccount.ts` + `delete-account` Edge Function)**: Removes Cloudinary assets, Supabase Storage files, database rows, local AsyncStorage keys, logs out of RevenueCat, and calls `delete-account` (`supabaseAdmin.auth.admin.deleteUser()`).

---

## Backend Architecture (Supabase)

### Database Design

`user_profiles` is the root entity (`user_id TEXT UNIQUE NOT NULL`, referencing the user's Supabase Auth UUID stored as text). All tables use PostgreSQL **Row-Level Security (RLS)** checking `(auth.jwt() ->> 'sub')::text = user_id::text` (or parent `EXISTS` checks). See [`DATABASE.md`](./DATABASE.md) for the complete 29-table schema, triggers, RPCs, and migration history.

### Cached Fetch Layer (`src/shared/supabase/use-supabase-query.ts`)

- **30-second module-level cache** (`15s` override on community feed pages) keyed by `userId::table::select::suffix`.
- **In-flight deduplication**: Concurrent mounts share a single network request.
- **Explicit cache invalidation**: `invalidateSupabaseCache()` clears stale entries after mutations.

---

## AI & Generative UI Architecture

All active AI features run on **OpenAI** (`gpt-4o-mini` and `gpt-4o`) and **fal.ai** (`fal-ai/fashn/tryon/v1.6`), routed through Supabase Edge Functions (with an optional direct OpenAI fast-path in `ai-scan.ts` if `EXPO_PUBLIC_OPENAI_API_KEY` is supplied).

| Feature | Client Entry | Backend / Model | Notes |
| --- | --- | --- | --- |
| **Style Chat** | `src/app/(root)/(ai-features)/style-chat.tsx` (`react-native-gen-ui`) | `style-chat` → OpenAI `gpt-4o-mini` | Streams SSE via `PreparedOpenAI` (`chatTransport.ts`); injects 24h DB context + GPS `<user_location>`; capped at 800 output tokens + `prompt_cache_key` + `parallel_tool_calls: false` |
| **Stylist Chat** | `src/app/(root)/(ai-features)/stylist-chat.tsx` (`@assistant-ui/react-native`) | `openai-proxy` → OpenAI `gpt-4o-mini` | Local runtime (`useStylistRuntime.ts`) with Zod-converted tool schemas (`zod-to-json-schema`) |
| **Planner Chat** | `src/app/(root)/(ai-features)/planner-chat.tsx` | `planner-agent` → OpenAI `gpt-4o-mini` | Step-whitelisted planner (`weather_text`, `ask_occasion`, `parse_occasion`, `suggest_outfit`, `no_wardrobe`, `plan_saved`) |
| **Cloth Scan (Full / Batch)** | `ai-scan.ts`, `cloth-scan.tsx`, `scan-result.tsx`, `usePendingBatchStore.ts` | `analyze-cloth-item` / `openai-proxy` → `gpt-4o-mini` | Vision (`detail: "low"`) with 512px CDN transform + JSON schema extraction |
| **Quick Scan** | `ai-vision.ts`, `add-clothes/scanning.tsx` | `openai-proxy` → `gpt-4o-mini` | Structured clothing classification |
| **Care Label OCR** | `ai-scan.ts`, `label-result.tsx` | `cloth-label-scan` / `openai-proxy` → `gpt-4o-mini` / `gpt-4o` | Extracts ISO/ASTM care symbols and conversational instructions |
| **Fit Check** | `ai-scan.ts`, `fitcheck-result.tsx` | `openai-proxy` → `gpt-4o-mini` | Scores outfit on 5 dimensions using user body profile (`vision` 768px transform) |
| **Multi-Item Outfit Builder** | `ai-scan.ts` (`analyzeMultiClothingWardrobe`) | `openai-proxy` → `gpt-4o-mini` | Evaluates up to 5 wardrobe images at once |
| **Auto-Profiling (Style DNA)** | `src/features/profile/api/phia-profiling.ts` | `analyze-skin`, `analyze-size`, `analyze-outfit` | Parallel vision analysis of onboarding photos for skin tone, sizing, vibes, colors & textures |
| **Smart Shopping & Thrift** | `src/features/shopping/` | `shopping-search`, `should-i-buy`, `identify-thrift-item`, `parse-order-receipt`, `gmail-receipt-sync` | Price/resale verdicts, thrift brand scouting, receipt import, and price-drop alerts |
| **Virtual Try-On** | `src/app/(root)/(ai-features)/outfit.tsx` | `virtual-try-on` → **fal.ai** `fashn/tryon/v1.6` | Composites garment onto user model photo (`tops`, `bottoms`, `footwear` → `auto`) |

---

## Edge Functions

All **18** Deno Edge Functions are configured in `supabase/config.toml` with **`verify_jwt = true`**, requiring an authenticated Supabase user JWT, and protected by fail-open Upstash Redis rate limiting (`supabase/functions/_shared/rate-limit.ts`). See [`API_EDGE_FUNCTIONS.md`](API_EDGE_FUNCTIONS.md) for the complete per-function reference.

| Group | Functions | External Services |
| --- | --- | --- |
| **AI Chat & Planning** | `style-chat`, `openai-proxy`, `planner-agent` | OpenAI `gpt-4o-mini` / `gpt-4o`, Open-Meteo, Postgres |
| **Scanning & Media** | `analyze-cloth-item`, `cloth-label-scan`, `remove-bg`, `virtual-try-on`, `cloudinary-signature` | OpenAI Vision, remove.bg, fal.ai (`fashn/tryon/v1.6`), Cloudinary |
| **Auto-Profiling** | `analyze-skin`, `analyze-size`, `analyze-outfit` | OpenAI Vision / Gemini fallback (`_shared/phia-vision.ts`) |
| **Shopping & Receipts** | `shopping-search`, `should-i-buy`, `identify-thrift-item`, `check-price-drops`, `parse-order-receipt`, `gmail-receipt-sync` | Phia search, OpenAI Vision, Gmail API, Postgres |
| **Account** | `delete-account` | Supabase Auth Admin API |

---

## State Management & Local Persistence

Look AI uses **Zustand v5** (`zustand`) with user-scoped persistence in `src/shared/storage/namespacedStorage.ts` (note: MMKV is not used).

- **`namespacedAsyncStorage`** (`@react-native-async-storage/async-storage`): Persists `useUserWardrobeStore`, `useStreakStore`, `useUserOutfitsStore`, `useScanHistoryStore`, `useOutfitAnalysisStore`, `useSocialStore`, `useStyleChatHistory`, and Supabase Auth sessions.
- **`namespacedSecureStorage`** (`expo-secure-store`): Persists `useOnboardingState` (age, height, gender, body type, nickname, username, style preferences) and per-user `onboarding_complete_${uid}` flags.
- **Account Isolation**: Every persisted key is prefixed with `${userId}_` (`anonymous_` when signed out). Signing out or switching users resets and rehydrates all registered stores via `syncStoresWithUser()`.

---

## Image & Media Pipeline

```text
Camera/Gallery ─▶ remove.bg (key rotation) ─▶ Cloudinary Signed Upload (eager 160x160 & 512px) ─▶ CDN URL in DB
```

1. **Capture**: `expo-camera` and `expo-image-picker` (supports multi-select up to 5 images for `batch-scan`).
2. **Background Removal**: `remove-bg` / `analyze-cloth-item` removes garment backgrounds as transparent PNGs.
3. **Cloudinary Hosting & Transforms (`src/shared/cloudinary/`)**: Uploads via `cloudinary-signature` (or `expo-crypto` SHA-1) with eager transforms (`w_160,h_160` + `w_512`) and serves context-sized URLs (`micro` 80px, `thumbnail` 160px, `card` 512px, `vision` 768px, `full` 1024px, `share` 1200px) with `q_auto,f_auto`.
4. **Supabase Storage Buckets**:
   - `try-on-uploads`: Stores person and garment images for fal.ai Virtual Try-On.
   - `full-length-pics`: Stores onboarding full-length photos.
   Both buckets enforce a 10 MB limit and `image/*` MIME types (`20260810180000`).
5. **Collage & Export**: `create-outfit.tsx` uses `react-native-view-shot` (`captureRef`), `expo-media-library`, and `expo-sharing`.

---

## Weather, Location & Device Context

- **Open-Meteo (`useWeatherStore` & `_shared/weather.ts`)**: Free forecast & geocoding APIs with no API key required. Client fetches GPS via `expo-location`, caches for 10 minutes, maps WMO codes, and computes the 0–100 **Comfort Score** (`temp` weight `0.5`, `humidity` weight `0.3`, `wind` weight `0.2`).
- **Device Calendar (`UpcomingEvents.tsx`)**: Reads local/synced calendar events via `expo-calendar` to surface contextual outfit ideas.

---

## Analytics, AI Usage & Error Handling

- **Mixpanel (`src/shared/telemetry/mixpanel.ts`)**: `mixpanel-react-native` initialized in pure-JS mode backed by `AsyncStorage` (`EXPO_PUBLIC_MIXPANEL_TOKEN`), tracking typed product events, screen views, and user IDs (`identifyUser` / `resetUser`). (Sentry, PostHog, and Firebase Analytics have been removed.)
- **AI Usage Telemetry (`src/shared/telemetry/ai-usage.ts`)**: `trackAiUsage()` writes append-only records to `ai_usage_events` and emits `ai_usage_tracked` to Mixpanel. Profile screens (`useAiUsage`, `useAiUsageHistory`, `ai-usage/[feature].tsx`) query `get_ai_usage_summary` and `get_ai_usage_history` RPCs.
- **Error Boundaries & Network Normalization**: `AppErrorBoundary`, `useErrorStore`, and `ErrorStateView` (`src/shared/ui/ErrorStateView.tsx`) catch UI crashes, offline states, and 5xx outages. Outgoing HTTP calls use `src/shared/api/http.ts` (`request()` with timeouts, exponential backoff, and `ApiError` normalization).

---

## Notifications & Audio Feedback

- **Push Notifications**: Firebase Cloud Messaging (`@react-native-firebase/app`, `@react-native-firebase/messaging`, `google-services.json`) registers `fcm_token` on `user_profiles` (`src/shared/notifications/firebase-service.ts`).
- **Foreground & Local Reminders**: `expo-notifications` displays foreground FCM messages and schedules local day-before / morning-of outfit reminders (`planner-notifications.ts`).
- **Chime & Haptics**: `useAnalysisCompleteNotification()` (`src/shared/notifications/notification-service.ts`) plays `assets/sounds/analysis-complete.wav` via `expo-audio` and triggers success haptics via `expo-haptics`.

---

## Monetization (RevenueCat)

- **SDK**: `react-native-purchases` + `react-native-purchases-ui` (`src/features/payments/model/useRevenueCat.ts`).
- **Entitlements & Limits**: Checks the `"pro"` entitlement and enforces tier limits in `usePremiumLimits.ts` (`FREE_WARDROBE_LIMIT = 50`, `PRO_WARDROBE_LIMIT = 200`, `CLOTH_LABEL_LIMIT = 20`, `FIT_CHECK_LIMIT = 20`), gating Virtual Try-On and unlimited scans.

---

## Realtime Architecture

### Singleton Channel Pattern (`src/shared/realtime/manager.ts`)

`subscribeToTable()` maintains at most **one** `postgres_changes` channel per `(userId, table)` pair and multiplexes handlers across screens:

- **Subscribed tables**: `notifications` and `wardrobe_items`.
- **Intentionally excluded**: `community_posts` (uses pull-to-refresh + pagination + optimistic UI updates to avoid broadcast fan-out across users).

---

## Security Model

1. **Supabase Auth JWTs**: All 18 Edge Functions enforce `verify_jwt = true` in `supabase/config.toml` and verify a non-anon user `sub` via `getUserIdFromJwt()`.
2. **PostgreSQL RLS**: Every user-owned table uses `(auth.jwt() ->> 'sub')::text = user_id::text` (or parent `EXISTS`).
3. **Server-Side Secrets**: `OPENAI_API_KEY`, `REMOVEBG_API_KEY`, `FAL_KEY`, `CLOUDINARY_API_SECRET`, `UPSTASH_REDIS_REST_*`, and `SUPABASE_SERVICE_ROLE_KEY` live in Supabase Secrets (`env.ts` performs a runtime check against secret prefixes leaking into client `Config`).
4. **Rate Limiting**: Fixed-window fail-open Upstash Redis counters (`5–60 req/min/user` depending on function cost).
5. **Hardened Triggers & RPCs**: `SECURITY DEFINER` functions pin `search_path` and revoke `anon`/`PUBLIC` execution.

---

## Performance Optimizations & Scalability

- **Client**: 30s query caching + in-flight dedup, `FlashList` virtualization, Cloudinary eager transforms + responsive URL sizing, deferred startup tasks (`InteractionManager`), 60s-throttled foreground connectivity probes, and bounded `.range()` / `.limit()` reads.
- **Server**: Composite hot-path indexes (`20260810170000`, `20260831000000`, `20260831220000`), minimal Realtime publication (`user_profiles`, `notifications`, `wardrobe_items`), and prompt-prefix caching (`prompt_cache_key`) in `style-chat`.
- **Load Testing**: `scripts/loadtest/k6-load-test.js` benchmarks PostgREST & RLS throughput against a Supabase dev branch.
