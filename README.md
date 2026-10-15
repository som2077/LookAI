# 👗 LookAI Monorepo

**LookAI** is an intelligent AI fashion companion. It digitizes your wardrobe, analyzes your body type, and provides hyper-personalized, daily outfit recommendations based on real-time weather and personal style.

This repository is the **official monorepo** containing both the mobile client application and the marketing/web landing page.

---

## 📦 Monorepo Structure

```
LookAI/
├── app/       # Cross-platform Mobile App (React Native, Expo, NativeWind, Supabase)
└── website/   # Marketing Landing Page & Web Portal (Next.js, Tailwind CSS, TypeScript)
```

| Sub-Project | Description | Tech Stack |
| :--- | :--- | :--- |
| [**`app/`**](./app) | Production Mobile Application (iOS & Android) | Expo SDK, React Native, NativeWind, Supabase, RevenueCat |
| [**`website/`**](./website) | Marketing Landing Page & Web Presence | Next.js (App Router), React, Tailwind CSS, TypeScript |

---

## ⚡ Quick Start

### 1. Mobile App (`app/`)

```bash
cd app
npm install
npx expo start
```

*Refer to [`app/README.md`](./app/README.md) for environment variables, Supabase setup, and mobile build instructions.*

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
