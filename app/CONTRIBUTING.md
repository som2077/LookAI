# Contributing to LookAI

Thank you for your interest in contributing to LookAI! We welcome contributions to help make LookAI the best personal AI stylist app available.

## Getting Started

1. **Fork the repository** and clone it locally.
2. **Install dependencies:** `cd app && npm install`
3. **Set up environment variables:** Copy `.env.example` to `.env` inside `app/` and fill in your Supabase, Mixpanel, RevenueCat, and optional Cloudinary values (configure server keys such as `OPENAI_API_KEY`, `FAL_KEY`, and `REMOVEBG_API_KEY` in Supabase Secrets).
4. **Run the app:**
   - Start dev server: `npm run dev`
   - Android native build: `npm run android`
   - iOS native build: `npm run ios`

## Branching Strategy

- `main`: The stable release branch.
- Feature branches should be branched off `main` and named descriptively (e.g., `feat/ai-outfit-generator`, `fix/camera-crash`).

## Code Style & Standards

- **TypeScript:** Strict TypeScript (`strict: true`). Run `npm run typecheck`.
- **Linting:** ESLint (`eslint-config-expo`). Run `npm run lint`.
- **Tests:** Jest (`jest-expo`) + React Native Testing Library. Run `npm test`.
- **Architecture:** Feature-Sliced structure inside `app/src/`:
  - `src/app/` — Expo Router v6 routes and screens
  - `src/features/` — Isolated domain logic, APIs, UI, and Zustand stores
  - `src/components/` — Generative AI UI components (`ai-elements/`, `chat/`)
  - `src/shared/` — Supabase client & auth, Cloudinary, Mixpanel/AI telemetry, Realtime, storage, and shared UI

See [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) for the full contributing guide.
