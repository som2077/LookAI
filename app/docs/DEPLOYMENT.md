# Look AI — Deployment Guide

> **Status:** Living reference · **Last updated:** 2026-12-06

This guide covers deploying Look AI (`app/`) to production, including environment setup, Expo / EAS Build configuration, Supabase backend setup, and Edge Function publishing.

---

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Environment Variables (Production)](#environment-variables-production)
- [Expo / EAS Build](#expo--eas-build)
- [Supabase Backend Setup](#supabase-backend-setup)
- [Edge Functions Deployment](#edge-functions-deployment)
- [Store Submission](#store-submission)
- [Rollback Plan](#rollback-plan)
- [Post-Deployment Checklist](#post-deployment-checklist)
- [Monitoring](#monitoring)
- [Troubleshooting Common Issues](#troubleshooting-common-issues)

---

## Overview

Look AI is an Expo (SDK 54) / React Native (0.81.5) app backed by **Supabase** (Auth, PostgreSQL, Storage, Realtime, Edge Functions), **OpenAI**, **fal.ai**, **remove.bg**, **Cloudinary**, **RevenueCat**, **Mixpanel**, and **Firebase Cloud Messaging**.

```text
┌──────────────────────────────────────────────────────┐
│                    DEV / STAGING                     │
│  ┌─────────────┐    ┌──────────────────────────┐     │
│  │  Expo Dev   │    │  Supabase Dev Branch     │     │
│  │  (local)    │    │  (isolated DB + funcs)   │     │
│  └─────────────┘    └──────────────────────────┘     │
└──────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────┐
│                    PRODUCTION                        │
│  ┌──────────────┐   ┌──────────────┐  ┌───────────┐  │
│  │  App Store   │   │  Play Store  │  │ Supabase  │  │
│  │  (iOS)       │   │  (Android)   │  │ Production│  │
│  └──────────────┘   └──────────────┘  └───────────┘  │
└──────────────────────────────────────────────────────┘
```

---

## Prerequisites

- **Expo Account** with EAS enabled (`https://expo.dev`, project ID `005a59eb-88ff-44f1-a83f-4641dd97875b`)
- **Apple Developer Account** (for iOS builds)
- **Google Play Console** (for Android builds, package `com.lookai.android`)
- **Supabase Project** (Auth, PostgreSQL, Storage, Edge Functions)
- **OpenAI API Account** (`OPENAI_API_KEY`)
- **fal.ai Account** (`FAL_KEY` for `virtual-try-on`)
- **remove.bg & Cloudinary Accounts**
- **Upstash Redis** (for Edge Function rate limiting)
- **RevenueCat Project** (for subscriptions and `"pro"` entitlement)
- **Mixpanel Project** (`EXPO_PUBLIC_MIXPANEL_TOKEN`)
- **Firebase Project** (`google-services.json` for Android FCM push notifications)

---

## Environment Variables (Production)

Production secrets live in **two places**:

1. **EAS environment variables** (client-bundled `EXPO_PUBLIC_*` values)
2. **Supabase Secrets** (server-only API keys for Edge Functions)

### Expo EAS Client Variables

```env
# Supabase (Auth, Database, Storage, Edge Functions)
EXPO_PUBLIC_SUPABASE_URL=https://prod.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJprod_xxx

# Analytics (Mixpanel)
EXPO_PUBLIC_MIXPANEL_TOKEN=your_mixpanel_project_token

# RevenueCat (Subscriptions / Paywall)
EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=goog_xxx
EXPO_PUBLIC_REVENUECAT_APPLE_KEY=appl_xxx

# Cloudinary (Optional client upload config)
EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=xxx
EXPO_PUBLIC_CLOUDINARY_API_KEY=xxx
```

> **Security note**: Never prefix server secrets (`OPENAI_API_KEY`, `FAL_KEY`, `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_TOKEN`) with `EXPO_PUBLIC_` in production builds.

### Supabase Secrets (Edge Functions)

Set these via CLI or Supabase Dashboard (**Settings → Edge Functions → Secrets**):

```bash
supabase secrets set \
  SUPABASE_SERVICE_ROLE_KEY=eyJprod_xxx \
  OPENAI_API_KEY=sk-prod_xxx \
  REMOVEBG_API_KEY=xxx \
  FAL_KEY=xxx \
  CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name \
  CLOUDINARY_API_SECRET=xxx \
  UPSTASH_REDIS_REST_URL=https://xxxx.upstash.io \
  UPSTASH_REDIS_REST_TOKEN=xxx
```

---

## Expo / EAS Build

### 1. EAS Profiles (`app/eas.json`)

```json
{
  "cli": {
    "version": ">= 20.2.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true,
      "env": {
        "EAS_BUILD_NPM_INSTALL": "1",
        "EAS_SKIP_AUTO_FINGERPRINT": "1"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

### 2. App Configuration (`app/app.config.ts`)

Key native settings configured in `app.config.ts`:

- **App / Slug / Scheme**: `Look AI` / `look-ai` / `look-ai://` (version `4.2.9`)
- **Android Package**: `com.lookai.android` (`edgeToEdgeEnabled: true`, `googleServicesFile: "./google-services.json"`)
- **Engine & Architecture**: Hermes JS engine, `newArchEnabled: true`, `experiments.typedRoutes: true`, `experiments.reactCompiler: true`
- **OTA Updates**: `updates.url` configured with `runtimeVersion: { policy: "appVersion" }`
- **Active Expo Plugins**: `expo-router`, `expo-location`, `expo-camera`, `expo-media-library`, `expo-splash-screen`, `expo-web-browser`, `expo-font`, `expo-secure-store`, `expo-audio`, `expo-localization`, `expo-calendar`, `@react-native-firebase/app`, `@react-native-firebase/messaging`

### 3. Build & Submit

```bash
cd app

# Build production binaries
eas build --platform android --profile production
eas build --platform ios --profile production

# Submit to stores
eas submit --platform android --latest
eas submit --platform ios --latest
```

---

## Supabase Backend Setup

### 1. Authentication Providers

Configure **Supabase Auth** in the Supabase Dashboard (**Authentication → Providers**):

- **Google OAuth**: Enable Google provider and add the deep-link redirect URL `look-ai://auth/callback` under **Authentication → URL Configuration → Redirect URLs**.
- **Email OTP**: Enable Email provider so `signInWithOtp` and 6-digit `verifyOtp` work as configured in `src/app/(auth)/email.tsx`.

### 2. Deploy Database Migrations

```bash
supabase db push
```

Ensure all migrations through `20260831220000_optimization_indexes.sql` are applied, including `ai_usage_events`, `get_ai_usage_summary`, `get_ai_usage_history`, `check_username_available`, `calendar_plans`, and hot-path indexes.

### 3. Verify Storage Buckets

Ensure both public buckets exist with 10 MB `file_size_limit` and `image/*` `allowed_mime_types`:

- `try-on-uploads` (authenticated INSERT, public SELECT)
- `full-length-pics` (authenticated uploads for onboarding photos)

### 4. Verify Realtime Publication

Ensure `supabase_realtime` publishes `user_profiles`, `notifications`, and `wardrobe_items` (`community_posts` is intentionally excluded).

---

## Edge Functions Deployment

All **10** Edge Functions in `supabase/config.toml` enforce `verify_jwt = true`.

| Function | Purpose | Rate Limit | Verify JWT |
| --- | --- | --- | --- |
| `style-chat` | Streaming AI chat + weather + outfit resolver | 30/min (60/min resolve) | **Yes** |
| `openai-proxy` | Streaming/JSON OpenAI proxy | 30/min/user | **Yes** |
| `planner-agent` | Step-based outfit planner | 30/min/user | **Yes** |
| `analyze-cloth-item` | Upload + `remove.bg` + OpenAI Vision scan | 5/min/user | **Yes** |
| `cloth-label-scan` | Care label OCR | 10/min/user | **Yes** |
| `remove-bg` | Background removal proxy | 10/min/user | **Yes** |
| `virtual-try-on` | fal.ai try-on (`fashn/tryon/v1.6`) | 5/min/user | **Yes** |
| `cloudinary-signature` | Signed upload/delete params | 20/min/user | **Yes** |
| `delete-account` | Supabase Auth user deletion (`admin.deleteUser`) | — | **Yes** |
| `gemini-proxy` | Legacy Gemini proxy (unused by client) | 30/min/user | **Yes** |

Deploy active functions:

```bash
supabase functions deploy style-chat openai-proxy planner-agent analyze-cloth-item cloth-label-scan remove-bg virtual-try-on cloudinary-signature delete-account
```

> **Note:** Remove legacy `verify-purchase` / `billing-webhook` functions from the Supabase Dashboard if any old copies remain deployed.

---

## Store Submission

1. **iOS (App Store Connect)**: Configure Bundle ID, upload build via `eas submit --platform ios`, attach privacy policy, configure RevenueCat App Store key (`EXPO_PUBLIC_REVENUECAT_APPLE_KEY`).
2. **Android (Google Play Console)**: Package `com.lookai.android`, upload `.aab` via `eas submit --platform android`, link Play Console service account in RevenueCat, configure `EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY`, and verify `google-services.json` matches your FCM app.

---

## Rollback Plan

- **JS-only patches**: Publish an OTA update via `eas update` (`expo-updates`) matching the deployed `appVersion`.
- **Native / dependency changes**: Bump version/versionCode, rebuild via `eas build`, and resubmit.
- **Backend**: Restore Postgres via Supabase Point-in-Time Recovery or redeploy prior Edge Function versions from Git.

---

## Post-Deployment Checklist

- [ ] **Auth flow**: Google OAuth (`look-ai://auth/callback`) and Email OTP (6-digit code) succeed and persist sessions across app restarts.
- [ ] **Core features**: Wardrobe scan + bg-removal + Cloudinary upload, Fit Check, Label OCR, Style Chat, Virtual Try-On, Calendar, and Streaks work end-to-end.
- [ ] **Edge Functions**: All active functions enforce `verify_jwt = true` and Upstash rate limits return `429` above threshold.
- [ ] **Push notifications**: FCM token saves to `user_profiles.fcm_token` and notifications deliver.
- [ ] **RevenueCat**: `"pro"` entitlement unlocks limits (`PRO_WARDROBE_LIMIT = 200`, unlimited scans/VTO) and restores purchases.
- [ ] **Telemetry**: Mixpanel events (`EXPO_PUBLIC_MIXPANEL_TOKEN`) and `ai_usage_events` rows record cleanly.
- [ ] **Account deletion**: `useDeleteAccount` purges media, DB rows, local storage, and removes the user via `delete-account`.

---

## Monitoring

- **Mixpanel**: Track user funnels, screen views, and `ai_usage_tracked` events.
- **Supabase Dashboard**: Monitor API logs, Postgres performance, Auth logs, and Edge Function logs.
- **In-App AI Usage**: Query `ai_usage_events` / `get_ai_usage_summary` for per-feature adoption.
- **RevenueCat Dashboard**: Monitor active subscriptions, trials, churn, and entitlements.

---

## Troubleshooting Common Issues

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed diagnosis steps.

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Edge Function returns 401 | Missing/expired Supabase Auth session token | Ensure caller uses `supabase.functions.invoke()` or valid `Authorization: Bearer <access_token>` |
| Google OAuth hangs or fails | Redirect URI mismatch | Verify `look-ai://auth/callback` is whitelisted in Supabase Auth Redirect URLs |
| Rate limit errors (429) | Upstash Redis limit hit or misconfigured | Wait 60s window or check `UPSTASH_REDIS_REST_*` secrets |
| AI features fail with 500 | Missing `OPENAI_API_KEY` or `FAL_KEY` | Verify secrets via `supabase secrets list` |
| Push notifications not received | Missing `google-services.json` or FCM permission | Check `app.config.ts` `googleServicesFile` and device notification permissions |
