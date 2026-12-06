<div align="center">
  <img src="assets/images/icon.png" alt="LookAI Logo" width="120" />

# 👗 LookAI — Your Personal AI Stylist

**LookAI is an intelligent fashion companion built with React Native and Expo. It digitizes your wardrobe, analyzes your body type and care labels, and provides hyper-personalized outfit recommendations and conversational AI styling backed by real-time weather.**

[![Expo](https://img.shields.io/badge/Expo_SDK_54-1C1E24?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React_Native_0.81.5-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5.9-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NativeWind](https://img.shields.io/badge/NativeWind_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://www.nativewind.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com/)

</div>

<br />

## 📖 Table of Contents

- [✨ Core Features](#-core-features)
- [🚀 Comprehensive Tech Stack](#-comprehensive-tech-stack)
- [📂 Production Architecture](#-production-architecture)
- [🛠 Deep Dive: Key Modules & Workflows](#-deep-dive-key-modules--workflows)
- [🗂️ Category System](#️-category-system)
- [⚡ Scalability & Hardening](#-scalability--hardening)
- [📚 Documentation](#-documentation)
- [⚙️ Getting Started (Local Development)](#️-getting-started-local-development)

---

## ✨ Core Features

- **🧠 Conversational AI Stylist & Generative UI**: Streaming style chat (`style-chat`) with interactive generative cards (outfit picks resolved against your live wardrobe, weather cards, streak summaries, inline date/time pickers, outfit comparison, and quick outfit logging), plus an `@assistant-ui/react-native` stylist chat screen.
- **📸 Intelligent Wardrobe Digitization**: Single and batch scanning (`batch-scan`) powered by OpenAI Vision (`gpt-4o-mini` / `gpt-4o`), automatic background removal (`remove.bg`), and CDN-optimized image hosting (`Cloudinary`).
- **🏷️ Care Label OCR & Fit Check**: Scan garment care labels for ISO/ASTM symbol decoding and care instructions, and score full-body outfit photos against body type, height, and style preferences.
- **🪄 Virtual Try-On**: Try garments onto full-length photos via **fal.ai** (`fal-ai/fashn/tryon/v1.6`) through the `virtual-try-on` Edge Function and Supabase Storage (`try-on-uploads`).
- **🌤️ Real-Time Weather & Device Calendar Context**: Dynamic outfits synced with live **Open-Meteo** forecasts via `expo-location` + Comfort Score calculation, plus device calendar event reading via `expo-calendar` and outfit plan reminders via `expo-notifications`.
- **📊 Style Scoring, Streaks & AI Usage Tracking**: Track daily fashion streaks, circular Style Score, per-feature AI usage history (`ai_usage_events`), and community feed posts with multi-emoji reactions and comments.
- **🔐 Secure Authentication**: Passwordless authentication via **Supabase Auth** (Google OAuth via `expo-web-browser` + `look-ai://auth/callback`, and 6-digit Email OTP with a 30s resend timer).

---

## 🚀 Comprehensive Tech Stack

| Layer | Technology | Details |
| --- | --- | --- |
| **Framework** | Expo SDK 54 / React Native 0.81.5 | React 19.1, TypeScript 5.9, Hermes JS engine, New Architecture + React Compiler enabled |
| **Navigation & Routing** | Expo Router v6 & React Navigation v7 | Typed routes, route groups (`(auth)`, `(root)`, `(tabs)`), swipeable Material Top Tabs, custom floating tab bar |
| **Authentication** | Supabase Auth (`@supabase/supabase-js`) | Google OAuth (`expo-web-browser` + `expo-linking`) & Email OTP (`signInWithOtp` / `verifyOtp`), session persisted in `AsyncStorage` |
| **Backend & Database** | Supabase | PostgreSQL with RLS (`auth.jwt() ->> 'sub'`), Realtime (`notifications`, `wardrobe_items`), Storage (`try-on-uploads`, `full-length-pics`), 10 Deno Edge Functions |
| **AI & Generative UI** | OpenAI (`gpt-4o-mini`, `gpt-4o`) | Vision analysis, label OCR, fit check, planner agent, and streaming `style-chat` via `react-native-gen-ui` + `@assistant-ui/react-native` + `zod` + `react-native-markdown-display` |
| **Virtual Try-On** | fal.ai (`fashn/tryon/v1.6`) | Server-side try-on generation in `virtual-try-on` Edge Function |
| **Background Removal** | remove.bg API | Automatic garment cutout via `remove-bg` / `analyze-cloth-item` Edge Functions with multi-key rotation |
| **Image Hosting & CDN** | Cloudinary & Supabase Storage | Signed Cloudinary uploads (`expo-crypto` / `cloudinary-signature`) with eager transforms (`q_auto,f_auto`); Supabase Storage for VTO & onboarding photos |
| **State & Persistence** | Zustand v5 | User-namespaced persistence via `@react-native-async-storage/async-storage` and `expo-secure-store` (`namespacedStorage.ts`) |
| **Styling & Typography** | NativeWind v4 & Tailwind CSS v3 | `Bricolage Grotesque` (`@expo-google-fonts/bricolage-grotesque`), `TikTokSans16pt`, `SansitaOne`, `expo-linear-gradient`, `expo-blur`, `@react-native-community/blur`, `@react-native-masked-view/masked-view` |
| **Animations & Lists** | Reanimated v4 & FlashList v2 | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `@shopify/flash-list`, `@gorhom/bottom-sheet`, `lottie-react-native`, `expo-image`, `react-native-svg` |
| **Media, Canvas & Pickers** | Expo & RN Native Modules | `expo-camera`, `expo-image-picker`, `expo-media-library`, `expo-file-system`, `expo-sharing`, `expo-audio`, `expo-av`, `expo-haptics`, `react-native-view-shot`, `react-native-calendars`, `react-native-date-picker`, `react-native-image-zoom-viewer` |
| **Weather & Device Context** | Open-Meteo, `expo-location`, `expo-calendar` | Free Open-Meteo forecast & geocoding APIs (client + server `_shared/weather.ts`) + device GPS & calendar events |
| **Monetization** | RevenueCat (`react-native-purchases`, `react-native-purchases-ui`) | Google Play & Apple App Store subscriptions and `"pro"` entitlement management |
| **Analytics & Telemetry** | Mixpanel (`mixpanel-react-native`) + Supabase RPCs | Pure-JS Mixpanel backed by `AsyncStorage` (`EXPO_PUBLIC_MIXPANEL_TOKEN`) + `ai_usage_events` table & `get_ai_usage_summary` / `get_ai_usage_history` RPCs |
| **Notifications** | Firebase Cloud Messaging + `expo-notifications` | `@react-native-firebase/app` & `@react-native-firebase/messaging` for push (`fcm_token`), `expo-notifications` for foreground display & local reminders |
| **Rate Limiting** | Upstash Redis (REST) | Fail-open fixed-window per-user rate limiting in Supabase Edge Functions (`_shared/rate-limit.ts`) |
| **OTA & Builds** | EAS Build & `expo-updates` | Development, preview, and production profiles (`eas.json`) with `appVersion` runtime policy |
| **Testing & Tooling** | Jest (`jest-expo`), RNTL, ESLint, k6 | Unit/render tests (`@testing-library/react-native`), `eslint-config-expo`, `tsc --noEmit`, `patch-package`, and k6 load testing |

---

## 📂 Production Architecture (Screaming Architecture)

LookAI organizes code by business domain under `src/features/`, reusable app infrastructure under `src/shared/`, and Expo Router screens under `src/app/`:

```text
app/
├── src/
│   ├── app/                        # Expo Router file-based navigation
│   │   ├── (auth)/                 # Sign-in (Google OAuth) & Email OTP routes
│   │   ├── (root)/                 # Authenticated workspace
│   │   │   ├── (tabs)/             # Home, Wardrobe, Explore, Profile
│   │   │   ├── (ai-features)/      # style-chat, stylist-chat, planner-chat, outfit (VTO), history, etc.
│   │   │   ├── (analytics)/        # streak & score screens
│   │   │   ├── (social)/           # trend-feed
│   │   │   ├── (subscription)/     # paywall & manage-subscription
│   │   │   ├── (wardrobe)/         # saved & wardrobe-highlights
│   │   │   ├── add-clothes/        # camera, batch-scan, cloth-scan, scan-result, label-result, fitcheck-result, form
│   │   │   ├── log-outfit/         # outfit logging camera, analyzing, confirm, details
│   │   │   ├── onboarding/         # multi-step onboarding flow
│   │   │   ├── ai-usage/[feature].tsx
│   │   │   ├── calendar.tsx, create-outfit.tsx, plan-outfit.tsx, notifications.tsx, cloth-details/[id].tsx
│   │   └── api/                    # Expo web/SSR API routes (affiliate-products RapidAPI proxy)
│   ├── components/
│   │   ├── ai-elements/            # Generative chat UI primitives (Message, PromptInput, Tool, Reasoning, etc.)
│   │   └── chat/                   # Generative chat cards & skeletons (WeatherCard, OutfitSuggestionCard, StreakCard, etc.)
│   ├── features/                   # Isolated business domains
│   │   ├── ai-styling/             # WeatherOutfitCard, OutfitAnalyzingCard, chat history, outfit analysis store
│   │   ├── calendar/               # Calendar plan store
│   │   ├── chat/                   # PreparedOpenAI transport, message windowing, assistant-ui runtime, GPS hook
│   │   ├── onboarding/             # Onboarding Zustand store (SecureStore persisted) & UI
│   │   ├── outfits/                # Collage canvas components, user outfits store, local reminders
│   │   ├── payments/               # RevenueCat hook, premium limits, PaywallScreen
│   │   ├── profile/                # Profile queries, AI usage hooks, account deletion orchestration
│   │   ├── scanning/               # OpenAI vision/label/fitcheck clients, Cloudinary + remove.bg pipeline, scan history
│   │   ├── shopping/               # Shopping feature boundary
│   │   ├── social/                 # Community posts, notifications, TrendFeed
│   │   ├── streaks/                # Streak store, weekly activity, Supabase streak sync
│   │   ├── wardrobe/               # Wardrobe store, ring stats, wear logging, batch scan banner
│   │   └── weather/                # Open-Meteo + expo-location weather store
│   └── shared/                     # Cross-feature infrastructure
│       ├── api/                    # http.ts request() wrapper + ApiError normalization
│       ├── auth/                   # AuthProvider, useAuth(), useUser() backed by Supabase Auth
│       ├── cloudinary/             # Signed Cloudinary client + cloudinaryUrl() CDN transforms
│       ├── config/                 # env.ts validator, font assets, streak constants
│       ├── constants/              # Asset URLs, occasion icons
│       ├── hooks/                  # useDebounce, useThrottle, useRefreshOnFocus
│       ├── notifications/          # Firebase FCM service + expo-audio/expo-haptics chime hook
│       ├── realtime/               # Singleton Supabase Realtime subscription manager
│       ├── services/               # Service provider interfaces & Web/Dev fallbacks
│       ├── storage/                # User-namespaced AsyncStorage & SecureStore persistence
│       ├── supabase/               # Supabase client, generated types, 30s cached fetch + dedup layer
│       ├── telemetry/              # Mixpanel analytics + trackAiUsage() helper
│       ├── ui/                     # Shared gradients, navigation, TabBar, AddActionMenu, ErrorStateView, Toast
│       └── utils/                  # Date, platform, timing helpers
└── supabase/
    ├── config.toml                 # Edge Function registry (all 10 functions with verify_jwt = true)
    ├── functions/                  # Deno Edge Functions + prompts/*.json + _shared/* helpers
    └── migrations/                 # Authoritative PostgreSQL schema migrations
```

---

## 🛠 Deep Dive: Key Modules & Workflows

### 1. Digital Wardrobe Grid (`src/app/(root)/(tabs)/wardrobe.tsx`)

- **Virtualized Grid**: Uses `AnimatedFlashList` (`@shopify/flash-list`) with `NUM_COLUMNS = 3` and `expo-image` (`memory-disk` caching) for smooth scrolling across large wardrobes.
- **Grouped Alternative & Filters**: Users can switch to a Grouped View separated by category headers, filter by category/season/occasion/color/favorite, and inspect saved Fit Checks.
- **Realtime + Local Persistence**: `useUserWardrobeStore` persists locally per user via `namespacedAsyncStorage` and syncs incrementally with Supabase Realtime (`shared/realtime/manager.ts`).

### 2. Custom Comfort Score & Weather (`useWeatherStore` & `WeatherOutfitCard.tsx`)

Both the client (`src/features/weather/model/weather-store.ts`) and Edge Functions (`supabase/functions/_shared/weather.ts`) use **Open-Meteo** (no API key required):

- **Client Flow**: `expo-location` resolves GPS coordinates + reverse-geocoded city/state and caches the Open-Meteo current forecast for 10 minutes.
- **Comfort Score (0–100)**: Combines normalized penalties for temperature deviation from 22°C (weight `0.5`), humidity deviation from 50% (weight `0.3`), and wind speed above 10 km/h (weight `0.2`), alongside fabric/color suggestions and a `react-native-svg` progress ring.
- **Chat Weather Tool**: `style-chat` passes device coordinates in `<user_location>` and queries `?action=weather` server-side for live + 6-hour Open-Meteo conditions.

### 3. AI Scanning & Image Pipeline (`src/features/scanning/` & `supabase/functions/`)

- **Cloth Scan & Batch Scan**: Captures or selects up to 5 photos (`expo-camera` / `expo-image-picker`), removes the background via **remove.bg** (key rotation across `REMOVEBG_API_KEYS`), uploads original and cutout PNGs to **Cloudinary** with eager thumbnail (`160×160`) and card (`512px`) transforms, and classifies metadata using **OpenAI Vision** (`gpt-4o-mini`, `detail: "low"`).
- **Care Label OCR & Fit Check**: `analyzeClothLabel` (`gpt-4o` / `cloth-label-scan`) decodes care symbols and instructions; `analyzeFitCheck` scores full-body outfits with user body profile context.
- **Virtual Try-On**: Uploads person and garment photos to the `try-on-uploads` Supabase Storage bucket and invokes `virtual-try-on` (**fal.ai** `fal-ai/fashn/tryon/v1.6`).

### 4. Monetization (`RevenueCat`)

Subscriptions are managed end-to-end by **RevenueCat** (`react-native-purchases` + `react-native-purchases-ui`):

1. `useRevenueCat()` configures the SDK with `EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY` (or Apple key) and binds `appUserID` to the Supabase Auth user ID.
2. `usePremiumLimits()` checks the `"pro"` entitlement and enforces free-tier caps (`FREE_WARDROBE_LIMIT = 50`, `PRO_WARDROBE_LIMIT = 200`, `CLOTH_LABEL_LIMIT = 20`, `FIT_CHECK_LIMIT = 20`).
3. Native paywall and restore flows are presented via `PaywallScreen.tsx` and `(subscription)/`.

### 5. Action Overlay (`AddActionMenu.tsx`)

The center tab bar button opens a blurred modal overlay (`expo-blur` `BlurView` + `react-native-reanimated` spring/timing transitions) giving instant access to **Scan & Add** and **Virtual Try-On**.

---

## 🗂️ Category System

LookAI supports **41 distinct clothing categories** across database filters and UI chips (including `top`, `bottoms`, `footwear`, `outerwear`, `dress`, `ethnic`, `accessory`, `activewear`, `sportswear`, `formal`, `casual`, `partywear`, and more), alongside structured scan macro-categories (`Top`, `Bottom`, `One-Piece`, `Outerwear`, `Footwear`, `Accessories`, `Other`) and subcategories.

---

## ⚡ Scalability & Hardening

### Client request reduction (`src/`)

- **Cached fetch layer** (`shared/supabase/use-supabase-query.ts`): 30s module-level cache + in-flight request deduplication across mounted screens.
- **Community feed pagination**: Pull-to-refresh + optimistic updates, paginated newest-first (`.range(0, 49)`), without a fan-out Realtime channel on `community_posts`.
- **Singleton Realtime** (`shared/realtime/manager.ts`): One channel per `(userId, table)` for `notifications` and `wardrobe_items`.
- **Deferred startup & foreground checks**: RevenueCat init, FCM token sync, streak checks, and connectivity probes are deferred past first paint (`InteractionManager.runAfterInteractions`), and connectivity checks are throttled to at most once every 60s on foreground return.
- **Chat token budgeting**: `chatTransport.ts` trims history to recent turns (`messageWindow.ts`) and `style-chat` injects a 4,000-char capped 24-hour user snapshot with OpenAI `prompt_cache_key`.

### Backend (Supabase)

- **Composite & GIN indexes**: Targeted hot-path indexes across `wardrobe_items`, `wear_logs`, `logged_outfits`, `fit_check_analyses`, `streak_logs`, `ai_usage_events`, `notifications`, and `community_posts`.
- **Edge-function rate limiting** (`supabase/functions/_shared/rate-limit.ts`): Fail-open fixed-window Upstash Redis counters keyed by JWT `sub`. Per-user/minute limits: `style-chat` 30 (60 for `resolve-outfit`), `openai-proxy` 30, `planner-agent` 30, `gemini-proxy` 30, `cloudinary-signature` 20, `cloth-label-scan` 10, `remove-bg` 10, `analyze-cloth-item` 5, `virtual-try-on` 5.
- **Security**: `verify_jwt = true` across all 10 Edge Functions in `supabase/config.toml`; strict RLS using `(auth.jwt() ->> 'sub')::text = user_id::text`; pinned `search_path` on `SECURITY DEFINER` RPCs and triggers; 10MB image-only limits on Supabase Storage buckets.

### Load testing

A k6 script ([`scripts/loadtest/`](scripts/loadtest/README.md)) simulates the app's real request mix with per-VU JWTs. **Run it against a Supabase dev branch, never production.**

---

## 📚 Documentation

Detailed documentation is available in [`docs/`](docs/):

| Document | Description |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Deep dive into system architecture, client/server design, Supabase Auth flow, AI & image pipelines, realtime, and security |
| [`docs/API_EDGE_FUNCTIONS.md`](docs/API_EDGE_FUNCTIONS.md) | Complete reference for all 10 Supabase Edge Functions — inputs, outputs, rate limits, and client usage |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production deployment guide — EAS build, store submission, Supabase setup, secrets, and monitoring |
| [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md) | Troubleshooting guide for Supabase Auth, Edge Functions, OpenAI, Cloudinary, streaks, builds, and performance |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Complete contributing guide — dev setup, coding standards, testing guidelines, and PR process |

Additional references:

- [`DATABASE.md`](DATABASE.md) — Full database schema design document with ER diagram, RLS policy matrix, indexes, triggers, RPCs, and migration history
- [`SETUP.md`](SETUP.md) — Cloth Scan backend setup guide (OpenAI, remove.bg, Cloudinary, Supabase)
- [`scripts/loadtest/README.md`](scripts/loadtest/README.md) — k6 load testing guide

---

## ⚙️ Getting Started (Local Development)

### Prerequisites

- **Node.js 18+**
- **Supabase Project** (Auth, PostgreSQL, Storage, Edge Functions)
- **OpenAI API Key** (Edge Functions for chat, vision scans, label OCR, fit check, planner)
- **Cloudinary & remove.bg accounts** (image hosting + background removal)
- **Mixpanel Project Token** (optional — analytics gracefully disabled if omitted)
- **RevenueCat API Key** (optional for local dev — skipped if unset/dummy)
- **Firebase project (`google-services.json`)** (for Android FCM push notifications in native builds)

### 1. Clone & Install

```bash
git clone https://github.com/som2077/LookAI.git
cd LookAI/app
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` inside `app/` (only `EXPO_PUBLIC_` variables are bundled into the client):

```env
# Supabase (Auth, Database, Storage, Edge Functions)
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Analytics (Mixpanel)
EXPO_PUBLIC_MIXPANEL_TOKEN=your_mixpanel_project_token

# RevenueCat (Subscriptions / Paywall)
EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=goog_xxxxxxxxxxxxxxxxxxxx
# EXPO_PUBLIC_REVENUECAT_APPLE_KEY=appl_xxxxxxxxxxxxxxxxxxxx

# Cloudinary (Optional client upload config)
# EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
# EXPO_PUBLIC_CLOUDINARY_API_KEY=your_api_key
```

### 3. Start the Development Server

```bash
npm run dev
# or clear cache:
npx expo start --clear
```

Other helpful scripts in `app/package.json`:

```bash
npm run typecheck   # TypeScript check (tsc --noEmit)
npm run lint        # ESLint (expo lint)
npm test            # Jest unit & render tests
npm run android     # Native Android build (expo run:android)
```

### 4. Backend Setup (Supabase)

Deploy the active Edge Functions (along with `_shared/*` and `prompts/*.json`):

```bash
supabase functions deploy style-chat openai-proxy planner-agent analyze-cloth-item cloth-label-scan remove-bg virtual-try-on cloudinary-signature delete-account
```

Set the server-side secrets:

```bash
supabase secrets set \
  OPENAI_API_KEY=sk-xxx \
  REMOVEBG_API_KEY=xxx \
  FAL_KEY=xxx \
  CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name \
  CLOUDINARY_API_SECRET=xxx \
  UPSTASH_REDIS_REST_URL=https://xxxx.upstash.io \
  UPSTASH_REDIS_REST_TOKEN=xxx \
  SUPABASE_SERVICE_ROLE_KEY=eyJxxx
```

Push database migrations:

```bash
supabase db push
```

Run the k6 load test against a **dev branch** (never production):

```bash
k6 run -e SUPABASE_URL=https://<branch>.supabase.co -e SUPABASE_JWT_SECRET=<jwt-secret> -e MAX_VUS=200 scripts/loadtest/k6-load-test.js
```

---

## 🔧 Troubleshooting

Having issues? Check the [Troubleshooting Guide](docs/TROUBLESHOOTING.md) for help with common problems.

---

<div align="center">
  <p>Built with ❤️ for modern fashion.</p>
</div>
