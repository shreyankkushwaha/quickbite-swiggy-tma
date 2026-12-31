# QuickBite Trusted Backend (Official Swiggy MCP + Telegram Auth)

Zero-runtime-dependency Node.js 22+ HTTPS API server that bridges the Telegram Mini App frontend (`https://shreyankkushwaha.github.io/quickbite-swiggy-tma/`) to **official Swiggy Builders Club Food MCP (`POST https://mcp.swiggy.com/food`)**.

## Why This Server Exists

1. **Telegram Login Security**: Verifies raw `window.Telegram.WebApp.initData` using HMAC-SHA256 + `TELEGRAM_BOT_TOKEN` (never trusts `initDataUnsafe`).
2. **Swiggy OAuth 2.1 + PKCE (`S256`)**: Calls `/auth/register` (DCR), opens Swiggy's official **Phone + OTP** login consent page, exchanges authorization codes, and rotates refresh tokens strictly server-side.
3. **Zero Token Leaks**: Swiggy `access_token`, `refresh_token`, and `TELEGRAM_BOT_TOKEN` never touch browser JS, `localStorage`, or Firestore.
4. **Safety Guards**: Enforces Swiggy Builders Club v1's **₹1000 cart cap** before calling `place_food_order`. Note: `place_food_order` is **not idempotent** — on 5xx, always check `GET /api/swiggy/orders` before retrying.

## Exact Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Readiness check |
| `POST` | `/api/auth/telegram/verify` | Verifies Telegram `initData` HMAC-SHA256 + allowlist, sets `HttpOnly` cookie |
| `GET` | `/api/swiggy/session` | Checks if current Telegram user has a connected Swiggy token |
| `GET` | `/api/swiggy/auth/start` | Starts OAuth 2.1 + PKCE and returns Swiggy Phone + OTP `authorizeUrl` |
| `GET` | `/api/swiggy/auth/callback` | Swiggy OAuth redirect URI (stores tokens server-side) |
| `POST` | `/api/swiggy/auth/logout` | Revokes Swiggy session |
| `GET` | `/api/swiggy/addresses` | Proxies `get_addresses` |
| `POST` | `/api/swiggy/addresses` | Proxies `create_address` |
| `GET` | `/api/swiggy/restaurants` | Proxies `search_restaurants` (`addressId`, `query`) |
| `GET` | `/api/swiggy/menu` | Proxies `get_restaurant_menu` (`addressId`, `restaurantId`) |
| `GET` | `/api/swiggy/cart` | Proxies `get_food_cart` |
| `POST` | `/api/swiggy/cart` | Proxies `update_food_cart` |
| `POST` | `/api/swiggy/cart/flush` | Proxies `flush_food_cart` |
| `POST` | `/api/swiggy/orders/place` | Checks ₹1000 cap, then proxies `place_food_order` (`Cash` or `UPI`) |
| `GET` | `/api/swiggy/orders` | Proxies `get_food_orders` |
| `GET` | `/api/swiggy/orders/:id/track` | Proxies `track_food_order` |

## Run Locally (for Swiggy Builders Club Demo Video)

```bash
cd server
cp .env.example .env
# Fill TELEGRAM_BOT_TOKEN, ALLOWED_TELEGRAM_USER_IDS, SESSION_SIGNING_SECRET
# Set SWIGGY_OAUTH_REDIRECT_URI=http://localhost:8787/api/swiggy/auth/callback
# Set COOKIE_SECURE=false for localhost HTTP
npm install
npm run build
npm start
```

## Production Checklist Before Setting `SWIGGY_PROD_AUTHORIZED=true`

1. Deploy this server on an always-on HTTPS host (ideally with a **static egress IP**, requested on Swiggy access form input #05).
2. Replace the in-memory `userTokens` Map in `src/swiggyOAuth.ts` with encrypted persistent storage (AES-256-GCM in a server-side DB/KV) so tokens survive restarts.
3. Submit your application & demo video at `https://mcp.swiggy.com/builders/access/` with your exact `SWIGGY_OAUTH_REDIRECT_URI`.
4. Pass staging testing (`https://mcp-staging.swiggy.com/food`) for ≥ 48 hours.
5. Set `VITE_BACKEND_BASE_URL` and `VITE_SWIGGY_PROD_AUTHORIZED=true` in the frontend build and redeploy.
