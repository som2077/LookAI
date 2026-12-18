<div align="center">
  <img src="assets/images/icon.png" alt="LookAI Logo" width="110" />

# LookAI — Mobile Application (`app/`)

**Your personal AI stylist, digital wardrobe, virtual fitting room, and smart shopping companion built with Expo SDK 54, React Native 0.81.5, and Supabase.**

[![Expo](https://img.shields.io/badge/Expo_SDK_54-1C1E24?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React_Native_0.81.5-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5.9-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NativeWind](https://img.shields.io/badge/NativeWind_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://www.nativewind.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com/)

</div>

---

## Table of Contents

- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Project Architecture](#project-architecture)
- [Navigation & Routes](#navigation--routes)
- [Backend & Edge Functions](#backend--edge-functions)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts & Testing](#scripts--testing)
- [Documentation](#documentation)

---

## Core Features

- **Conversational AI Stylist & Generative UI**:
  - `style-chat` (`react-native-gen-ui`): Streams responses with interactive generative cards — outfit picks verified against your live wardrobe, weather snapshots, streak summaries, inline date/time pickers, outfit comparison, and quick outfit logging.
  - `stylist-chat` (`@assistant-ui/react-native`): Runtime-backed AI stylist with Zod-validated tool schemas.
  - `planner-chat`: Guided outfit planning assistant integrated with your calendar and local weather.
- **Intelligent Wardrobe Digitization**:
  - Single & multi-photo batch scanning (`batch-scan`, up to 5 items at once) using OpenAI Vision (`gpt-4o-mini`), automatic background removal (`remove.bg`), and CDN-optimized **Cloudinary** hosting (`160x160` thumbnails, `512px` cards, `768px` vision transforms).
  - Care label OCR (`label-result`) for ISO/ASTM washing symbols and Fit Check scoring (`fitcheck-result`) tailored to user proportions.
- **Phia-Signal Auto-Profiling (Style DNA)**:
  - Runs `analyze-skin`, `analyze-size`, and `analyze-outfit` in parallel on onboarding full-length photos to infer skin tone, top/pant sizing, style vibes, favorite colors, and preferred textures.
- **Virtual Try-On**:
  - Try garments on full-length photos via **fal.ai** (`fal-ai/fashn/tryon/v1.6`) through `virtual-try-on` and Supabase Storage (`try-on-uploads`).
- **Smart Shopping, Thrift Scout & Rewards**:
  - Camera-based thrift identification and purchase advice.
  - **Should I Buy?** (`should-i-buy`) price comparison, resale value estimation, and store coupon matching.
  - **Thrift Identification** (`identify-thrift-item`) to authenticate vintage/thrift garments from photos.
  - **Price-Drop Tracking** (`check-price-drops`), collections (`shopping_collections`, `saved_products`), **Receipt Import** (`parse-order-receipt`, `gmail-receipt-sync`), shared fitting room carts (`shared_cart_feedback`), and **Shopping Rewards** (`shopping_rewards`, `reward_redemptions`).
- **Weather, Calendar & Outfit Collage**:
  - Real-time **Open-Meteo** forecasts via `expo-location` with a 0–100 Comfort Score, outfit calendar (`calendar.tsx`), outfit collage creator (`create-outfit.tsx` via `react-native-view-shot`), and device calendar sync (`expo-calendar`).
- **Community, Gamification & Monetization**:
  - Community **Explore** feed with multi-emoji reactions, saves, comments, and trend discovery (`trend-feed.tsx`).
  - Daily fashion streaks, Style Score analytics, per-feature AI usage history (`ai_usage_events`), and **RevenueCat** `"pro"` subscriptions.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Runtime & Framework** | Expo SDK 54 (`~54.0.34`), React Native `0.81.5`, React `19.1.0`, TypeScript `~5.9.2`, Hermes, New Architecture + React Compiler |
| **Routing & Tabs** | Expo Router v6 (`typedRoutes`), React Navigation v7 (`material-top-tabs`), custom floating tab bar + `AddActionMenu` |
| **Authentication** | Supabase Auth (`@supabase/supabase-js`) — Google OAuth (`expo-web-browser` + `look-ai://auth/callback`) persisted in `AsyncStorage` |
| **Database & Backend** | Supabase PostgreSQL (RLS with `auth.jwt() ->> 'sub'`), Storage (`try-on-uploads`, `full-length-pics`), Realtime (`notifications`, `wardrobe_items`), 18 Deno Edge Functions |
| **AI & Vision** | OpenAI (`gpt-4o-mini`, `gpt-4o`) via `style-chat`, `openai-proxy`, `planner-agent`, `analyze-*`, `identify-thrift-item`, `parse-order-receipt`; Google Gemini (optional fallback in `phia-vision.ts`); **fal.ai** (`fashn/tryon/v1.6`) |
| **Media & CDN** | `remove.bg` (key rotation), Cloudinary (signed uploads + `q_auto,f_auto` transforms), `expo-image`, `expo-camera`, `expo-image-picker`, `expo-media-library` |
| **State & Storage** | Zustand v5 with user-namespaced persistence (`AsyncStorage` & `expo-secure-store`) |
| **Styling & Motion** | NativeWind v4, Tailwind CSS v3, `@expo-google-fonts/inter`, `react-native-reanimated`, `react-native-gesture-handler`, `@shopify/flash-list`, `@gorhom/bottom-sheet`, `lottie-react-native`, `react-native-svg` |
| **Weather & Device** | Open-Meteo API, `expo-location`, `expo-calendar`, `expo-audio`, `expo-haptics`, `react-native-calendars`, `react-native-date-picker`, `react-native-webview` |
| **Billing & Telemetry** | RevenueCat (`react-native-purchases`, `react-native-purchases-ui`), Mixpanel (`mixpanel-react-native`), Firebase Cloud Messaging (`@react-native-firebase/messaging`), `expo-notifications`, Upstash Redis (Edge Function rate limiting) |
| **Testing & QA** | Jest (`jest-expo`), React Native Testing Library, ESLint (`eslint-config-expo`), `tsc --noEmit`, k6 load testing |

---

## Project Architecture

`app/src/` follows a **Feature-Sliced / Screaming Architecture**:

```text
app/
├── src/
│   ├── app/                          # Expo Router v6 routes & layouts
│   │   ├── _layout.tsx               # Root providers (GestureHandler, Auth, SafeArea, Onboarding, ErrorBoundary, Toast)
│   │   ├── index.tsx & get-started.tsx
│   │   ├── auth/callback.tsx         # OAuth redirect handler
│   │   ├── (auth)/                   # Unauthenticated routes (sign-in)
│   │   ├── (root)/                   # Authenticated app screens
│   │   │   ├── (tabs)/               # Home (index), Explore, Shop, Profile
│   │   │   ├── (ai-features)/        # style-chat, stylist-chat, planner-chat, outfit (VTO), look-ai, outfit-suggestion, outfit-log-detail, history
│   │   │   ├── (analytics)/          # score
│   │   │   ├── (social)/             # trend-feed
│   │   │   ├── (subscription)/       # subscription, manage-subscription
│   │   │   ├── (wardrobe)/           # saved, wardrobe-highlights
│   │   │   ├── add-clothes/          # camera, batch-scan, cloth-scan, scanning, scan-result, label-result, fitcheck-result, form, success, wardrobe-select
│   │   │   ├── log-outfit/           # camera, analyzing, confirm, details, info, success
│   │   │   ├── onboarding/           # gender, age, height, body-type, style-preference, full-length-pics, nickname, comparison, trust, where-did-you-hear, setup-account
│   │   │   ├── shopping/             # index, browser
│   │   │   ├── ai-usage/[feature].tsx
│   │   │   ├── cloth-details/[id].tsx
│   │   │   ├── post/[id].tsx, post-detail.tsx, user/[id].tsx
│   │   │   └── calendar.tsx, create-outfit.tsx, plan-outfit.tsx, notifications.tsx, personal-details.tsx, scan-history.tsx, wardrobe-selection.tsx, privacy.tsx, terms.tsx
│   │   └── api/affiliate-products/   # Web/SSR RapidAPI ASOS proxy
│   ├── components/
│   │   ├── ai-elements/              # Streaming message, reasoning, collapsible, prompt input, tool wrappers
│   │   └── chat/                     # Generative chat cards (WeatherCard, OutfitSuggestionCard, StreakCard, CalendarDateCard, InlineDatePickerCard, CompareCard, etc.)
│   ├── features/                     # Isolated domain modules (api/, model/, ui/, lib/, data/)
│   │   ├── ai-styling/
│   │   ├── calendar/
│   │   ├── chat/
│   │   ├── onboarding/
│   │   ├── outfits/
│   │   ├── payments/
│   │   ├── profile/
│   │   ├── scanning/
│   │   ├── shopping/
│   │   ├── social/
│   │   ├── wardrobe/
│   │   └── weather/
│   ├── fixtures/                     # Cross-feature fallback data and bundled product catalog
│   ├── widgets/                      # Home and navigation UI composed from multiple features
│   ├── shared/                       # Shared infrastructure
│   │   ├── api/                      # http.ts request wrapper & ApiError
│   │   ├── auth/                     # AuthContext, useAuth(), useUser(), oauth.ts
│   │   ├── cloudinary/               # Signed upload client & responsive CDN URL transforms
│   │   ├── config/                   # env.ts validator, suppress-logs
│   │   ├── constants/                # Inter font aliases, shared Lottie/asset URLs & occasion icons
│   │   ├── hooks/                    # useDebounce, useThrottle
│   │   ├── notifications/            # Firebase FCM service + chime notification hook
│   │   ├── realtime/                 # Singleton Supabase Realtime manager
│   │   ├── storage/                  # User-namespaced AsyncStorage & SecureStore wrappers
│   │   ├── supabase/                 # Client, database.types.ts, 30s cached query + dedup
│   │   ├── telemetry/                # Mixpanel analytics & trackAiUsage()
│   │   ├── testing/                  # Mock wardrobe items for tests/previews
│   │   ├── theme/                    # Color & design tokens
│   │   ├── ui/                       # Reusable backgrounds, primitives, ErrorStateView, Toast, Skeleton
│   │   └── utils/                    # Date, platform, timing helpers
│   └── __tests__/                    # App-wide router render tests
├── assets/                           # App icons, Android mipmaps, Lottie icons, WebM animations, sounds, body-type images
├── scripts/                          # expo-start.js, generate-chime.js, pad-icon.js, loadtest/
├── supabase/                         # config.toml, 18 Edge Functions, prompts/, migrations/
└── test/                             # Jest setup & native module mocks
```

---

## Backend & Edge Functions

All **18** Deno Edge Functions in `supabase/functions/` enforce JWT verification (`verify_jwt = true` in `supabase/config.toml`) and Upstash Redis per-user rate limiting:

- **AI Chat & Planning**: `style-chat`, `openai-proxy`, `planner-agent`
- **Wardrobe Scanning & Media**: `analyze-cloth-item`, `cloth-label-scan`, `remove-bg`, `virtual-try-on`, `cloudinary-signature`
- **Phia Auto-Profiling**: `analyze-skin`, `analyze-size`, `analyze-outfit`
- **Shopping & Receipts**: `shopping-search`, `should-i-buy`, `identify-thrift-item`, `check-price-drops`, `parse-order-receipt`, `gmail-receipt-sync`
- **Account**: `delete-account`

See [`../docs/API_EDGE_FUNCTIONS.md`](../docs/API_EDGE_FUNCTIONS.md) for payloads, secrets, and rate limits.

---

## Getting Started

```bash
cd app
npm install
cp .env.example .env
npm run dev
```

For native Android builds (`google-services.json` required for FCM):

```bash
npm run android
```

---

## Environment Variables

Client-side variables in `app/.env` (must use `EXPO_PUBLIC_` prefix):

| Variable | Required | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous public key |
| `EXPO_PUBLIC_MIXPANEL_TOKEN` | Optional | Mixpanel project token (gracefully disabled if omitted) |
| `EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY` | Optional | RevenueCat Google Play SDK key |
| `EXPO_PUBLIC_REVENUECAT_APPLE_KEY` | Optional | RevenueCat App Store SDK key |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for client uploads |
| `EXPO_PUBLIC_CLOUDINARY_API_KEY` | Optional | Cloudinary public API key |

Server-side secrets (set via `supabase secrets set`, never bundled into the client):

- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `SERPAPI_API_KEY` (live shopping results and visual matches) or `SERPER_API_KEY` (text shopping results only)
- `REMOVEBG_API_KEY` (or `REMOVEBG_API_KEYS` comma-separated for rotation)
- `FAL_KEY`
- `CLOUDINARY_URL` / `CLOUDINARY_API_SECRET`
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`
- `GOOGLE_GEMINI_API_KEY` (optional fallback for Phia vision helpers)

Camera thrift identification uses `identify-thrift-item` and needs `OPENAI_API_KEY` or the `GOOGLE_GEMINI_API_KEY` fallback. Purchase advice can use `shopping-search` for live comparisons when a shopping search provider key is configured. The Shop tab and standalone shopping browser are currently removed from navigation.

---

## Scripts & Testing

| Command | Description |
| --- | --- |
| `npm run dev` / `npm start` | Start Expo Metro dev server (`UV_THREADPOOL_SIZE=16 --max-workers 4`) |
| `npm run dev:android` | Start Expo targeting Android on port `8081` |
| `npm run android` / `npm run ios` | Build and run native Android/iOS project |
| `npm run dev:web` / `npm run build:web` | Run or build the sibling `website/` Next.js app |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`expo lint`) |
| `npm test` | Run Jest unit & router render tests (`test/jest-env-setup.js`) |

---

## Documentation

- [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) — System design, auth, AI pipelines, caching, Realtime, and security
- [`../docs/API_EDGE_FUNCTIONS.md`](../docs/API_EDGE_FUNCTIONS.md) — Complete reference for all 18 Edge Functions
- [`../docs/DATABASE.md`](../docs/DATABASE.md) — PostgreSQL schema, ER diagram, RLS policies, RPCs, and migrations
- [`../docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md) — EAS Build, store submission, Supabase setup, and monitoring
- [`../docs/SETUP.md`](../docs/SETUP.md) — Cloth Scan backend quick-start
- [`../docs/TROUBLESHOOTING.md`](../docs/TROUBLESHOOTING.md) — Common errors and diagnostics
- [`../docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) — Contribution workflow and coding standards
- [`scripts/loadtest/README.md`](scripts/loadtest/README.md) — k6 load testing instructions
