import crypto from 'node:crypto';

export interface VerifiedTelegramUser {
  id: string;
  firstName: string;
  username?: string;
  authDate: number;
  allowlisted: boolean;
}

/**
 * Official Telegram Mini App `initData` HMAC-SHA256 server-side verification.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 *
 * NEVER rely on `initDataUnsafe` on the frontend for identity or access control.
 */
export function verifyTelegramInitDataServer(
  rawInitData: string,
  botToken: string,
  allowedUserIds: Set<string>,
  maxAgeSeconds = 300
): VerifiedTelegramUser | null {
  if (!rawInitData || !botToken) return null;

  const params = new URLSearchParams(rawInitData);
  const hash = params.get('hash');
  if (!hash) return null;

  params.delete('hash');
  const pairs: string[] = [];
  for (const [k, v] of Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b))) {
    pairs.push(`${k}=${v}`);
  }
  const dataCheckString = pairs.join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const a = Buffer.from(computedHash, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  const authDate = Number(params.get('auth_date') ?? '0');
  const nowSec = Math.floor(Date.now() / 1000);
  if (!authDate || Math.abs(nowSec - authDate) > maxAgeSeconds) {
    return null;
  }

  const userRaw = params.get('user');
  if (!userRaw) return null;

  try {
    const user = JSON.parse(userRaw) as {
      id?: number | string;
      first_name?: string;
      username?: string;
    };
    if (user.id === undefined || user.id === null) return null;
    const id = String(user.id);
    const allowlisted = allowedUserIds.size === 0 ? false : allowedUserIds.has(id);
    return {
      id,
      firstName: user.first_name ?? 'User',
      username: user.username,
      authDate,
      allowlisted,
    };
  } catch {
    return null;
  }
}

export function signSessionCookie(payload: { tgId: string; exp: number }, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionCookie(
  token: string | undefined,
  secret: string
): { tgId: string; exp: number } | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      tgId?: string;
      exp?: number;
    };
    if (!parsed.tgId || !parsed.exp || parsed.exp < Date.now()) return null;
    return { tgId: parsed.tgId, exp: parsed.exp };
  } catch {
    return null;
  }
}
