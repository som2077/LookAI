# LookAI

**LookAI** is an AI-powered personal stylist, digital wardrobe, and smart shopping platform. It digitizes your closet with background removal and vision AI, profiles your style DNA, generates weather-aware outfit recommendations, supports virtual try-on, and integrates AI-assisted shopping with price-drop tracking and receipt import.

This repository is the monorepo containing both the **cross-platform mobile app (`app/`)** and the **marketing & legal web portal (`website/`)**.

---

## Repository Structure

```text
LookAI/
├── app/                      # Expo SDK 54 / React Native 0.81.5 mobile application + Supabase backend
│   ├── src/
│   │   ├── app/              # Expo Router v6 file-based screens & SSR API routes
│   │   ├── components/       # Generative chat UI primitives (ai-elements/, chat/)
│   │   ├── features/         # Isolated feature domains (wardrobe, shopping, ai-styling, chat, scanning, etc.)
│   │   ├── fixtures/         # Cross-feature fallback data
│   │   ├── widgets/          # App-level home and navigation composition
│   │   └── shared/           # Cross-cutting auth, Supabase client, Cloudinary, telemetry, UI kit
│   ├── supabase/
│   │   ├── config.toml       # Edge Function configuration (verify_jwt = true)
│   │   ├── functions/        # 18 Deno Edge Functions + _shared/ helpers + prompts/
│   │   └── migrations/       # Authoritative PostgreSQL schema migrations
│   ├── scripts/              # Dev start wrapper, asset generators, and k6 load test suite
│   └── test/                 # Jest environment setup and native module mocks
├── docs/                     # Monorepo technical & legal documentation
├── website/                  # Next.js 16 / React 19 / Tailwind CSS v4 marketing site
│   ├── public/               # Static brand assets and store badges
│   └── src/
│       ├── app/              # App Router pages ((about), (company), (legal), /health)
│       ├── components/       # Navbar, Footer, FAQ, WarpText (OGL WebGL), shadcn/ui primitives
│       ├── lib/              # Tailwind/class utilities
│       └── utils/            # Console branding helper
└── README.md                 # You are here
```

---

## Sub-Projects Overview

| Sub-Project | Purpose | Key Stack | Documentation |
| --- | --- | --- | --- |
| [**`app/`**](./app) | Production iOS & Android mobile app + Supabase backend | Expo SDK 54, React Native 0.81.5, Expo Router v6, NativeWind v4, Zustand v5, Supabase (Auth, Postgres, Storage, Realtime, 18 Deno Edge Functions), OpenAI (`gpt-4o-mini` / `gpt-4o`), fal.ai (`fashn/tryon/v1.6`), remove.bg, Cloudinary, Open-Meteo, RevenueCat, Mixpanel, Firebase FCM | [`app/README.md`](./app/README.md) |
| [**`website/`**](./website) | Marketing website, product pages, download portal & legal pages | Next.js 16.3.1 (Turbopack), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (`@base-ui/react`), GSAP, OGL (WebGL), Lucide Icons | [`website/README.md`](./website/README.md) |

---

## Core Capabilities

- **Digital Wardrobe & AI Scanning**: Single and batch garment scanning (`gpt-4o-mini` Vision), automatic background cutout (`remove.bg`), CDN transforms (`Cloudinary`), care-label OCR, and full-body Fit Check scoring.
- **Conversational AI Stylist & Generative UI**: Streaming `style-chat` (`react-native-gen-ui`) and `stylist-chat` (`@assistant-ui/react-native`) rendering interactive weather cards, wardrobe-resolved outfit picks, inline date/time pickers, outfit comparisons, and quick logging.
- **Auto-Profiling (Style DNA)**: Parallel full-body photo analysis (`analyze-skin`, `analyze-size`, `analyze-outfit`) to personalize sizing, skin tone, vibes, colors, and fabric preferences.
- **Virtual Try-On**: Garment-on-person compositing powered by **fal.ai** (`fal-ai/fashn/tryon/v1.6`) via `virtual-try-on` and Supabase Storage (`try-on-uploads`).
- **Smart Shopping, Thrift Scout & Rewards**: In-app browser with product scraping, `should-i-buy` price/resale/coupon verdicts, `identify-thrift-item` visual authenticator, `shopping-search`, price-drop alerts (`check-price-drops`), Gmail/image receipt import (`parse-order-receipt`, `gmail-receipt-sync`), shared fitting room carts, and rewards ledger.
- **Weather, Calendar & Community**: Live **Open-Meteo** forecasts + Comfort Score, outfit calendar & planner agent, community feed with multi-emoji reactions, saves, and notifications.

---

## Quick Start

### Prerequisites

- **Node.js 18+** (LTS recommended) and **npm**
- **Supabase CLI** (optional, for running/deploying migrations and Edge Functions)
- **Android Studio** or **Xcode** (for native Expo dev builds)

### 1. Run the Mobile App (`app/`)

```bash
cd app
npm install
cp .env.example .env   # Fill in Supabase, Mixpanel, and RevenueCat keys
npm run dev            # Starts Expo Metro bundler
```

Useful verification commands inside `app/`:

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm test               # Jest unit & router render tests
```

### 2. Run the Marketing Website (`website/`)

```bash
cd website
npm install
npm run dev            # Starts Next.js dev server at http://localhost:3000
```

Or run the website directly from `app/`:

```bash
cd app
npm run dev:web
```

---

## Documentation Index

| Document | Scope |
| --- | --- |
| [`app/README.md`](./app/README.md) | Mobile app overview, feature map, tech stack, environment variables, and scripts |
| [`website/README.md`](./website/README.md) | Website routes, components, styling, and deployment guide |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | System architecture, auth flow, AI pipelines, caching, Realtime, and security model |
| [`docs/API_EDGE_FUNCTIONS.md`](./docs/API_EDGE_FUNCTIONS.md) | Reference for all 18 Supabase Edge Functions, rate limits, secrets, and payloads |
| [`docs/DATABASE.md`](./docs/DATABASE.md) | Complete PostgreSQL schema, ER diagram, RLS policies, RPCs, indexes, and migrations |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Production deployment guide for EAS Build, stores, Supabase, and monitoring |
| [`docs/SETUP.md`](./docs/SETUP.md) | Backend setup for Cloth Scan (OpenAI, remove.bg, Cloudinary, Supabase) |
| [`docs/TROUBLESHOOTING.md`](./docs/TROUBLESHOOTING.md) | Common errors and step-by-step diagnostics |
| [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md) | Branching, commit conventions, coding standards, and PR checklist |
| [`app/scripts/loadtest/README.md`](./app/scripts/loadtest/README.md) | k6 database/RLS load testing guide |
| [`docs/PRIVACY_POLICY.md`](./docs/PRIVACY_POLICY.md) & [`docs/TERMS_OF_USE.md`](./docs/TERMS_OF_USE.md) | Legal policies |

---

## License

Proprietary © [som2077](https://github.com/som2077). All rights reserved.
