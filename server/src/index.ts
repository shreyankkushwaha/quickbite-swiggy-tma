import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  signSessionCookie,
  verifySessionCookie,
  verifyTelegramInitDataServer,
} from './telegramAuth.js';
import {
  finishSwiggyOAuth,
  getSwiggyConnectionStatus,
  logoutSwiggy,
  startSwiggyOAuth,
} from './swiggyOAuth.js';
import {
  callFoodTool,
  placeFoodOrderSafely,
  resetMcpSession,
  SwiggyAuthRequiredError,
  SwiggyMcpError,
} from './swiggyMcp.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_MODE = process.env.LOCAL_MODE === 'true';
const HOST = LOCAL_MODE ? '127.0.0.1' : '0.0.0.0';
const PORT = Number(process.env.PORT ?? '8787');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? 'https://shreyankkushwaha.github.io';
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? '';
const SESSION_SECRET = process.env.SESSION_SIGNING_SECRET ?? '';
const REDIRECT_URI =
  process.env.SWIGGY_OAUTH_REDIRECT_URI ||
  (LOCAL_MODE ? `http://localhost:${PORT}/api/swiggy/auth/callback` : '');
const PROD_AUTHORIZED = LOCAL_MODE || process.env.SWIGGY_PROD_AUTHORIZED === 'true';
const COOKIE_SECURE = LOCAL_MODE ? false : process.env.COOKIE_SECURE !== 'false';
const ALLOWED_USERS = new Set(
  (process.env.ALLOWED_TELEGRAM_USER_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    out[key] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown, origin?: string): void {
  if (origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

function requireSession(req: http.IncomingMessage): string | null {
  // LOCAL_MODE is strictly bound to 127.0.0.1 for single-user personal Termux/PC use.
  if (LOCAL_MODE) return 'local-personal-user';
  const cookies = parseCookies(req.headers.cookie);
  const session = verifySessionCookie(cookies.qb_session, SESSION_SECRET);
  return session?.tgId ?? null;
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const method = req.method ?? 'GET';

  if (method === 'OPTIONS') {
    if (origin === ALLOWED_ORIGIN) {
      res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    if (method === 'GET' && url.pathname === '/') {
      const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
      if (fs.existsSync(htmlPath)) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(fs.readFileSync(htmlPath, 'utf8'));
        return;
      }
    }

    if (url.pathname === '/health') {
      return sendJson(
        res,
        200,
        {
          ok: true,
          localMode: LOCAL_MODE,
          swiggyProdAuthorized: PROD_AUTHORIZED,
          botConfigured: Boolean(BOT_TOKEN),
        },
        origin
      );
    }

    // 1. Verify Telegram initData HMAC-SHA256 & mint HttpOnly session cookie
    if (method === 'POST' && url.pathname === '/api/auth/telegram/verify') {
      const body = await readJsonBody(req);
      const initData = String(body.initData ?? '');
      const user = verifyTelegramInitDataServer(initData, BOT_TOKEN, ALLOWED_USERS);
      if (!user) {
        return sendJson(
          res,
          401,
          { verified: false, error: 'Invalid Telegram initData signature.' },
          origin
        );
      }
      if (!user.allowlisted) {
        return sendJson(
          res,
          403,
          {
            verified: true,
            telegramUserId: user.id,
            allowlisted: false,
            error: 'Telegram account is not in ALLOWED_TELEGRAM_USER_IDS.',
          },
          origin
        );
      }
      const exp = Date.now() + 24 * 60 * 60 * 1000;
      const cookieVal = signSessionCookie({ tgId: user.id, exp }, SESSION_SECRET);
      const attrs = [
        `qb_session=${encodeURIComponent(cookieVal)}`,
        'HttpOnly',
        'Path=/',
        `SameSite=${COOKIE_SECURE ? 'None' : 'Lax'}`,
        ...(COOKIE_SECURE ? ['Secure'] : []),
        'Max-Age=86400',
      ];
      res.setHeader('Set-Cookie', attrs.join('; '));
      return sendJson(
        res,
        200,
        {
          verified: true,
          telegramUserId: user.id,
          allowlisted: true,
          sessionExpiresAt: new Date(exp).toISOString(),
        },
        origin
      );
    }

    // 2. OAuth callback (Swiggy redirects user here after Phone + OTP login)
    if (method === 'GET' && url.pathname === '/api/swiggy/auth/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (!code || !state) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'text/plain');
        res.end('Missing code or state from Swiggy OAuth callback.');
        return;
      }
      const authResult = await finishSwiggyOAuth(code, state);
      resetMcpSession(authResult.tgId);
      if (LOCAL_MODE) {
        res.statusCode = 302;
        res.setHeader('Location', '/');
        res.end();
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(
        '<!doctype html><body style="font-family:sans-serif;padding:32px;text-align:center"><h2>Swiggy Connected!</h2><p>You can close this window and return to Telegram QuickBite Mini App.</p></body>'
      );
      return;
    }

    // Protected routes require verified Telegram session (or LOCAL_MODE loopback)
    const tgId = requireSession(req);
    if (!tgId) {
      return sendJson(res, 401, { error: 'Verified Telegram session required.' }, origin);
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/session') {
      return sendJson(
        res,
        200,
        { ...getSwiggyConnectionStatus(tgId), swiggyProdAuthorized: PROD_AUTHORIZED },
        origin
      );
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/auth/start') {
      if (!PROD_AUTHORIZED || !REDIRECT_URI) {
        return sendJson(
          res,
          503,
          { error: 'Swiggy production OAuth redirect URI is not authorized/configured yet.' },
          origin
        );
      }
      const authorizeUrl = await startSwiggyOAuth(tgId, REDIRECT_URI);
      return sendJson(res, 200, { authorizeUrl }, origin);
    }

    if (method === 'POST' && url.pathname === '/api/swiggy/auth/logout') {
      resetMcpSession(tgId);
      await logoutSwiggy(tgId);
      return sendJson(res, 200, { ok: true }, origin);
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/addresses') {
      return sendJson(res, 200, await callFoodTool(tgId, 'get_addresses', {}), origin);
    }

    if (method === 'POST' && url.pathname === '/api/swiggy/addresses') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, await callFoodTool(tgId, 'create_address', body), origin);
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/restaurants') {
      const addressId = url.searchParams.get('addressId') ?? '';
      const query = url.searchParams.get('query') ?? '';
      return sendJson(
        res,
        200,
        await callFoodTool(tgId, 'search_restaurants', { addressId, query }),
        origin
      );
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/menu') {
      const addressId = url.searchParams.get('addressId') ?? '';
      const restaurantId = url.searchParams.get('restaurantId') ?? '';
      return sendJson(
        res,
        200,
        await callFoodTool(tgId, 'get_restaurant_menu', { addressId, restaurantId }),
        origin
      );
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/cart') {
      const addressId = url.searchParams.get('addressId') ?? '';
      const restaurantName = url.searchParams.get('restaurantName') ?? '';
      return sendJson(
        res,
        200,
        await callFoodTool(tgId, 'get_food_cart', { addressId, restaurantName }),
        origin
      );
    }

    if (method === 'POST' && url.pathname === '/api/swiggy/cart') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, await callFoodTool(tgId, 'update_food_cart', body), origin);
    }

    if (method === 'POST' && url.pathname === '/api/swiggy/cart/flush') {
      return sendJson(res, 200, await callFoodTool(tgId, 'flush_food_cart', {}), origin);
    }

    if (method === 'POST' && url.pathname === '/api/swiggy/orders/place') {
      const body = await readJsonBody(req);
      const paymentMethod = body.paymentMethod === 'UPI' ? 'UPI' : 'Cash';
      const result = await placeFoodOrderSafely(tgId, {
        addressId: String(body.addressId ?? ''),
        restaurantName: String(body.restaurantName ?? ''),
        paymentMethod,
      });
      return sendJson(res, 200, result, origin);
    }

    if (method === 'GET' && url.pathname === '/api/swiggy/orders') {
      return sendJson(res, 200, await callFoodTool(tgId, 'get_food_orders', {}), origin);
    }

    const trackMatch = url.pathname.match(/^\/api\/swiggy\/orders\/([^/]+)\/track$/);
    if (method === 'GET' && trackMatch) {
      return sendJson(
        res,
        200,
        await callFoodTool(tgId, 'track_food_order', { orderId: decodeURIComponent(trackMatch[1]) }),
        origin
      );
    }

    return sendJson(res, 404, { error: 'Route not found.' }, origin);
  } catch (err) {
    if (err instanceof SwiggyAuthRequiredError) {
      return sendJson(res, 401, { error: err.message, code: 'SWIGGY_AUTH_REQUIRED' }, origin);
    }
    if (err instanceof SwiggyMcpError) {
      return sendJson(res, err.status, { error: err.message, rpcCode: err.rpcCode }, origin);
    }
    return sendJson(
      res,
      500,
      { error: err instanceof Error ? err.message : 'Internal server error' },
      origin
    );
  }
});

server.listen(PORT, HOST, () => {
  console.log(
    `QuickBite Swiggy MCP server listening on http://${HOST}:${PORT} (${
      LOCAL_MODE ? 'LOCAL_MODE personal' : 'production API'
    })`
  );
});
