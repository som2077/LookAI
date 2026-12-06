# Look AI — Edge Functions API Reference

> **Status:** Living reference · **Last updated:** 2026-12-06

This document describes all **10** Supabase Edge Functions configured in `app/supabase/config.toml` and `app/supabase/functions/`, including their purpose, inputs, outputs, AI models, rate limits, and client calling patterns.

---

## Table of Contents

- [Overview](#overview)
- [Common Patterns](#common-patterns)
- [Function Reference](#function-reference)
  - [style-chat](#style-chat)
  - [openai-proxy](#openai-proxy)
  - [planner-agent](#planner-agent)
  - [analyze-cloth-item](#analyze-cloth-item)
  - [cloth-label-scan](#cloth-label-scan)
  - [remove-bg](#remove-bg)
  - [virtual-try-on](#virtual-try-on)
  - [cloudinary-signature](#cloudinary-signature)
  - [delete-account](#delete-account)
  - [gemini-proxy (Legacy)](#gemini-proxy-legacy)
- [Rate Limiting](#rate-limiting)
- [Prompts Directory](#prompts-directory)
- [Local Development](#local-development)

---

## Overview

Edge Functions run on Supabase's Deno runtime and act as the authenticated server-side boundary between the Expo client and external APIs (**OpenAI**, **remove.bg**, **fal.ai**, **Cloudinary**, **Open-Meteo**), plus rate limiting via **Upstash Redis**.

```text
┌─────────────┐     ┌──────────────────────────┐     ┌────────────────────────┐
│  Expo App   │────▶│  Supabase Edge Function  │────▶│ External APIs / DB     │
│ (Supabase   │     │ (verify_jwt = true +     │     │ OpenAI · fal.ai ·      │
│  Auth JWT)  │     │  Upstash Rate Limit)     │     │ remove.bg · Cloudinary │
└─────────────┘     └──────────────────────────┘     │ Open-Meteo · Postgres  │
                                                     └────────────────────────┘
```

Deploy all active functions:

```bash
supabase functions deploy style-chat openai-proxy planner-agent analyze-cloth-item cloth-label-scan remove-bg virtual-try-on cloudinary-signature delete-account
```

---

## Common Patterns

### JWT Verification (`supabase/config.toml`)

All **10** functions in `supabase/config.toml` have `verify_jwt = true`, meaning requests must carry a valid Supabase Auth user session JWT (sent automatically by `supabase.functions.invoke()` or explicitly via `Authorization: Bearer <access_token>`). Most functions also extract `userId` via `getUserIdFromJwt(authHeader)` from `_shared/rate-limit.ts`.

### Shared Helpers (`supabase/functions/_shared/`)

- `rate-limit.ts`: `checkRateLimit(fnName, userId, limit, windowSeconds)`, `getUserIdFromJwt()`, `rateLimitBody()`.
- `validate.ts`: `readJsonBody()`, `isObject()`, `isString()`, `isRequiredString()`, `asEnum()`, `ValidationError`, `validationErrorResponse()`.
- `fetch-with-timeout.ts`: `fetchWithTimeout()` with configurable timeouts, retries, and `TimeoutError`.
- `prompt-loader.ts`: Loads and interpolates prompt JSON templates from `supabase/functions/prompts/`.
- `supabase-client.ts`: `createUserClient(url, anonKey, bearerToken)` for RLS-enforced queries inside functions.
- `weather.ts`: `fetchWeather()` & `fetchWeatherAt()` powered by **Open-Meteo** (no API key needed).
- `careSymbols.ts`: Care symbol dictionary used by label scanning.

---

## Function Reference

### style-chat

**Purpose**: Powers the generative-UI `Style Chat` screen (`src/app/(root)/(ai-features)/style-chat.tsx`). Supports three modes on the same endpoint:

1. **`POST /functions/v1/style-chat` (Chat Completion / Streaming)**:
   - Fetches the user's last 24h state (`wardrobe_items`, `logged_outfits`, `planned_events`, `streak_logs`, `user_profiles`) via `recent_context.ts` / `wardrobe.ts` (capped at `4,000` chars).
   - Injects device GPS coordinates (`userLocation: { lat, lon, locality }`) as `<user_location>…</user_location>`.
   - Forces OpenAI model **`gpt-4o-mini`**, `max_tokens: 800`, `parallel_tool_calls: false`, `stop: ["\n\n\n"]`, and `prompt_cache_key: "style-chat:<userId>"`.
   - Streams SSE (`text/event-stream`) when `stream: true`.
2. **`GET /functions/v1/style-chat?action=weather`**:
   - Accepts `lat` + `lon` (+ optional `locality`) or `city` (+ optional `date`).
   - Returns a live `WeatherSnapshot` + 6-hour forecast from **Open-Meteo** (`_shared/weather.ts`).
3. **`POST /functions/v1/style-chat?action=resolve-outfit`**:
   - Accepts `{ occasion, outfits: [{ label, style_note, why, score, items: [{ id }] }] }`.
   - Resolves item IDs against `wardrobe_items` using the caller's JWT (RLS enforces ownership) and returns verified names, colors, categories, and image URLs.

**Path**: `supabase/functions/style-chat/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: `30/min/user` (chat & weather), `60/min/user` (`resolve-outfit`)  
**Required Secrets**: `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`

---

### openai-proxy

**Purpose**: General-purpose proxy to OpenAI's `/v1/chat/completions` endpoint (supports both JSON responses and SSE streaming). Used by `useStylistRuntime.ts` (`stylist-chat.tsx`), `ai-vision.ts`, and `ai-scan.ts`.

**Path**: `supabase/functions/openai-proxy/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: `30/min/user`  
**Allowed Models**: `gpt-4o-mini`, `gpt-4o`  
**Required Secrets**: `OPENAI_API_KEY`

**Input** (`POST` JSON):

```typescript
interface OpenAIProxyInput {
  model: "gpt-4o-mini" | "gpt-4o";
  body: Record<string, unknown>; // Forwarded to OpenAI /v1/chat/completions (supports stream: true)
}
```

**Output**: Returns OpenAI's JSON completion payload or `text/event-stream` SSE stream when `body.stream === true`.

---

### planner-agent

**Purpose**: Step-based outfit planning assistant used by `src/app/(root)/(ai-features)/planner-chat.tsx`, powered by OpenAI **`gpt-4o-mini`**.

**Path**: `supabase/functions/planner-agent/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: `30/min/user`  
**Required Secrets**: `OPENAI_API_KEY`

**Input** (`POST` JSON):

```typescript
interface PlannerAgentInput {
  step:
    | "weather_text"
    | "ask_occasion"
    | "parse_occasion"
    | "suggest_outfit"
    | "no_wardrobe"
    | "plan_saved";
  context?: {
    date?: string;
    time?: string;
    occasion?: string;
    weather?: { tempC?: number; condition?: string; rainPct?: number };
    clothes?: Array<{ category?: string; primary_color?: string; primaryColor?: string; color?: string }>;
  };
  user_message?: string;
}
```

**Output**:

```typescript
// Standard steps:
{ success: true, text: string }
// parse_occasion step:
{ success: true, occasion: string }
```

---

### analyze-cloth-item

**Purpose**: End-to-end clothing scan pipeline used by `src/app/(root)/add-clothes/cloth-scan.tsx`. Uploads the original photo to Cloudinary, removes the background via **remove.bg** (supporting multiple keys), uploads the transparent PNG to Cloudinary, and classifies the garment using **OpenAI Vision (`gpt-4o-mini`, `detail: "low"`)** with `prompts/analyze_cloth_item.json`.

**Path**: `supabase/functions/analyze-cloth-item/index.ts`  
**Config**: `verify_jwt = true`, `static_files = ["./functions/prompts/analyze_cloth_item.json"]`  
**Rate Limit**: `5/min/user`  
**Required Secrets**: `OPENAI_API_KEY`, `REMOVEBG_API_KEY` (or `REMOVEBG_API_KEYS`), `CLOUDINARY_URL` (or `EXPO_PUBLIC_CLOUDINARY_*` + `CLOUDINARY_API_SECRET`)

**Input** (`POST` JSON):

```typescript
interface AnalyzeClothItemInput {
  base64Image: string; // Raw base64 or data:image/... URI
}
```

**Output**:

```typescript
interface AnalyzeClothItemOutput {
  success: boolean;
  original_url: string | null;
  bg_removed_url: string | null;
  form_fields: {
    name: string;
    category: string;
    subCategory: string;
    occasion: string;
    season: string;
    color: string;
    colorHex: string;
    brand: string;
    careInstructions: string;
    notes: string;
  };
  raw_ai_vision: Record<string, unknown>;
  raw_ai_flash: Record<string, unknown>;
}
```

---

### cloth-label-scan

**Purpose**: OCR and ISO/ASTM care-symbol extraction for clothing care labels using **OpenAI Vision (`gpt-4o-mini`, `detail: "low"`)** and `prompts/cloth_label_ocr.json`.

**Path**: `supabase/functions/cloth-label-scan/index.ts`  
**Config**: `verify_jwt = true`, `static_files = ["./functions/prompts/cloth_label_ocr.json"]`  
**Rate Limit**: `10/min/user`  
**Required Secrets**: `OPENAI_API_KEY`

**Input** (`POST` JSON — either field required):

```typescript
interface ClothLabelScanInput {
  base64Image?: string;
  imageUrl?: string;
}
```

**Output**:

```typescript
{
  success: true,
  result: {
    care_symbols?: Array<{ id: string; category: string; label: string; confidence: string }>;
    fabric_composition?: Array<{ material: string; percentage: number }>;
    brand?: string | null;
    size?: string | null;
    origin_text?: string | null;
    detected_language?: string;
    original_text?: string;
    translated_text?: string;
    label_standard_guess?: string;
    needs_user_review?: boolean;
    review_notes?: string | null;
  }
}
```

---

### remove-bg

**Purpose**: Background removal proxy backed by **remove.bg** (`https://api.remove.bg/v1.0/removebg`) with automatic multi-key rotation (`REMOVEBG_API_KEYS` / `REMOVEBG_API_KEY`). Used as fallback in `src/features/scanning/api/cloudinary-upload.ts`.

**Path**: `supabase/functions/remove-bg/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: `10/min/user` (1 remove.bg credit per successful call)  
**Required Secrets**: `REMOVEBG_API_KEY` or `REMOVEBG_API_KEYS`

**Input** (`POST` JSON):

```typescript
interface RemoveBgInput {
  base64Image: string;
}
```

**Output**:

```typescript
{ result_b64: string }
```

---

### virtual-try-on

**Purpose**: Virtual try-on image generation via **fal.ai** (`https://fal.run/fal-ai/fashn/tryon/v1.6`), invoked by `src/app/(root)/(ai-features)/outfit.tsx` after uploading images to the `try-on-uploads` Supabase Storage bucket.

**Path**: `supabase/functions/virtual-try-on/index.ts`  
**Config**: `verify_jwt = true`, `import_map = "./functions/virtual-try-on/deno.json"`  
**Rate Limit**: `5/min/user`  
**Required Secrets**: `FAL_KEY`

**Input** (`POST` JSON):

```typescript
interface VirtualTryOnInput {
  person_image_url: string;
  garment_image_url: string;
  garment_photo_type?: "model" | "flat-lay";       // default: "model"
  garment_category?: "tops" | "bottoms" | "footwear"; // footwear maps to "auto" for fal.ai
}
```

**Output**:

```typescript
{ resultUrl: string }
```

---

### cloudinary-signature

**Purpose**: Generates SHA-1 upload and delete signatures server-side so `CLOUDINARY_API_SECRET` does not have to live in the client bundle. Used by `src/features/scanning/api/cloudinary-upload.ts`.

**Path**: `supabase/functions/cloudinary-signature/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: `20/min/user`  
**Required Secrets**: `CLOUDINARY_API_SECRET`

**Input** (`POST` JSON):

```typescript
interface CloudinarySignatureInput {
  paramsToSign: string; // Alphabetically sorted query params, e.g. "eager=...&timestamp=..."
}
```

**Output**:

```typescript
{ signature: string }
```

---

### delete-account

**Purpose**: Permanently deletes the authenticated user from Supabase Auth (`supabaseAdmin.auth.admin.deleteUser(user.id)`), invoked at the end of `useDeleteAccount()` (`src/features/profile/api/useDeleteAccount.ts`) after Cloudinary, Storage, database rows, and local stores are purged.

**Path**: `supabase/functions/delete-account/index.ts`  
**Config**: `verify_jwt = true`  
**Rate Limit**: None  
**Required Secrets**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

**Output**:

```typescript
{ success: true }
```

---

### gemini-proxy (Legacy)

**Purpose**: Legacy proxy to Google Gemini `generateContent` (`generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`). Retained in `supabase/functions/gemini-proxy/index.ts` (`verify_jwt = true`, rate limit `30/min/user`, allowed models `gemini-2.5-flash-lite`, `gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-2.0-flash-lite`, `gemini-1.5-flash`, `gemini-1.5-pro`), **but currently unused by any client screen or service** since AI features moved to OpenAI (`style-chat`, `openai-proxy`, `analyze-cloth-item`, `cloth-label-scan`, `planner-agent`).

---

## Rate Limiting

All AI/media Edge Functions call `checkRateLimit()` from `supabase/functions/_shared/rate-limit.ts` backed by **Upstash Redis** REST (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`):

- **Key format**: `rl:<functionName>:<userId>`
- **Window**: Fixed 60-second window using `INCR` + `EXPIRE`.
- **Fail-open**: If Upstash env vars are missing or an Upstash call fails, requests pass through so rate-limiting never causes an outage.
- **Response on limit**: HTTP `429` with `Retry-After: 60` and `{ "error": "Rate limit exceeded for <fn>. Please retry in 60s." }`.

| Function | Limit (req / min / user) |
| --- | --- |
| `style-chat` (chat & weather) | 30 |
| `style-chat` (`resolve-outfit`) | 60 |
| `openai-proxy` | 30 |
| `planner-agent` | 30 |
| `gemini-proxy` (legacy) | 30 |
| `cloudinary-signature` | 20 |
| `cloth-label-scan` | 10 |
| `remove-bg` | 10 |
| `analyze-cloth-item` | 5 |
| `virtual-try-on` | 5 |

---

## Prompts Directory

Prompt configurations are stored as versioned JSON files under `supabase/functions/prompts/` and loaded via `_shared/prompt-loader.ts`:

- `prompts/analyze_cloth_item.json`
- `prompts/cloth_label_ocr.json`
- `prompts/fit_check_analysis.json`
- `prompts/openai_proxy.json`
- `prompts/planner_agent.json`

---

## Local Development

```bash
# Serve all Edge Functions locally
supabase functions serve

# Serve a single function
supabase functions serve style-chat
```

Set `EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321` in `app/.env` to route `supabase.functions.invoke()` and `style-chat` requests to your local Supabase instance.

> **Deprecated/Removed functions**: `verify-purchase` and `billing-webhook` were removed when billing moved to RevenueCat.
