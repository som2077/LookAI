# Look AI — Contributing Guide

> **Status:** Active · **Last updated:** 2026-12-14

Thank you for contributing to Look AI! This guide covers local setup, coding standards, architecture guidelines, testing, and PR workflow for the LookAI monorepo.

---

## Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Architecture Guidelines](#architecture-guidelines)
- [Testing](#testing)
- [Documentation](#documentation)
- [Submitting Changes](#submitting-changes)

---

## Getting Started

### Prerequisites

- **Node.js 18+** (LTS recommended)
- **Supabase Project** (Auth, PostgreSQL, Storage, Edge Functions)
- **OpenAI API Key** (set as `OPENAI_API_KEY` in Supabase Secrets for AI chat/scanning)
- **Android Studio** or **Xcode** (for native development builds via `expo-dev-client`)

### Install Dependencies

```bash
git clone https://github.com/som2077/LookAI.git
cd LookAI/app
npm install
```

### Environment Setup

Copy `app/.env.example` to `app/.env`:

```env
# Supabase (Auth, Database, Storage, Edge Functions)
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Analytics (Mixpanel)
EXPO_PUBLIC_MIXPANEL_TOKEN=your_mixpanel_project_token

# RevenueCat (Subscriptions / Paywall)
EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=goog_xxxxxxxxxxxxxxxxxxxx
# EXPO_PUBLIC_REVENUECAT_APPLE_KEY=appl_xxxxxxxxxxxxxxxxxxxx

# Cloudinary (Optional client upload config)
# EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
# EXPO_PUBLIC_CLOUDINARY_API_KEY=your_api_key
```

> **Never commit `.env` or secret keys.** Server-side keys (`OPENAI_API_KEY`, `REMOVEBG_API_KEY`, `FAL_KEY`, `CLOUDINARY_URL`, `CLOUDINARY_API_SECRET`, `UPSTASH_REDIS_REST_*`, `SUPABASE_SERVICE_ROLE_KEY`) belong in Supabase Secrets.

### Start the Dev Server

```bash
npm run dev
# or clear Metro cache:
npx expo start --clear
```

---

## Development Workflow

### Branching Strategy & Naming

- `main`: Stable release branch.
- Branch off `main` using descriptive prefixes:

| Prefix | Purpose | Example |
| --- | --- | --- |
| `feat/` | New feature | `feat/add-search-filter` |
| `fix/` | Bug fix | `fix/wardrobe-crash-on-delete` |
| `refactor/` | Code improvement (no behavior change) | `refactor/extract-wardrobe-hooks` |
| `docs/` | Documentation only | `docs/update-readme-setup` |
| `chore/` | Maintenance tasks | `chore/upgrade-expo-sdk` |
| `test/` | Adding or fixing tests | `test/add-wardrobe-unit-tests` |

### Commit Messages

Follow **Conventional Commits**:

```text
<type>(<scope>): <description>
```

### Pre-Commit Checklist

- [ ] `npm run typecheck` passes (`tsc --noEmit`)
- [ ] `npm run lint` passes (`expo lint`)
- [ ] `npm test` passes (`jest`)
- [ ] No `.env` or secret keys committed
- [ ] Relevant documentation updated

---

## Coding Standards

### TypeScript & React Native

- **Strict TypeScript** (`strict: true` in `tsconfig.json`). Avoid `any` unless justified.
- **Functional components + hooks** only.
- **Expo Router v6** typed routes under `src/app/`.
- **Zustand v5** for global/persisted domain state (`namespacedAsyncStorage` or `namespacedSecureStorage` in `src/shared/storage/namespacedStorage.ts`).
- **NativeWind v4 / Tailwind CSS** for styling; use `@shopify/flash-list` and `expo-image` for performant lists and media.
- **Zod** for tool schemas and runtime validation (`react-native-gen-ui` / `@assistant-ui/react-native`).

### Naming Conventions

| Item | Convention | Example |
| --- | --- | --- |
| Components | `PascalCase` | `WardrobeScreen`, `OutfitSuggestionCard` |
| Hooks | `camelCase` (`use` prefix) | `useCommunityPosts`, `useStreakSync` |
| Utilities | `camelCase` | `cloudinaryUrl`, `toLocalDateString` |
| Types / Interfaces | `PascalCase` | `UserClothingItem`, `WeatherData` |
| Constants | `UPPER_SNAKE_CASE` | `FREE_WARDROBE_LIMIT` |

---

## Architecture Guidelines

- **Feature Isolation**: `src/features/<domain>/` modules should not cross-import internal files from other features; share interfaces/stores via `src/shared/` or feature entry `index.ts`.
- **Supabase Queries**: Use `useSupabaseQuery` / `fetchSupabaseRows` (`src/shared/supabase/use-supabase-query.ts`) for cached, deduplicated reads and bound queries with `.range()` / `.limit()`.
- **Auth**: Use `useAuth()` / `useUser()` from `@/shared/auth`.
- **Realtime**: Use `subscribeToTable()` from `src/shared/realtime/manager.ts` — never create ad-hoc channels.
- **Edge Functions**: All Edge Functions live in `supabase/functions/`, enforce `verify_jwt = true`, validate inputs via `_shared/validate.ts`, and use `_shared/rate-limit.ts`.
- **Images**: Upload through Cloudinary signed uploads (`cloudinary-signature`) and render using `cloudinaryUrl(url, ctx)` (`src/shared/cloudinary/transform.ts`).
- **Telemetry**: Track product events via `mixpanelAnalytics` (`src/shared/telemetry/mixpanel.ts`) and AI invocations via `trackAiUsage()` (`src/shared/telemetry/ai-usage.ts`).

---

## Testing

```bash
cd app
npm test                  # Run Jest test suite (jest-expo + RNTL)
npm test -- --watch       # Watch mode
```

- Test mocks for native modules (`@/shared/auth`, `mixpanel-react-native`, `react-native-purchases`, `@react-native-firebase/*`, etc.) live in `app/test/mocks/` and are wired in `app/jest.config.js`.
- External HTTP/Supabase/third-party calls should remain mocked in unit tests.

---

## Documentation

| Topic | File |
| --- | --- |
| Monorepo overview | [`../README.md`](../README.md) |
| App overview & tech stack | [`../app/README.md`](../app/README.md) |
| Website overview | [`../website/README.md`](../website/README.md) |
| Database schema & migrations | [`DATABASE.md`](./DATABASE.md) |
| Architecture deep-dive | [`ARCHITECTURE.md`](./ARCHITECTURE.md) |
| Edge Functions reference | [`API_EDGE_FUNCTIONS.md`](./API_EDGE_FUNCTIONS.md) |
| Deployment / prod setup | [`DEPLOYMENT.md`](./DEPLOYMENT.md) |
| Troubleshooting | [`TROUBLESHOOTING.md`](./TROUBLESHOOTING.md) |
| Cloth scan backend setup | [`SETUP.md`](./SETUP.md) |
| Load testing | [`../app/scripts/loadtest/README.md`](../app/scripts/loadtest/README.md) |

---

## Submitting Changes

1. Create a feature branch off `main`.
2. Verify `npm run typecheck`, `npm run lint`, and `npm test`.
3. Open a Pull Request describing what changed, why, and how it was tested.
