# Look AI — Troubleshooting Guide

> **Status:** Living reference · **Last updated:** 2026-12-06

This guide covers common issues, their symptoms, and how to diagnose and fix them in Look AI (`app/`).

---

## Table of Contents

- [Quick Diagnostics](#quick-diagnostics)
- [Authentication Issues (Supabase Auth)](#authentication-issues-supabase-auth)
- [Supabase / Backend Issues](#supabase--backend-issues)
- [Edge Functions & AI Issues](#edge-functions--ai-issues)
- [Image Pipeline Issues](#image-pipeline-issues)
- [Streaks & Gamification Issues](#streaks--gamification-issues)
- [Build & Deployment Issues](#build--deployment-issues)
- [Runtime / Crash Issues](#runtime--crash-issues)
- [Performance Issues](#performance-issues)
- [State Sync Issues](#state-sync-issues)

---

## Quick Diagnostics

```bash
cd app

# 1. Start dev server with clean Metro cache
npx expo start --clear

# 2. Typecheck & lint
npm run typecheck
npm run lint

# 3. Run unit tests
npm test

# 4. Verify client env variables
cat .env | grep EXPO_PUBLIC_
```

**Common error patterns:**

| Error | Likely Category |
| --- | --- |
| `401 Unauthorized` | Supabase Auth session expired or missing JWT (`verify_jwt = true`) |
| `403 Forbidden` / `42501` | RLS policy mismatch (`(auth.jwt() ->> 'sub')::text`) |
| `Network request failed` | Offline, bad `EXPO_PUBLIC_SUPABASE_URL`, or unreachable Edge Function |
| `Failed to load module` | Metro cache issue or missing native prebuild |
| `Native module cannot be null` | Native dependency changed without `expo run:android` / `expo prebuild` |
| `429 Rate limit exceeded` | Upstash Redis per-user Edge Function limit reached |
| `Missing EXPO_PUBLIC_SUPABASE_URL` | `app/.env` missing required Supabase environment variables |

---

## Authentication Issues (Supabase Auth)

### Symptom: "Continue with Google" fails or does not redirect back to the app

**Diagnosis:**
1. Check `app/app.config.ts` has `scheme: "look-ai"`.
2. Check Supabase Dashboard → **Authentication → Providers → Google** is enabled.
3. Check Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs** includes `look-ai://auth/callback`.

**Fix:**
- Add `look-ai://auth/callback` (and your Expo Go dev URL if testing in Expo Go) to Supabase Auth Redirect URLs.
- Verify `src/app/(auth)/sign-in.tsx` handles both `code` (`exchangeCodeForSession`) and hash tokens (`setSession`).

### Symptom: Email OTP not delivering or invalid

**Diagnosis:**
1. Email auth uses `supabase.auth.signInWithOtp` and 6-digit `supabase.auth.verifyOtp` (`src/app/(auth)/email.tsx`).
2. OTP resend enforces a 30-second cooldown timer.

**Fix:**
- Check Supabase Dashboard → **Authentication → Email Templates / SMTP settings** and rate limits.
- Check spam/junk folder and verify the 6-digit numeric code hasn't expired.

### Symptom: Session lost or not refreshing

**Diagnosis:**
1. Sessions are stored in `@react-native-async-storage/async-storage` (`SupabaseAuthStorage` in `src/shared/supabase/client.ts`).
2. `AuthProvider` (`src/shared/auth/AuthContext.tsx`) starts token auto-refresh only when the app is foregrounded.

**Fix:**
- Ensure `AuthProvider` wraps the root app in `src/app/_layout.tsx`.
- Verify `AsyncStorage` is not being cleared unintentionally outside `useDeleteAccount`.

---

## Supabase / Backend Issues

### Symptom: "Missing column", missing RPC, or "table does not exist"

**Diagnosis:**
1. Check `app/supabase/migrations/` for unapplied migrations (e.g., `ai_usage_events`, `get_ai_usage_summary`, `check_username_available`, `weather_city`, `item_ids`).

**Fix:**
```bash
supabase db push
```

### Symptom: RLS policies blocking owner writes (403 / 42501)

**Diagnosis:**
1. Policies must use `(auth.jwt() ->> 'sub')::text = user_id::text`.
2. `streak_logs` upserts require the `UPDATE` policy added in `20260810190000_add_streak_logs_update_policy.sql`.

**Fix:**
- Apply `20260810160812_fix_rls_clerk_predicates.sql` and `20260810190000_add_streak_logs_update_policy.sql` via `supabase db push`.

### Symptom: Realtime not receiving updates

**Diagnosis:**
1. Only `user_profiles`, `notifications`, and `wardrobe_items` are in the `supabase_realtime` publication.
2. `community_posts` is intentionally excluded (uses pull-to-refresh + pagination).

**Fix:**
- Check `shared/realtime/manager.ts` subscription logs and verify the table is in `supabase_realtime`.

---

## Edge Functions & AI Issues

### Symptom: Edge Function returns 401

**Diagnosis:**
All 10 Edge Functions have `verify_jwt = true` in `supabase/config.toml` and require a valid authenticated user JWT (not just the anon key).

**Fix:**
- Ensure the user is signed in (`useAuth().isSignedIn === true`).
- For `style-chat` (`PreparedOpenAI` in `chatTransport.ts`), verify a fresh `access_token` from `getToken()` was passed before sending.

### Symptom: AI chat, scan, or label OCR fails with 500 or fallback response

**Diagnosis:**
1. All active AI features use **OpenAI** (`OPENAI_API_KEY` secret in Supabase).
2. `style-chat`, `openai-proxy`, `planner-agent`, `analyze-cloth-item`, and `cloth-label-scan` require `OPENAI_API_KEY`.

**Fix:**
```bash
supabase secrets set OPENAI_API_KEY=sk-your_openai_key
supabase functions logs openai-proxy
supabase functions logs style-chat
```

### Symptom: Edge Function returns 429 (Rate limit exceeded)

**Diagnosis:**
Upstash Redis fixed-window counters (`_shared/rate-limit.ts`) limit calls per user per minute (`5` for `analyze-cloth-item` & `virtual-try-on`, `10` for `remove-bg` & `cloth-label-scan`, `20` for `cloudinary-signature`, `30` for `style-chat` / `openai-proxy` / `planner-agent`, `60` for `resolve-outfit`).

**Fix:**
- Wait for the 60-second window (`Retry-After: 60`) to reset.

### Symptom: Virtual Try-On fails or times out

**Diagnosis:**
1. `virtual-try-on` uploads images to `try-on-uploads` bucket first, then calls **fal.ai** (`fal-ai/fashn/tryon/v1.6`) with a 45s timeout (`FAL_KEY` secret).
2. Screen also checks `isPro` from `useRevenueCat()`.

**Fix:**
- Verify `FAL_KEY` is set in Supabase secrets and has remaining fal.ai credits.
- Check `try-on-uploads` bucket policies and 10 MB / `image/*` constraints.

---

## Image Pipeline Issues

### Symptom: Background removal fails or returns original image

**Diagnosis:**
1. `cloudinary-upload.ts` and `remove-bg` / `analyze-cloth-item` rotate through comma-separated `REMOVEBG_API_KEYS` / `REMOVEBG_API_KEY`.
2. If all keys fail or have no credits, `uploadToCloudinaryWithBgRemoval` falls back to uploading the original photo.

**Fix:**
- Check remaining credits on remove.bg and update `REMOVEBG_API_KEY` / `REMOVEBG_API_KEYS` in Supabase secrets.

### Symptom: Cloudinary upload returns unsigned / signature error

**Diagnosis:**
1. Signed uploads use either `cloudinary-signature` Edge Function (requires `CLOUDINARY_API_SECRET` in Supabase secrets) or client `EXPO_PUBLIC_CLOUDINARY_API_SECRET` via `expo-crypto` SHA-1.

**Fix:**
```bash
supabase secrets set CLOUDINARY_API_SECRET=your_secret CLOUDINARY_URL=cloudinary://key:secret@cloud
supabase functions deploy cloudinary-signature
```

---

## Streaks & Gamification Issues

### Symptom: Streak counter or `app_open` log returns 403 / fails to sync

**Diagnosis:**
1. `app/(root)/_layout.tsx` and `useStreakSync.ts` upsert into `streak_logs` (`onConflict: "user_id,activity_date"`).
2. Missing `UPDATE` RLS policy causes upserts on existing dates to fail with 403.

**Fix:**
- Ensure migration `20260810190000_add_streak_logs_update_policy.sql` is applied.

---

## Build & Deployment Issues

### Symptom: Metro bundler cache issues or missing `@tabler/icons-react-native` exports

**Fix:**
```bash
cd app
npx expo start --clear
# Or deep clean:
rm -rf node_modules/.cache .expo
npx expo start --clear
```

### Symptom: Native module not found (Firebase, RevenueCat, Camera, DatePicker, Blur)

**Diagnosis:**
Look AI uses native modules (`@react-native-firebase/*`, `react-native-purchases`, `react-native-date-picker`, `expo-camera`, `expo-calendar`, etc.) that do not run inside standard Expo Go.

**Fix:**
```bash
npx expo prebuild --clean
npx expo run:android   # or EAS development build
```

---

## Runtime / Crash Issues

### Symptom: Error boundary triggered (`ErrorStateView`) or offline screen shown

**Diagnosis:**
1. `src/app/_layout.tsx` checks connectivity via a `HEAD` request to `EXPO_PUBLIC_SUPABASE_URL` on startup and foreground return (throttled to 60s).
2. Unhandled JS render errors are caught by `AppErrorBoundary` (`src/shared/ui/ErrorStateView.tsx`).

**Fix:**
- Check Metro/device logs for the caught error stack trace.
- Ensure `EXPO_PUBLIC_SUPABASE_URL` is valid and reachable.

### Symptom: Mixpanel events not appearing

**Diagnosis:**
1. Mixpanel initializes in pure-JS mode in `src/shared/telemetry/mixpanel.ts` using `EXPO_PUBLIC_MIXPANEL_TOKEN`.
2. If `EXPO_PUBLIC_MIXPANEL_TOKEN` is missing, analytics log `[Analytics] Mixpanel token missing, telemetry disabled.` and become a safe no-op.

**Fix:**
- Set `EXPO_PUBLIC_MIXPANEL_TOKEN` in `app/.env` and restart Expo (`npx expo start --clear`).

### Symptom: Firebase push notification crash

**Fix:**
- Ensure `app/google-services.json` is present and valid for `com.lookai.android`.
- Rebuild native code with `npx expo prebuild --clean && npx expo run:android`.

---

## Performance Issues

### Symptom: Slow scrolling or high memory on Wardrobe / Explore

**Fix:**
- Both screens use `@shopify/flash-list` and `expo-image` (`memory-disk` cache) with `cloudinaryUrl(..., "card")` (`512px`, `q_auto,f_auto`).
- Avoid loading full-resolution un-transformed images in list grids.

---

## State Sync Issues

### Symptom: Stale data from a previous user after switching accounts

**Diagnosis:**
User-scoped stores use `namespacedAsyncStorage` / `namespacedSecureStorage` (`src/shared/storage/namespacedStorage.ts`) keyed by `${userId}_` and reset via `syncStoresWithUser()`.

**Fix:**
- Ensure any new persisted Zustand store registers with `registerStoreRehydration` and `registerStoreReset`.
- Pull-to-refresh or call `invalidateSupabaseCache(table, userId)` after out-of-band mutations.
