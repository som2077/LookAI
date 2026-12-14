# LookAI — Marketing Website (`website/`)

The official marketing website, download portal, and legal documentation hub for **LookAI**, built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, **GSAP**, and **OGL (WebGL)**.

---

## Tech Stack

- **Framework**: Next.js `16.3.1` (App Router, Turbopack), React `19.2.8`, TypeScript `5`
- **Styling & UI**: Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css`, shadcn/ui primitives (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`), `lucide-react`, `@radix-ui/react-icons`
- **Graphics & Effects**: `ogl` (WebGL shader footer warp text via `WarpText.tsx`), `gsap` / `@gsap/react`
- **Linting**: ESLint `9` (`eslint-config-next`)

---

## Routes

| Route | Source | Description |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Main landing page (hero, features, testimonials, interactive tabs, FAQ) |
| `/features` | `src/app/(about)/features/page.tsx` | Detailed product features overview |
| `/product` | `src/app/(about)/product/page.tsx` | Product showcase & AI styling overview |
| `/download` | `src/app/(about)/download/page.tsx` | Mobile app download links & store badges |
| `/whats-new` | `src/app/(about)/whats-new/page.tsx` | Release highlights & changelog |
| `/blog` | `src/app/(about)/blog/page.tsx` | Editorial & style articles |
| `/about` | `src/app/(company)/about/page.tsx` | Company mission & story |
| `/contact` | `src/app/(company)/contact/page.tsx` | Contact & support details |
| `/faq` | `src/app/(company)/faq/page.tsx` | Frequently asked questions |
| `/join-ugc-army` | `src/app/(company)/join-ugc-army/page.tsx` | Creator / UGC program page |
| `/privacy` | `src/app/(legal)/privacy/page.tsx` | Privacy Policy |
| `/tos` | `src/app/(legal)/tos/page.tsx` | Terms of Service |
| `/health` | `src/app/health/route.ts` | Health-check JSON endpoint (dynamic) |

---

## Directory Structure

```text
website/
├── public/                   # Brand logos, store badges, icons
├── src/
│   ├── app/
│   │   ├── (about)/          # Product, features, download, blog, whats-new
│   │   ├── (company)/        # About, contact, faq, join-ugc-army
│   │   ├── (legal)/          # Privacy policy & terms of service
│   │   ├── health/route.ts   # Health check endpoint
│   │   ├── globals.css       # Tailwind v4 theme & base styles
│   │   ├── layout.tsx        # Root layout (Navbar, Footer, ConsoleArtInit)
│   │   └── page.tsx          # Home page
│   ├── components/
│   │   ├── ui/               # shadcn/ui components (accordion, avatar, badge, button, card, input, label, popover, select, separator, tabs, tooltip)
│   │   ├── ConsoleArtInit.tsx
│   │   ├── FAQ.tsx
│   │   ├── Footer.tsx
│   │   ├── Navbar.tsx
│   │   └── WarpText.tsx      # WebGL OGL shader text component
│   ├── lib/utils.ts          # cn() class merging helper
│   └── utils/consoleArt.ts   # Browser console Easter egg
├── next.config.ts
├── tailwind.config.ts
├── components.json           # shadcn/ui config
└── package.json
```

---

## Local Development

```bash
cd website
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server with Turbopack |
| `npm run build` | Build production static & server routes |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint across `src/` |

---

## Deployment

Deploy directly on **Vercel** or any Node.js hosting platform supporting Next.js 16:

1. Set the project root directory to `website/`.
2. Build command: `npm run build`
3. Start command: `npm run start`
4. Verify `/health` returns `200 OK`.
