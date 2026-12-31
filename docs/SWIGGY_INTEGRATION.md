# Official Swiggy Integration Investigation & ₹0 Feasibility Report

_Last verified: December 2026 against official Swiggy Builders Club documentation (`https://mcp.swiggy.com/builders/`)._

## 1. Official API / MCP Surface

Swiggy does **not** publish a classic static-key public REST API for third-party consumer ordering. Instead, Swiggy's official external integration program is **Swiggy Builders Club**, which exposes hosted **Model Context Protocol (MCP)** servers over **Streamable HTTP** (stateless JSON-RPC 2.0, no `Mcp-Session-Id`, no SSE stream, no local stdio package).

- **Food MCP endpoint**: `POST https://mcp.swiggy.com/food` (20 tools)
- **Other domains**: `/im` (Instamart), `/dineout` (Dineout), `/scenes` (Scenes)
- **Staging endpoint (after allowlisting)**: `https://mcp-staging.swiggy.com/food`

### Official Swiggy Food MCP Tools (20)

| Stage | Tools |
| --- | --- |
| Discover | `get_addresses`, `create_address`, `delete_address`, `search_restaurants`, `search_menu`, `get_restaurant_menu` |
| Cart | `get_food_cart`, `update_food_cart`, `flush_food_cart`, `fetch_food_coupons`, `apply_food_coupon` |
| Payment | `get_payment_options`, `check_payment_status`, `confirm_order` |
| Order | `place_food_order` |
| Track | `get_food_orders`, `get_food_order_details`, `get_food_delivery_status`, `track_food_order` |
| Support | `report_error` |

> Notes from Swiggy docs:
> - `search_menu` supports `vegFilter: 0 | 1` (there is no non-veg-only filter).
> - `track_food_order` returns a `trackUrl` (`https://www.swiggy.com/track-order/<orderId>`) for external browser tracking.
> - Do **not** keep the Swiggy mobile app open simultaneously during active MCP sessions to avoid session conflicts.
> - No scraping or unofficial/private Swiggy endpoints are permitted or used in this project.

## 2. OAuth 2.1 + PKCE Requirements

- **Protocol**: OAuth 2.1 Authorization Code Flow with **PKCE (`S256`)** — no static API keys.
- **Discovery**:
  - `GET https://mcp.swiggy.com/.well-known/oauth-authorization-server` (RFC 8414)
  - `GET https://mcp.swiggy.com/.well-known/oauth-protected-resource` (RFC 9728)
- **Dynamic Client Registration (RFC 7591)**: `POST https://mcp.swiggy.com/auth/register`
- **Authorization & Token Endpoints**:
  - `GET https://mcp.swiggy.com/auth/authorize` (user logs in with phone + OTP on Swiggy's consent screen; internal OTP endpoints are not callable by third-party clients)
  - `POST https://mcp.swiggy.com/auth/token` (code exchange and `grant_type=refresh_token`)
  - `POST https://mcp.swiggy.com/auth/logout`
- **Scopes** (server-level in v1, not read/write split): `mcp:tools`, `mcp:resources`, `mcp:prompts`
- **Redirect URIs**: Exact-match allowlist only, **HTTPS required** (`http://localhost` allowed for local dev). No wildcards.
- **Token lifecycle**:
  - Access token: **5 days**
  - Refreshed token: **30 days** from each refresh (rotates — persist new `refresh_token`, discard old)
  - User session: **30 days** sliding idle
  - Authorization code: **120 seconds**, single-use

## 3. Personal-Use Access & Production Approval

- **Local prototyping / personal dev**: Permitted and **free** on `http://localhost` without prior approval.
- **Hosted production access (including a Firebase Hosting HTTPS URL)**: Requires **invite-based review and OAuth redirect URI allowlisting** via `https://mcp.swiggy.com/builders/access/` (or emailing `builders@swiggy.in`).
- Review requires:
  - Developer profile / organization
  - Use case & architecture overview
  - Exact HTTPS redirect URI(s)
  - **Static IP ranges or gateway IP(s)** (application input #05)
  - Security contact & data handling/privacy declaration (India DPDP Act 2023)
  - Environment & infrastructure details
  - Short demo video of end-to-end flow (speeds up review)
  - Staging integration green for **≥ 48 hours** before production cutover
- **Important caveat**: The `Swiggy/swiggy-mcp-server-manifest` GitHub README also notes ongoing security/compliance restrictions on third-party app development and requires explicit allowlisting per custom OAuth client. Do not assume personal-use hosted Telegram bots are automatically approved.

## 4. Backend, Static IP, CORS & Telegram WebView Compatibility

| Requirement | Can it run on ₹0 Firebase Spark Hosting alone? | Why |
| --- | --- | --- |
| Telegram `initData` HMAC-SHA256 verification | **No** | Requires a server-only `TELEGRAM_BOT_TOKEN`. Putting it in frontend JS leaks bot control. |
| Swiggy OAuth `access_token` / `refresh_token` storage | **No** | Must be stored server-side (encrypted vault/memory), never in frontend JS, `localStorage`, or client-readable Firestore. |
| Static egress IP / gateway IP (form input #05) | **No** | Firebase Spark Hosting is static CDN only — no outbound server process and no static IP. Paid NAT gateways/VPS typically require a billing account. |
| Browser CORS to `mcp.swiggy.com/food` | **Unverified / unsafe to assume** | Swiggy docs target MCP/server clients, not arbitrary browser origins calling directly from Telegram Mini Apps. |
| Telegram WebView OAuth redirect | **Limited** | Phone + OTP login redirects back to an exact-match HTTPS allowlisted URI; embedded WebViews can block or drop popup/cross-origin session flows. A server-side callback opening via `openLink` is safer. |
| Local Node.js MCP server as permanent backend | **No** | A laptop/local process is not an always-on HTTPS production backend with static IP and uptime. |

## 5. Verdict for Strict ₹0 Budget

**Production ordering remains intentionally DISABLED.**

Everything that works honestly at ₹0 **is built and ready**:
- Full mobile-first React + Vite + TypeScript + Tailwind CSS Telegram Mini App
- All 5 screens (Home, Restaurant Details, Cart, Checkout, Orders) with clearly labelled sample data
- Telegram WebApp SDK detection, haptics, BackButton sync, outside-Telegram preview notice
- Strict `initData` server-side verification interface (never trusting `initDataUnsafe`)
- Firebase Spark Hosting config + fail-closed `firestore.rules`
- Honest Production Mode gate documenting the exact blockers

To enable real ordering later (outside ₹0 Spark restrictions), you will need:
1. A trusted always-on HTTPS backend (holding `TELEGRAM_BOT_TOKEN` and encrypted per-user Swiggy OAuth tokens).
2. A **static egress IP** (if enforced during Swiggy review).
3. Approval + redirect URI allowlisting from Swiggy Builders Club (`mcp.swiggy.com/builders/access/`).
4. Optional Firebase Custom Token minting if you want owner-only Firestore caching (`firestore.rules` includes a commented template ready for that).
