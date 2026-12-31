# QuickBite — Personal Swiggy Telegram Mini App

A mobile-first **Telegram Mini App** built with **React, Vite, TypeScript, Tailwind CSS v4, and the Telegram WebApp SDK**, prepared for **Firebase Spark Plan (₹0 budget)**.

> **Honesty & Safety Guarantee**
> - **Development Mode** uses clearly labelled **fictional sample restaurants and menus**. It does **not** fetch live Swiggy data, scrape Swiggy, or place real orders.
> - **Production Mode** is **intentionally locked** until authorized Swiggy Builders Club MCP access and a trusted server-side backend (with secret storage and static IP) are configured.
> - `initDataUnsafe` is **never trusted** for authentication.
> - No Telegram bot token, Swiggy token, OAuth secret, or API key is stored in frontend code or Firestore.

---

## Project Structure

```text
swiggy-tma/
├── public/images/              # Optimized local sample food photography (6 JPEGs)
├── docs/
│   └── SWIGGY_INTEGRATION.md   # Verified Swiggy Builders Club MCP & OAuth 2.1 analysis
├── src/
│   ├── config/env.ts           # Safe public VITE_* config + strict Production Mode gate
│   ├── data/sampleData.ts      # Clearly labelled DEV sample fixtures
│   ├── services/
│   │   ├── telegram.ts         # Telegram SDK detection, haptics, BackButton, openLink
│   │   ├── telegramAuth.ts     # Server-side initData HMAC-SHA256 verification contract
│   │   ├── swiggyClient.ts     # Official 20 Food MCP tool catalog + Dev adapter + Prod gate
│   │   └── storage.ts          # LocalStorage persistence for non-sensitive dev cart/orders
│   ├── state/AppContext.tsx    # App mode, navigation, cart, address & order state
│   ├── components/             # ModeBanner, BottomNav, RestaurantCard, DishRow, sheets, modals
│   ├── screens/                # Home, Restaurant, Cart, Checkout, Orders, ProductionGate
│   └── types/index.ts          # Domain TypeScript interfaces
├── firebase.json               # Firebase Spark Hosting SPA config + security/cache headers
├── .firebaserc.example         # Template Firebase project alias
├── firestore.rules             # Fail-closed default-deny Firestore security rules
├── firestore.indexes.json      # Empty Firestore index config (optional Firestore)
└── .env.example                # Safe public environment variables template
```

---

## What Works Today vs. What Needs Authorization

| Feature | Status | Notes |
| --- | --- | --- |
| Home, search, categories, veg filter, popular dishes | **Working (Dev Mode)** | Fictional sample data clearly labelled |
| Restaurant details & categorized menu | **Working (Dev Mode)** | Local images, Veg-only toggle, add/qty stepper |
| Cart with quantity controls, remove, restaurant switch warning | **Working (Dev Mode)** | Shows item subtotal only; does not fake Swiggy fees/GST |
| Delivery address selector + add custom sample address | **Working (Dev Mode)** | Stored locally in browser storage |
| Checkout review & payment options preview | **Working (Dev Mode)** | Explicitly labelled simulation; UPI disabled until live |
| Orders history & expandable receipt | **Working (Dev Mode)** | Sample local records only; no fake live tracking |
| Telegram Mini App SDK detection & outside-Telegram notice | **Working** | Syncs BackButton, haptics, and `expand()` inside Telegram |
| Firebase Spark Hosting deployment config | **Ready** | `firebase.json` + optimized static build (`dist/`) |
| Server-side Telegram `initData` HMAC-SHA256 validation | **Interface ready / Needs backend** | Spark (₹0) has no backend to store `TELEGRAM_BOT_TOKEN` |
| Real Swiggy restaurants, menus, cart, payment & order placement | **Locked / Needs authorization & backend** | See [docs/SWIGGY_INTEGRATION.md](./docs/SWIGGY_INTEGRATION.md) |
| Live order tracking (`track_food_order` → `trackUrl`) | **Locked / Needs authorization & backend** | Activated automatically once authorized backend exists |

---

## Local Development

```bash
cd swiggy-tma
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173`. Outside Telegram, you will see a helpful browser-preview notice at the top so you can still test every screen.

To type-check and build the production bundle:

```bash
npm run build
npm run preview
```

---

## Firebase Spark Hosting Deployment (₹0 — No Credit Card)

> Do **not** upgrade to the Blaze plan or add Cloud Functions / Cloud Run.

1. Create a free Firebase project on the **Spark Plan** at [https://console.firebase.google.com](https://console.firebase.google.com).
   - You do **not** need to enable Google Auth or Firestore for v1 Development Mode.
2. Log in with the Firebase CLI on your local machine:
   ```bash
   npx firebase-tools@latest login
   ```
3. Copy `.firebaserc.example` to `.firebaserc` and replace `your-firebase-spark-project-id` with your Spark project ID.
4. Build and deploy **Hosting only** (and optional rules if you enabled Firestore):
   ```bash
   npm run build
   npx firebase-tools@latest deploy --only hosting
   ```
   (Optional, if you turn on Firestore in Spark console: `npx firebase-tools@latest deploy --only firestore:rules`)
5. Copy the generated HTTPS URL, e.g. `https://<your-project>.web.app`.

---

## Telegram BotFather Configuration

1. Open Telegram and message **`@BotFather`**.
2. Create a new bot:
   - Run `/newbot`, choose a display name (e.g. `QuickBite Personal`), and a unique username ending in `bot`.
   - Save the Bot Token **privately** — **never paste it into `.env.local`, Vite, Git, or frontend code.** (You only need it later when you deploy a trusted backend for `initData` validation.)
3. Attach the Mini App to your bot:
   - Run `/newapp` in `@BotFather` (or configure via `/mybots` → your bot → **Bot Settings** → **Menu Button** → **Configure Menu Button**).
   - Enter your Firebase Spark HTTPS URL (`https://<your-project>.web.app`).
   - Optionally set a short app name (e.g. `quickbite`) to launch via `https://t.me/<your_bot>/quickbite`.
4. **Test on Android inside Telegram**:
   - Open your bot chat in Telegram on Android.
   - Tap the **Menu** button (or Mini App link).
   - Verify the outside-Telegram banner disappears, tapping **Status** shows `Inside Telegram WebView: Yes (android)` and `Raw signed initData present: Yes`, and the Android/Telegram Back button navigates back from Restaurant/Checkout screens.

---

## External Credentials Required

| Credential | Needed Now (Dev Mode)? | Needed Later (Prod Mode)? | Where It Lives |
| --- | --- | --- | --- |
| Firebase Spark Project ID | Yes (for Hosting deploy) | Yes | Local `.firebaserc` (public identifier) |
| Telegram Bot Token (from `@BotFather`) | **No** (only to register Menu Button URL) | **Yes** (server-side `initData` HMAC-SHA256) | **Backend secret vault ONLY — never frontend** |
| Swiggy Builders Club OAuth approval | **No** | **Yes** (HTTPS redirect URI allowlisting + staging review) | Swiggy Builders Club (`mcp.swiggy.com/builders/access/`) |
| Swiggy OAuth `access_token` / `refresh_token` | **No** | **Yes** (per-user via phone + OTP PKCE flow) | **Backend encrypted store ONLY — never frontend / Firestore** |
| Static egress IP / gateway IP | **No** | Likely yes (requested on Swiggy access form input #05) | Backend hosting provider |

---

## Zero-Cost Deployment Checklist (₹0)

- [x] Vite + React + TypeScript + Tailwind CSS v4 frontend built locally
- [x] No paid APIs, paid UI kits, analytics, or ad SDKs included
- [x] Firebase Spark Plan Hosting config ready (`firebase.json` — Hosting only, no Cloud Functions)
- [x] Fail-closed `firestore.rules` ready (blocks all unauthenticated & secret paths)
- [x] No Google Login / Firebase Authentication required
- [x] No credit card or billing account activated
- [ ] Create Firebase Spark project & deploy `dist/` via `firebase deploy --only hosting`
- [ ] Set Menu Button URL in `@BotFather`
- [ ] Test on Android phone inside Telegram
- [ ] *(Blocked at ₹0)* Apply for Swiggy Builders Club production access & provision trusted backend with static IP for live ordering
