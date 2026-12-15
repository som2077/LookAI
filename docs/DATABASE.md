# Look AI — Database Design Document

> **Status:** Living reference · **Last updated:** 2026-12-14  
> **Backend:** Supabase (PostgreSQL + Auth + Storage + Realtime + Edge Functions) · **Images:** Cloudinary + Supabase Storage

This document describes the database schema, migrations, RPCs, indexes, triggers, storage buckets, and data access patterns of the Look AI mobile app (`app/`). The authoritative source is the migration chain in `app/supabase/migrations/`.

---

## 1. Overview & Architecture

| Layer               | Technology                                                                                | Role                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| App                 | React Native 0.81.5 / Expo SDK 54, TypeScript 5.9                                         | Mobile client (`src/`)                                                                                |
| Auth                | **Supabase Auth** (`@supabase/supabase-js`)                                               | Google OAuth + 6-digit Email OTP. `user_id` (`TEXT`) stores the Supabase Auth user UUID (`sub` claim) |
| Database            | **Supabase** (PostgreSQL, RLS, RPCs)                                                      | Primary store, realtime, edge functions                                                               |
| Images              | **Cloudinary**                                                                            | Wardrobe items, labels, fit-check photos, community posts, logged outfits                             |
| Storage buckets     | **Supabase Storage**                                                                      | `try-on-uploads` (VTO inputs) & `full-length-pics` (onboarding photos)                                |
| AI                  | **OpenAI** (`gpt-4o-mini`, `gpt-4o`) & **fal.ai** (`fashn/tryon/v1.6`) via Edge Functions | Streaming Style Chat, vision scans, label OCR, fit checks, planner, virtual try-on                    |
| Background Removal  | **remove.bg**                                                                             | Garment cutout via `remove-bg` / `analyze-cloth-item` Edge Functions                                  |
| Payments            | **RevenueCat SDK** (`react-native-purchases`)                                             | Subscriptions & `"pro"` entitlement (no billing tables in DB)                                         |
| Push & Local Alerts | **Firebase Cloud Messaging** (`@react-native-firebase/messaging`) + `expo-notifications`  | `fcm_token` on `user_profiles` + local outfit plan reminders                                          |
| Analytics           | **Mixpanel** (`mixpanel-react-native`) + `ai_usage_events` table                          | Product analytics + per-user AI usage history                                                         |
| Weather             | **Open-Meteo** (client `useWeatherStore` + server `_shared/weather.ts`)                   | Free weather & geocoding; snapshots saved on `planned_events` / `logged_outfits`                      |

### Auth Model

- Authentication is handled natively by **Supabase Auth** (`src/shared/auth/AuthContext.tsx`) using Google OAuth (`signInWithOAuth` + `exchangeCodeForSession`) and Email OTP (`signInWithOtp` + `verifyOtp`).
- Session payloads are persisted in `@react-native-async-storage/async-storage` (`src/shared/supabase/client.ts`).
- `user_id` columns across app tables are `TEXT` (matching `(auth.jwt() ->> 'sub')::text`), originally typed as `TEXT` during the earlier Clerk phase and retained seamlessly for Supabase Auth UUIDs.
- RLS policies on owner-scoped tables check `(auth.jwt() ->> 'sub')::text = user_id::text`.
- `user_profiles` is the root entity; most user tables FK to `user_profiles(user_id)`.
- Account deletion runs `useDeleteAccount()` (purging Cloudinary assets, Storage objects, DB rows, and local stores) followed by the `delete-account` Edge Function (`supabaseAdmin.auth.admin.deleteUser()`).

### Storage Strategy

- **Cloudinary** hosts wardrobe items (`image_url`, `original_image_url`), saved labels, fit-check images, logged outfits, community posts, and avatars (`src/shared/cloudinary/client.ts` + `cloudinary-signature`).
- **Supabase Storage** hosts `try-on-uploads` (Virtual Try-On garment/model photos) and `full-length-pics` (onboarding full-length photos).

---

## 2. Entity–Relationship Diagram

```mermaid
erDiagram
    user_profiles ||--o{ wardrobe_items : owns
    user_profiles ||--o{ wear_logs : owns
    user_profiles ||--o{ logged_outfits : owns
    user_profiles ||--o{ ai_recommendations : owns
    user_profiles ||--o{ fit_check_analyses : owns
    user_profiles ||--o{ virtual_try_on_generations : owns
    user_profiles ||--o{ saved_labels : owns
    user_profiles ||--o{ user_gamification : owns
    user_profiles ||--o{ streak_logs : owns
    user_profiles ||--o{ planned_events : owns
    user_profiles ||--o{ community_posts : posts
    user_profiles ||--o{ post_likes : likes
    user_profiles ||--o{ post_reactions : reacts
    user_profiles ||--o{ post_saves : saves
    user_profiles ||--o{ post_comments : comments
    user_profiles ||--o{ notifications : recipient
    user_profiles ||--o{ notifications : actor
    user_profiles ||--o{ user_badges : awarded
    badges ||--o{ user_badges : granted
    wardrobe_items ||--o{ wear_logs : worn
    wardrobe_items ||--o{ outfit_items : part_of
    wardrobe_items ||--o{ ai_recommendation_items : suggested
    wardrobe_items ||--o{ virtual_try_on_generations : garment
    logged_outfits ||--o{ outfit_items : contains
    logged_outfits ||--o{ planned_events : suggested_outfit
    ai_recommendations ||--o{ ai_recommendation_items : lists
    community_posts ||--o{ post_likes : has
    community_posts ||--o{ post_reactions : has
    community_posts ||--o{ post_saves : has
    community_posts ||--o{ post_comments : has
    community_posts ||--o{ notifications : triggers
```

---

## 3. Table Reference

> **Convention:** `[]` = `TEXT[]` array. Columns marked ⚠️ note schema drift or unused paths.

### 3.1 User

#### `user_profiles` — the root profile record

| Column                      | Type                  | Notes                                                             |
| --------------------------- | --------------------- | ----------------------------------------------------------------- |
| `id`                        | UUID PK               | Surrogate; **not** the join key to other tables                   |
| `user_id`                   | TEXT UNIQUE NOT NULL  | Supabase Auth user `sub`; the business key                        |
| `nickname`                  | VARCHAR(50)           |                                                                   |
| `username`                  | VARCHAR(50) UNIQUE    | Checked via `check_username_available` RPC                        |
| `age`                       | INT `CHECK (10..120)` |                                                                   |
| `height`                    | INT `CHECK (50..260)` | cm                                                                |
| `gender`                    | VARCHAR(20)           |                                                                   |
| `body_type`                 | VARCHAR(50)           |                                                                   |
| `style_preferences`         | TEXT[] `{}`           |                                                                   |
| `referral_sources`          | TEXT[] `{}`           | "where did you hear"                                              |
| `avatar_url`                | TEXT                  | Cloudinary / OAuth URL                                            |
| `full_length_photos`        | TEXT[] `{}`           |                                                                   |
| `weather_city`              | TEXT                  | Added by `20260829203549`; updated by `style-chat` `show_weather` |
| `notifications_enabled`     | BOOL `true`           |                                                                   |
| `fcm_token`                 | TEXT                  | Added by `20260719000000` (absent from `database.types.ts`)       |
| `is_active`                 | BOOL `true`           |                                                                   |
| `deleted_at`                | TIMESTAMPTZ           | Soft delete                                                       |
| `created_at` / `updated_at` | TIMESTAMPTZ           | `updated_at` auto-bumped by trigger                               |

**RLS:** SELECT `USING (true)`; INSERT/UPDATE/DELETE owner-only.  
**Indexes:** `user_id`, `username`.

---

### 3.2 Wardrobe

#### `wardrobe_items` — the digital closet

| Column                          | Type                         | Notes                                                                                                            |
| ------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`                            | UUID PK                      |                                                                                                                  |
| `user_id`                       | TEXT NOT NULL                | FK → `user_profiles(user_id)`                                                                                    |
| `custom_name`                   | TEXT                         |                                                                                                                  |
| `brand`                         | TEXT                         |                                                                                                                  |
| `category`                      | TEXT NOT NULL                | 41 categories + macro categories (`Top`, `Bottom`, `One-Piece`, `Outerwear`, `Footwear`, `Accessories`, `Other`) |
| `sub_category`                  | TEXT                         |                                                                                                                  |
| `primary_color`                 | TEXT                         |                                                                                                                  |
| `color_hex`                     | VARCHAR(10)                  |                                                                                                                  |
| `secondary_colors`              | TEXT[] `{}`                  |                                                                                                                  |
| `pattern`                       | TEXT                         |                                                                                                                  |
| `fabric_guess`                  | TEXT                         |                                                                                                                  |
| `fit`                           | TEXT                         |                                                                                                                  |
| `sleeve_type` / `neck_type`     | TEXT                         |                                                                                                                  |
| `style` / `season` / `occasion` | TEXT[] `{}`                  | `season` / `occasion` have GIN indexes                                                                           |
| `formality_score`               | INT                          |                                                                                                                  |
| `versatility_tags`              | TEXT[] `{}`                  |                                                                                                                  |
| `rating`                        | INT `DEFAULT 5 CHECK (1..5)` |                                                                                                                  |
| `care_instructions`             | TEXT                         |                                                                                                                  |
| `notes`                         | TEXT                         |                                                                                                                  |
| `image_url`                     | TEXT NOT NULL                | Cloudinary (bg-removed)                                                                                          |
| `original_image_url`            | TEXT                         | Cloudinary original                                                                                              |
| `annotations`                   | JSONB `{}`                   | Raw AI scan metadata                                                                                             |
| `confidence`                    | NUMERIC(3,2)                 | AI confidence                                                                                                    |
| `source`                        | TEXT `'manual'`              | `camera` / `gallery` / `wardrobe` / `label_scan` / `manual`                                                      |
| `is_favorite`                   | BOOL `false`                 |                                                                                                                  |
| `wear_count`                    | INT `0`                      | Denormalized counter                                                                                             |
| `last_worn_date`                | DATE                         |                                                                                                                  |
| `created_at` / `updated_at`     | TIMESTAMPTZ                  |                                                                                                                  |

⚠️ **Legacy columns** from `20260715000000` unused by current code: `bg_removed_image_url`, `raw_ai_data`, `cloth_color`, `scan_source`.

**RLS:** Owner-only (SELECT/INSERT/UPDATE/DELETE).  
**Indexes:** `(user_id, created_at DESC)` (`20260831000000`), `(user_id, category)`, `(user_id, wear_count DESC)`, `user_id`, GIN `season`, GIN `occasion`, `category`.

#### `wear_logs` — one row per worn item

| Column    | Type                | Notes                                       |
| --------- | ------------------- | ------------------------------------------- |
| `id`      | UUID PK             |                                             |
| `user_id` | TEXT NOT NULL       | FK → `user_profiles(user_id)`               |
| `item_id` | UUID NOT NULL       | FK → `wardrobe_items(id)` ON DELETE CASCADE |
| `worn_at` | TIMESTAMPTZ `NOW()` |                                             |

**RLS:** Owner-only (SELECT/INSERT/DELETE).  
**Indexes:** `(user_id, worn_at DESC)`, `(user_id, item_id, worn_at DESC)` (`20260831220000`).

#### `logged_outfits` — an outfit worn or saved on a date

| Column                               | Type                 | Notes                                                                                   |
| ------------------------------------ | -------------------- | --------------------------------------------------------------------------------------- |
| `id`                                 | UUID PK              |                                                                                         |
| `user_id`                            | TEXT NOT NULL        | FK → `user_profiles(user_id)`                                                           |
| `date`                               | DATE NOT NULL        |                                                                                         |
| `title`                              | TEXT NOT NULL        |                                                                                         |
| `worn_time`                          | TIME NOT NULL        |                                                                                         |
| `item_count`                         | INT `1`              |                                                                                         |
| `item_ids`                           | UUID[]               | Added by `20260829205559`; stores resolved `wardrobe_items.id`s saved from `style-chat` |
| `score`                              | INT `CHECK (0..100)` |                                                                                         |
| `description`                        | TEXT                 |                                                                                         |
| `occasion`                           | TEXT                 |                                                                                         |
| `weather_condition` / `weather_temp` | TEXT                 |                                                                                         |
| `image_url`                          | TEXT                 | Cloudinary                                                                              |
| `is_planned`                         | BOOL `false`         |                                                                                         |
| `created_at`                         | TIMESTAMPTZ          |                                                                                         |

⚠️ `src/app/(root)/calendar.tsx` still reads `row.items_worn`, which is absent in the schema (`item_ids` and `outfit_items` exist instead).

**RLS:** Owner-only.  
**Indexes:** `(user_id, date DESC)`, `(user_id, created_at DESC)` (`20260831220000`).

#### `outfit_items` — junction: `logged_outfits` ↔ `wardrobe_items`

| Column       | Type          | Notes                                       |
| ------------ | ------------- | ------------------------------------------- |
| `id`         | UUID PK       |                                             |
| `outfit_id`  | UUID NOT NULL | FK → `logged_outfits(id)` ON DELETE CASCADE |
| `item_id`    | UUID NOT NULL | FK → `wardrobe_items(id)` ON DELETE CASCADE |
| `created_at` | TIMESTAMPTZ   | `UNIQUE(outfit_id, item_id)`                |

**RLS:** Parent-EXISTS via `logged_outfits`.

---

### 3.3 AI Features & Usage Telemetry

#### `ai_usage_events` — append-only AI invocation log

Created by `20260830000000_create_ai_usage_events.sql`. Written via `trackAiUsage()` (`src/shared/telemetry/ai-usage.ts`) and read via `get_ai_usage_summary()` / `get_ai_usage_history()` RPCs (`20260830001000`).

| Column          | Type                | Notes                                                                                                                 |
| --------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`            | UUID PK             | `gen_random_uuid()`                                                                                                   |
| `user_id`       | TEXT NOT NULL       | Owner user ID                                                                                                         |
| `feature_key`   | TEXT NOT NULL       | `style_chat`, `cloth_scan`, `cloth_label`, `fit_check`, `multi_item_recommendation`, `virtual_try_on`, `planner_chat` |
| `feature_label` | TEXT NOT NULL       | Human-readable label                                                                                                  |
| `metadata`      | JSONB `{}`          | Model name, item count, duration, etc.                                                                                |
| `created_at`    | TIMESTAMPTZ `now()` |                                                                                                                       |

**RLS:** SELECT & INSERT owner-only (`(auth.jwt() ->> 'sub') = user_id`); append-only (no UPDATE/DELETE policies).  
**Indexes:** `(user_id, created_at DESC)`, `(user_id, feature_key, created_at DESC)`.

#### `ai_recommendations` & `ai_recommendation_items`

Schema tables for daily AI recommendations (`ai_recommendations`: `id, user_id, suggested_date, occasion, weather_context, outfit_score, style_advice, feedback, created_at`; `ai_recommendation_items`: `id, recommendation_id, item_id, slot_category, created_at`). Currently unused by active Edge Functions (`style-chat` and `planner-agent` do not persist here).

#### `fit_check_analyses` — AI fit-check scan results

| Column                                     | Type                  | Notes                         |
| ------------------------------------------ | --------------------- | ----------------------------- |
| `id`                                       | UUID PK               |                               |
| `user_id`                                  | TEXT NOT NULL         | FK → `user_profiles(user_id)` |
| `image_url`                                | TEXT NOT NULL         | Cloudinary                    |
| `overall_score`                            | NUMERIC(3,1) NOT NULL |                               |
| `color_harmony_score` / `proportion_score` | INT                   |                               |
| `formality_tag`                            | VARCHAR(50)           |                               |
| `style_tags`                               | TEXT[] `{}`           |                               |
| `feedback_notes`                           | TEXT                  |                               |
| `strengths` / `improvements`               | TEXT[] `{}`           |                               |
| `created_at`                               | TIMESTAMPTZ           |                               |

**RLS:** Owner-only. **Index:** `(user_id, created_at DESC)`.

#### `virtual_try_on_generations` — VTO job + result

| Column                      | Type                           | Notes                                            |
| --------------------------- | ------------------------------ | ------------------------------------------------ |
| `id`                        | UUID PK                        |                                                  |
| `user_id`                   | TEXT NOT NULL                  | FK → `user_profiles(user_id)`                    |
| `garment_item_id`           | UUID                           | FK → `wardrobe_items(id)` ON DELETE SET NULL     |
| `garment_image_url`         | TEXT NOT NULL                  |                                                  |
| `model_image_url`           | TEXT NOT NULL                  |                                                  |
| `result_image_url`          | TEXT                           |                                                  |
| `status`                    | VARCHAR(20) `'pending'`        | `CHECK (pending\|processing\|completed\|failed)` |
| `pose_type`                 | VARCHAR(50) `'standing_front'` |                                                  |
| `error_message`             | TEXT                           |                                                  |
| `created_at` / `updated_at` | TIMESTAMPTZ                    |                                                  |

**RLS:** Owner-only. **Index:** `(user_id, created_at DESC)`. (Note: `virtual-try-on` Edge Function returns `{ resultUrl }` directly to the client.)

#### `saved_labels` — care-label scans

| Column                                                                                                       | Type          | Notes                                 |
| ------------------------------------------------------------------------------------------------------------ | ------------- | ------------------------------------- |
| `id`                                                                                                         | UUID PK       |                                       |
| `user_id`                                                                                                    | TEXT NOT NULL | FK → `user_profiles(user_id)`         |
| `image_url`                                                                                                  | TEXT NOT NULL | Cloudinary (`wardrobe_labels` folder) |
| `brand`                                                                                                      | TEXT          |                                       |
| `size`                                                                                                       | VARCHAR(30)   |                                       |
| `fabric_composition`                                                                                         | JSONB `[]`    |                                       |
| `care_symbols`                                                                                               | JSONB `[]`    |                                       |
| `wash_instruction` / `dry_instruction` / `iron_instruction` / `bleach_instruction` / `dry_clean_instruction` | TEXT          |                                       |
| `original_text` / `translated_text` / `label_standard_guess`                                                 | TEXT          |                                       |
| `created_at` / `updated_at`                                                                                  | TIMESTAMPTZ   |                                       |

**RLS:** Owner-only. **Index:** `(user_id, created_at DESC)`. Written by `src/features/scanning/api/save-label.ts`.

---

### 3.4 Gamification & Streaks

#### `user_gamification` — per-user streak/score counters

| Column                      | Type                     | Notes                                           |
| --------------------------- | ------------------------ | ----------------------------------------------- |
| `user_id`                   | TEXT PK                  | FK → `user_profiles(user_id)` ON DELETE CASCADE |
| `current_streak`            | INT `0`                  |                                                 |
| `longest_streak`            | INT `0`                  |                                                 |
| `streak_freezes_available`  | INT `1`                  |                                                 |
| `style_score`               | INT `0` `CHECK (0..100)` |                                                 |
| `last_logged_date`          | DATE                     |                                                 |
| `total_outfits_logged`      | INT `0`                  |                                                 |
| `created_at` / `updated_at` | TIMESTAMPTZ              |                                                 |

**RLS:** Owner-only. Written by `useStreakSync` (`src/features/streaks/api/useStreakSync.ts`).

#### `streak_logs` — one activity record per day per user

| Column          | Type                          | Notes                                                      |
| --------------- | ----------------------------- | ---------------------------------------------------------- |
| `id`            | UUID PK                       |                                                            |
| `user_id`       | TEXT NOT NULL                 | FK → `user_profiles(user_id)`                              |
| `activity_date` | DATE NOT NULL                 |                                                            |
| `activity_type` | VARCHAR(50) `'outfit_logged'` | `outfit_logged`, `app_open`, `scan_mode`, `virtual_try_on` |
| `created_at`    | TIMESTAMPTZ                   | `UNIQUE(user_id, activity_date)`                           |

**RLS:** SELECT/INSERT/UPDATE owner-only (`UPDATE` added by `20260810190000` so daily `upsert` succeeds when `app_open` already exists).  
**Index:** `(user_id, activity_date DESC)`.

#### `badges` + `user_badges` — lookup + junction (currently unused by app code)

Created by `20260730000000`. UI badges in `score.tsx` currently use local static data.

---

### 3.5 Calendar / Planning

#### `planned_events` — scheduled occasions/outfits

| Column                | Type                      | Notes                          |
| --------------------- | ------------------------- | ------------------------------ |
| `id`                  | UUID PK                   |                                |
| `user_id`             | TEXT NOT NULL             | FK → `user_profiles(user_id)`  |
| `event_date`          | DATE NOT NULL             |                                |
| `event_time`          | TIME                      |                                |
| `occasion_label`      | TEXT NOT NULL             |                                |
| `location`            | TEXT                      |                                |
| `weather_snapshot`    | JSONB                     | Open-Meteo snapshot            |
| `suggested_outfit_id` | UUID                      |                                |
| `status`              | VARCHAR(20) `'tentative'` | `CHECK (tentative\|confirmed)` |
| `created_at`          | TIMESTAMPTZ               |                                |

**RLS:** Owner-only. **Index:** `(user_id, event_date)`. Written by `planner-chat.tsx` and `style-chat.tsx` (`save_outfit_to_calendar`).

#### `calendar_plans` — chat-created calendar plan table

Created by `20260828090200_create_calendar_plans.sql`:

| Column         | Type                | Notes               |
| -------------- | ------------------- | ------------------- |
| `id`           | UUID PK             | `gen_random_uuid()` |
| `user_id`      | TEXT NOT NULL       |                     |
| `date`         | DATE NOT NULL       |                     |
| `time`         | TEXT                |                     |
| `title`        | TEXT NOT NULL       |                     |
| `occasion`     | TEXT                |                     |
| `outfit_items` | JSONB `'[]'`        |                     |
| `ai_note`      | TEXT                |                     |
| `created_via`  | TEXT `'style_chat'` |                     |
| `created_at`   | TIMESTAMPTZ `now()` |                     |

**RLS:** Owner-only (`user_id = auth.jwt()->>'sub' or user_id = auth.uid()::text`). Note: `style-chat.tsx` currently writes `save_outfit_to_calendar` directly to `planned_events`.

---

### 3.6 Social / Community

- **`community_posts`**: `id, user_id, image_url, caption, style_tag, occasion, likes_count, created_at` — Public SELECT, owner write. Paginated in `useCommunityPosts.ts`.
- **`post_likes`**: `id, post_id, user_id, created_at` — Owner RLS. Overlaps with `post_reactions`.
- **`post_reactions`**: `id, post_id, user_id, reaction_type, created_at` — `UNIQUE(post_id, user_id, reaction_type)` (`20260810093000`). Triggers update `notifications`.
- **`post_saves`**: `id, post_id, user_id, created_at` — Public SELECT, owner INSERT/DELETE.
- **`post_comments`**: `id, post_id, user_id, content, created_at` — Public SELECT, owner write.
- **`notifications`**: `id, user_id, actor_id, type, reaction_type, post_id, title, body, data, is_read, created_at` — Owner SELECT/UPDATE; written by reaction triggers. Published in `supabase_realtime`.

---

### 3.7 Dropped Billing Tables & Telemetry Logs

- **Dropped (`20260808010000`)**: `entitlements`, `purchase_tokens`, `billing_events` (replaced by RevenueCat).
- **`analytics_logs`**: Created by `20260810110000` (`id, event_type, context, error_message, attempt, retryable, created_at`). Note: legacy `ErrorHandler.ts` was removed; client product analytics now go to Mixpanel and AI tracking goes to `ai_usage_events`.

---

### 3.8 Smart Shopping, Shared Carts & Rewards (`20261211000000`–`20261211020000`)

- **`shopping_collections`**: `id, user_id, name, description, created_at, updated_at` — User-created saved product collections.
- **`saved_products`**: `id, user_id, collection_id (FK shopping_collections ON DELETE SET NULL), external_product_id, title, brand, price_usd, original_price_usd, target_price_usd, last_price_alert_at, image_url, product_url, source_name, is_secondhand, color, size_label, price_verdict, resale_min_usd, resale_max_usd, metadata, created_at, updated_at` (`UNIQUE (user_id, external_product_id)`) — Saved shopping products with target price-drop tracking.
- **`shared_cart_feedback`**: `id, cart_id, item_id, user_id, author_name, vote ('cop'|'drop'), comment_text, created_at` — Collaborative voting & comments on shared fitting room carts.
- **`shopping_rewards`**: `id, user_id, external_product_id, merchant, points, status ('pending'|'confirmed'|'redeemed'), created_at` — Rewards points ledger (with `pg_cron` & `pg_net` extensions enabled in `20261211020000`).
- **`reward_redemptions`**: `id, user_id, partner_brand, points_spent, gift_card_value_usd, status, created_at` — Gift card redemption requests.

---

## 4. RLS Policy Matrix

Legend: **Owner** = `(auth.jwt()->>'sub')::text = user_id::text` · **Public** = `USING (true)` · **Parent-EXISTS** = `EXISTS` check on parent table.

| Table                        | SELECT        | INSERT        | UPDATE | DELETE        |
| ---------------------------- | ------------- | ------------- | ------ | ------------- |
| `user_profiles`              | Public        | Owner         | Owner  | Owner         |
| `wardrobe_items`             | Owner         | Owner         | Owner  | Owner         |
| `wear_logs`                  | Owner         | Owner         | —      | Owner         |
| `logged_outfits`             | Owner         | Owner         | Owner  | Owner         |
| `outfit_items`               | Parent-EXISTS | Parent-EXISTS | —      | Parent-EXISTS |
| `ai_usage_events`            | Owner         | Owner         | —      | —             |
| `fit_check_analyses`         | Owner         | Owner         | —      | Owner         |
| `virtual_try_on_generations` | Owner         | Owner         | Owner  | Owner         |
| `saved_labels`               | Owner         | Owner         | Owner  | Owner         |
| `ai_recommendations`         | Owner         | Owner         | Owner  | —             |
| `ai_recommendation_items`    | Parent-EXISTS | Parent-EXISTS | —      | —             |
| `user_gamification`          | Owner         | Owner         | Owner  | —             |
| `streak_logs`                | Owner         | Owner         | Owner  | —             |
| `planned_events`             | Owner         | Owner         | Owner  | Owner         |
| `calendar_plans`             | Owner         | Owner         | Owner  | Owner         |
| `community_posts`            | **Public**    | Owner         | Owner  | Owner         |
| `post_likes`                 | Owner         | Owner         | —      | Owner         |
| `post_reactions`             | **Public**    | Owner         | —      | Owner         |
| `post_saves`                 | **Public**    | Owner         | —      | Owner         |
| `post_comments`              | **Public**    | Owner         | Owner  | Owner         |
| `notifications`              | Owner         | —             | Owner  | —             |
| `badges`                     | **Public**    | —             | —      | —             |
| `user_badges`                | Owner         | Owner         | —      | —             |
| `analytics_logs`             | —             | **Public**    | —      | —             |
| `shopping_collections`       | Owner         | Owner         | Owner  | Owner         |
| `saved_products`             | Owner         | Owner         | Owner  | Owner         |
| `shared_cart_feedback`       | **Authed**    | Owner         | —      | Owner         |
| `shopping_rewards`           | Owner         | Owner         | —      | —             |
| `reward_redemptions`         | Owner         | Owner         | —      | —             |

---

## 5. Indexes & Performance

| Index                                                | Table                                                    | Purpose                                                       |
| ---------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| `idx_wardrobe_items_user_created`                    | `wardrobe_items(user_id, created_at DESC)`               | Wardrobe tab sync (`20260831000000`)                          |
| `idx_wardrobe_items_user_cat`                        | `wardrobe_items(user_id, category)`                      | Category filtering                                            |
| `idx_wardrobe_items_wear`                            | `wardrobe_items(user_id, wear_count DESC)`               | Most worn stats                                               |
| `GIN season` / `GIN occasion`                        | `wardrobe_items`                                         | Array containment filters                                     |
| `idx_wear_logs_user_worn`                            | `wear_logs(user_id, worn_at DESC)`                       | Wear history / ring stats                                     |
| `idx_wear_logs_user_item`                            | `wear_logs(user_id, item_id, worn_at DESC)`              | Per-item wear lookups (`20260831220000`)                      |
| `idx_logged_outfits_user_date`                       | `logged_outfits(user_id, date DESC)`                     | Calendar monthly fetch                                        |
| `idx_logged_outfits_user_created`                    | `logged_outfits(user_id, created_at DESC)`               | `style-chat` 24h context (`20260831220000`)                   |
| `idx_fit_checks_user_created` / `idx_fit_check_user` | `fit_check_analyses(user_id, created_at DESC)`           | Recent fit checks (`20260831220000`)                          |
| `idx_ai_usage_events_user_created`                   | `ai_usage_events(user_id, created_at DESC)`              | Profile AI usage summary (`20260830000000`, `20260831220000`) |
| `ai_usage_events_user_feature_created_idx`           | `ai_usage_events(user_id, feature_key, created_at DESC)` | Feature history pagination                                    |
| `idx_streak_logs_user_date`                          | `streak_logs(user_id, activity_date DESC)`               | Weekly activity & daily upsert                                |
| `idx_planned_events_user_date`                       | `planned_events(user_id, event_date)`                    | Calendar plans                                                |
| `idx_community_posts_created` / `_user`              | `community_posts`                                        | Explore feed ordering & user posts                            |
| `idx_post_reactions_post_id` / `_user_id`            | `post_reactions`                                         | Reaction aggregation                                          |
| `idx_try_on_user`                                    | `virtual_try_on_generations(user_id, created_at DESC)`   | VTO history / cleanup                                         |
| `idx_saved_labels_user`                              | `saved_labels(user_id, created_at DESC)`                 | Label history                                                 |
| `idx_user_profiles_user_id` / `_username`            | `user_profiles`                                          | Profile & username lookups                                    |

---

## 6. Storage Buckets & Image Hosting

| Bucket             | Public | Contents                              | Source                                    |
| ------------------ | ------ | ------------------------------------- | ----------------------------------------- |
| `try-on-uploads`   | ✅     | Virtual try-on person/garment uploads | `20260723000000_create_try_on_bucket.sql` |
| `full-length-pics` | ✅     | Onboarding full-length photos         | Used by `onboarding/full-length-pics.tsx` |

- Hardened (`20260810180000`): 10 MB `file_size_limit`, `image/*` MIME types, authenticated INSERT on `try-on-uploads`.
- All other images are hosted on **Cloudinary** via signed uploads (`cloudinary-signature` or `expo-crypto` SHA-1).

---

## 7. Edge Functions & RPCs

### Edge Functions (`supabase/functions/*`, all `verify_jwt = true`)

| Group                   | Functions                                                                                                                   | AI / Service                                                      | Rate Limit                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------- |
| **Chat & Planning**     | `style-chat`, `openai-proxy`, `planner-agent`                                                                               | OpenAI (`gpt-4o-mini`, `gpt-4o`), Open-Meteo, Postgres            | 30/min (60/min `resolve-outfit`) |
| **Scanning & Media**    | `analyze-cloth-item`, `cloth-label-scan`, `remove-bg`, `virtual-try-on`, `cloudinary-signature`                             | OpenAI Vision, remove.bg, fal.ai (`fashn/tryon/v1.6`), Cloudinary | 5–20/min                         |
| **Auto-Profiling**      | `analyze-skin`, `analyze-size`, `analyze-outfit`                                                                            | OpenAI Vision / Gemini fallback                                   | 20/min                           |
| **Shopping & Receipts** | `shopping-search`, `should-i-buy`, `identify-thrift-item`, `check-price-drops`, `parse-order-receipt`, `gmail-receipt-sync` | Phia search, OpenAI Vision, Gmail API, Postgres                   | 10–30/min                        |
| **Account**             | `delete-account`                                                                                                            | Supabase Auth Admin API                                           | —                                |

### RPC Functions

| Function                                                 | Defined in                          | Used by App                                    | Notes                                                                 |
| -------------------------------------------------------- | ----------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| `check_username_available(check_username text)`          | `20260810180000`                    | ✅ `onboarding/nickname.tsx`                   | SECURITY DEFINER, pinned `search_path=''`, authenticated-only         |
| `get_ai_usage_summary()`                                 | `20260830001000`                    | ✅ `features/profile/api/useAiUsage.ts`        | Per-feature total, current month, last month, and last used timestamp |
| `get_ai_usage_history(p_feature_key, p_limit, p_offset)` | `20260830001000`                    | ✅ `features/profile/api/useAiUsageHistory.ts` | Paginated history rows for `ai-usage/[feature].tsx`                   |
| `get_dashboard_stats(time_filter text)`                  | `20260808030000` + `20260810180000` | ❌ No                                          | SECURITY DEFINER, pinned `search_path=''`, authenticated-only         |

---

## 8. Triggers

- **`update_updated_at_column()`**: `user_profiles`, `wardrobe_items`, `saved_labels`, `virtual_try_on_generations`, `user_gamification`.
- **Reaction notifications** (`post_reactions`): `on_reaction_created` (`handle_new_reaction`), `on_reaction_updated` (`handle_updated_reaction`), `on_reaction_deleted` (`handle_deleted_reaction`) — hardened with `SET search_path = ''` and `EXECUTE` revoked from `PUBLIC`/`anon` (`20260810183000`).

---

## 9. App-Side Data Access Patterns

| Domain             | Module / Hook                                                                | Tables / Services                                                                                            |
| ------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Auth & Session     | `shared/auth/AuthContext.tsx`                                                | Supabase Auth (`AsyncStorage` session)                                                                       |
| Auth bootstrap     | `app/_layout.tsx`                                                            | `user_profiles` (`onboarding_complete`, `avatar_url`, `fcm_token`), Mixpanel `identifyUser`                  |
| Profile            | `features/profile/api/useProfile.ts`                                         | `user_profiles`                                                                                              |
| Onboarding         | `features/onboarding/model/onboarding-store.ts`                              | `user_profiles`, `full-length-pics` bucket                                                                   |
| Wardrobe           | `features/wardrobe/model/user-wardrobe-store.ts`, `saveClothToWardrobe.ts`   | `wardrobe_items`, `user_profiles`, Realtime (`shared/realtime/manager.ts`)                                   |
| Wears & Stats      | `features/wardrobe/api/useLogWears.ts`, `useWardrobeSummary.ts`              | `wear_logs`                                                                                                  |
| Shopping & Rewards | `features/shopping/api/shopping-api.ts`, `receipt-import.ts`                 | `shopping_collections`, `saved_products`, `shared_cart_feedback`, `shopping_rewards`, `reward_redemptions`   |
| Auto-Profiling     | `features/profile/api/phia-profiling.ts`                                     | `analyze-skin`, `analyze-size`, `analyze-outfit` Edge Fns                                                    |
| Calendar           | `app/(root)/calendar.tsx`                                                    | `logged_outfits`                                                                                             |
| Style Chat         | `app/(root)/(ai-features)/style-chat.tsx`                                    | `style-chat` Edge Fn, `logged_outfits` (`item_ids`), `planned_events`, `user_profiles.weather_city`          |
| Planner Chat       | `app/(root)/(ai-features)/planner-chat.tsx`                                  | `planner-agent` Edge Fn, `planned_events`                                                                    |
| Streaks            | `features/streaks/api/useStreakSync.ts`, `app/(root)/_layout.tsx`            | `streak_logs`, `user_gamification`                                                                           |
| Social             | `features/social/api/useCommunityPosts.ts`                                   | `community_posts`, `post_likes`, `post_reactions`, `post_saves`, `post_comments`, Cloudinary                 |
| Notifications      | `features/social/api/useNotifications.ts`                                    | `notifications`, Realtime (`shared/realtime/manager.ts`)                                                     |
| Labels & VTO       | `features/scanning/api/save-label.ts`, `app/(root)/(ai-features)/outfit.tsx` | `saved_labels`, `try-on-uploads` bucket, `virtual-try-on` Edge Fn                                            |
| AI Usage           | `shared/telemetry/ai-usage.ts`, `features/profile/api/useAiUsage.ts`         | `ai_usage_events`, `get_ai_usage_summary`, `get_ai_usage_history`, Mixpanel                                  |
| Account Deletion   | `features/profile/api/useDeleteAccount.ts`                                   | Cloudinary, Storage buckets, all user DB tables, AsyncStorage, RevenueCat `logOut`, `delete-account` Edge Fn |
| Payments & Limits  | `features/payments/model/useRevenueCat.ts`, `usePremiumLimits.ts`            | RevenueCat SDK only                                                                                          |

---

## 10. Migration History & Sources of Truth

| Source                                  | Status               | Notes                                                                                          |
| --------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `supabase/migrations/`                  | ✅ **Authoritative** | Full migration chain through `20261211020000`                                                  |
| `src/shared/supabase/database.types.ts` | ⚠️ **Partial**       | Includes `ai_usage_events`, but misses newer shopping/rewards tables and some legacy additions |
| `supabase/schema.sql`                   | ⚠️ **Stale**         | Legacy baseline kept for reference; rely on `supabase/migrations/`                             |

**Recent migrations (`20260810` → `20261211`):**

- `20260810190000_add_streak_logs_update_policy.sql` — UPDATE RLS on `streak_logs` for daily upsert
- `20260828090200_create_calendar_plans.sql` — `calendar_plans` table + owner RLS
- `20260829203549_add_weather_city_to_user_profiles.sql` — `user_profiles.weather_city`
- `20260829205559_add_item_ids_to_logged_outfits.sql` — `logged_outfits.item_ids UUID[]`
- `20260830000000_create_ai_usage_events.sql` — `ai_usage_events` table + indexes + RLS
- `20260830001000_add_ai_usage_rpcs.sql` — `get_ai_usage_summary` & `get_ai_usage_history` RPCs
- `20260831000000_add_wardrobe_user_created_index.sql` — `idx_wardrobe_items_user_created`
- `20260831220000_optimization_indexes.sql` — Composite indexes for `fit_check_analyses`, `streak_logs`, `ai_usage_events`, `wear_logs`, `logged_outfits`
- `20261211000000_create_shopping_tables.sql` — `shopping_collections`, `saved_products`, `shared_cart_feedback` + RLS & indexes
- `20261211010000_add_price_drop_schedule.sql` — `saved_products.last_price_alert_at` + partial index `idx_saved_products_tracked_targets`
- `20261211020000_create_shopping_rewards_and_cron.sql` — `pg_cron`, `pg_net`, `shopping_rewards`, `reward_redemptions` + RLS & indexes

---

## Appendix — Table Count

**Current tables: 29** (`user_profiles`, `wardrobe_items`, `wear_logs`, `logged_outfits`, `outfit_items`, `fit_check_analyses`, `virtual_try_on_generations`, `saved_labels`, `ai_recommendations`, `ai_recommendation_items`, `ai_usage_events`, `user_gamification`, `streak_logs`, `planned_events`, `calendar_plans`, `community_posts`, `post_likes`, `post_reactions`, `post_saves`, `post_comments`, `notifications`, `badges`, `user_badges`, `analytics_logs`, `shopping_collections`, `saved_products`, `shared_cart_feedback`, `shopping_rewards`, `reward_redemptions`).  
**Dropped: 3** (`entitlements`, `purchase_tokens`, `billing_events`).
