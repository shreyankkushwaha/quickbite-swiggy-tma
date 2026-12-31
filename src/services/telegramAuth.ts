import { env } from '../config/env';
import type { AuthVerificationState } from '../types';

/**
 * SECURE TELEGRAM `initData` VALIDATION INTERFACE
 * -----------------------------------------------
 * This file defines the strict client-to-server contract for authenticating a
 * Telegram Mini App user WITHOUT trusting `initDataUnsafe` and WITHOUT using
 * Google Login or Firebase Authentication.
 *
 * Server-side verification algorithm (must run on a trusted HTTPS backend that
 * holds TELEGRAM_BOT_TOKEN as a server-only secret — NEVER in frontend code):
 *
 *   1. Parse raw `initData` query string and extract `hash`.
 *   2. Remove `hash`, sort remaining `key=value` pairs alphabetically by key,
 *      and join with `\n` to build `data_check_string`.
 *   3. Compute `secret_key = HMAC_SHA256(key = "WebAppData", data = TELEGRAM_BOT_TOKEN)`.
 *   4. Compute `computed_hash = HEX(HMAC_SHA256(key = secret_key, data = data_check_string))`.
 *   5. Compare `computed_hash` and `hash` using a constant-time comparison.
 *   6. Verify `auth_date` is recent (e.g. <= 300s old) to block replay attacks.
 *   7. Check parsed `user.id` against a server-side allowlist (personal/invited friends).
 *   8. Issue a short-lived HttpOnly session cookie or signed JWT scoped to that user.
 *
 * Under the current ₹0 Firebase Spark constraint, there is no backend server
 * deployed, so this verification returns `status: 'unconfigured'`.
 */

export interface VerifyTelegramInitDataRequest {
  /** Raw unmodified `window.Telegram.WebApp.initData` query string. */
  initData: string;
}

export interface VerifyTelegramInitDataResponse {
  verified: boolean;
  telegramUserId?: string;
  allowlisted?: boolean;
  sessionExpiresAt?: string;
  error?: string;
}

export async function verifyTelegramInitData(
  rawInitData: string
): Promise<AuthVerificationState> {
  if (!env.backendBaseUrl || !env.backendBaseUrl.startsWith('https://')) {
    return {
      status: 'unconfigured',
      message:
        'Server-side initData verification is not active. Firebase Spark (₹0) has no backend to hold TELEGRAM_BOT_TOKEN securely.',
    };
  }

  if (!rawInitData) {
    return {
      status: 'rejected',
      message: 'No signed initData string was provided by Telegram WebApp.',
    };
  }

  try {
    const response = await fetch(`${env.backendBaseUrl}/api/auth/telegram/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ initData: rawInitData } satisfies VerifyTelegramInitDataRequest),
    });

    if (!response.ok) {
      return {
        status: 'rejected',
        message: `Backend rejected Telegram initData verification (HTTP ${response.status}).`,
      };
    }

    const data = (await response.json()) as VerifyTelegramInitDataResponse;
    if (!data.verified || !data.telegramUserId) {
      return {
        status: 'rejected',
        message: data.error ?? 'Telegram signature could not be verified.',
      };
    }

    if (data.allowlisted === false) {
      return {
        status: 'rejected',
        message: 'This Telegram account is not on the private allowlist.',
      };
    }

    return {
      status: 'verified',
      message: 'Verified by backend HMAC-SHA256 check.',
      verifiedUserId: data.telegramUserId,
    };
  } catch {
    return {
      status: 'error',
      message: 'Could not reach the configured verification backend.',
    };
  }
}
