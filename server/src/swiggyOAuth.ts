import crypto from 'node:crypto';

/**
 * Official Swiggy Builders Club OAuth 2.1 + PKCE (S256) flow.
 * Verified endpoints (https://mcp.swiggy.com/builders/docs/start/authenticate/):
 *   - POST /auth/register   (Dynamic Client Registration, RFC 7591)
 *   - GET  /auth/authorize  (Phone + OTP consent UI in browser)
 *   - POST /auth/token      (authorization_code & refresh_token exchange)
 *   - POST /auth/logout     (revoke session)
 *
 * SECURITY:
 * All access_token / refresh_token values stay ONLY on the server in encrypted
 * or in-memory storage — never returned to browser JS, localStorage, or Firestore.
 */

export interface SwiggyTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresAtMs: number;
  scope?: string;
}

interface PendingPkceState {
  tgId: string;
  codeVerifier: string;
  clientId: string;
  redirectUri: string;
  createdAtMs: number;
}

const pendingStates = new Map<string, PendingPkceState>();
const userTokens = new Map<string, SwiggyTokenSet>();
let cachedClientId: string | null = null;

function baseUrl(): string {
  return (process.env.SWIGGY_MCP_BASE_URL ?? 'https://mcp.swiggy.com').replace(/\/+$/, '');
}

async function ensureDynamicClient(redirectUri: string): Promise<string> {
  if (cachedClientId) return cachedClientId;
  const res = await fetch(`${baseUrl()}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'QuickBite Personal Telegram Mini App',
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    }),
  });
  if (!res.ok) {
    throw new Error(`Swiggy DCR failed (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { client_id?: string };
  if (!data.client_id) {
    throw new Error('Swiggy DCR response missing client_id');
  }
  cachedClientId = data.client_id;
  return cachedClientId;
}

export async function startSwiggyOAuth(tgId: string, redirectUri: string): Promise<string> {
  const clientId = await ensureDynamicClient(redirectUri);
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('base64url');

  // Cleanup expired PKCE states (> 10 min)
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (now - v.createdAtMs > 10 * 60 * 1000) pendingStates.delete(k);
  }

  pendingStates.set(state, {
    tgId,
    codeVerifier,
    clientId,
    redirectUri,
    createdAtMs: now,
  });

  const url = new URL(`${baseUrl()}/auth/authorize`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);
  url.searchParams.set('scope', 'mcp:tools');
  return url.toString();
}

export async function finishSwiggyOAuth(
  code: string,
  state: string
): Promise<{ tgId: string; expiresAtMs: number }> {
  const pending = pendingStates.get(state);
  pendingStates.delete(state);
  if (!pending) {
    throw new Error('Invalid or expired OAuth state parameter.');
  }

  const res = await fetch(`${baseUrl()}/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code,
      code_verifier: pending.codeVerifier,
      redirect_uri: pending.redirectUri,
    }),
  });

  if (!res.ok) {
    throw new Error(`Swiggy token exchange failed (HTTP ${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
  };

  const expiresAtMs = Date.now() + (data.expires_in ?? 432000) * 1000;
  userTokens.set(pending.tgId, {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAtMs,
    scope: data.scope,
  });

  return { tgId: pending.tgId, expiresAtMs };
}

export async function getValidSwiggyAccessToken(tgId: string): Promise<string | null> {
  const current = userTokens.get(tgId);
  if (!current) return null;

  // Proactively refresh if <= 60s left
  if (current.expiresAtMs - Date.now() <= 60_000) {
    if (!current.refreshToken) {
      userTokens.delete(tgId);
      return null;
    }
    const res = await fetch(`${baseUrl()}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: current.refreshToken,
      }),
    });
    if (!res.ok) {
      userTokens.delete(tgId);
      return null;
    }
    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };
    const next: SwiggyTokenSet = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? current.refreshToken,
      expiresAtMs: Date.now() + (data.expires_in ?? 2592000) * 1000,
      scope: current.scope,
    };
    userTokens.set(tgId, next);
    return next.accessToken;
  }

  return current.accessToken;
}

export function getSwiggyConnectionStatus(tgId: string): {
  connected: boolean;
  expiresAtMs?: number;
} {
  const token = userTokens.get(tgId);
  if (!token) return { connected: false };
  return { connected: true, expiresAtMs: token.expiresAtMs };
}

export async function logoutSwiggy(tgId: string): Promise<void> {
  const token = userTokens.get(tgId);
  userTokens.delete(tgId);
  if (!token) return;
  try {
    await fetch(`${baseUrl()}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.accessToken}` },
    });
  } catch {
    // Best-effort remote revoke
  }
}
