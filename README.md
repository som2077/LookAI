# 👗 LookAI Monorepo

**LookAI** is an intelligent AI fashion companion. It digitizes your wardrobe, analyzes your body type, and provides hyper-personalized, daily outfit recommendations based on real-time weather and personal style.

This repository is the **official monorepo** containing both the mobile client application and the marketing/web landing page.

---

## 📦 Monorepo Structure

```text
LookAI/
├── app/       # Cross-platform Mobile App (Expo SDK 54, React Native, NativeWind, Supabase, OpenAI)
└── website/   # Marketing Landing Page & Web Portal (Next.js 16, React 19, Tailwind CSS v4, TypeScript)
```

| Sub-Project | Description | Tech Stack |
| :--- | :--- | :--- |
| [**`app/`**](./app) | Production Mobile Application (iOS & Android) | Expo SDK 54, React Native 0.81.5, Expo Router v6, NativeWind v4, Zustand v5, Supabase (Auth, Postgres, Storage, Realtime, Edge Functions), OpenAI (`gpt-4o-mini` / `gpt-4o`), fal.ai, remove.bg, Cloudinary, Open-Meteo, RevenueCat, Mixpanel, Firebase Cloud Messaging |
| [**`website/`**](./website) | Marketing Landing Page & Web Presence | Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, GSAP, OGL, shadcn/ui |

---

## ⚡ Quick Start

### 1. Mobile App (`app/`)

```bash
cd app
npm install
npm run dev
```

*Refer to [`app/README.md`](./app/README.md) for the full tech stack, environment variables, Supabase setup, and mobile build instructions.*

### 2. Marketing Website (`website/`)

```bash
cd website
npm install
npm run dev
```

*Refer to [`website/README.md`](./website/README.md) for web deployment and local development.*

---

## 📄 License

Proprietary © [som2077](https://github.com/som2077). All rights reserved.
