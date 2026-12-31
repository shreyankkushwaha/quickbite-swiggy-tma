import type { AppMode } from '../types';

/**
 * Public frontend environment configuration.
 *
 * SECURITY RULE:
 * Never place Telegram bot tokens, Swiggy access/refresh tokens, OAuth client
 * secrets, or service account keys in any VITE_* variable — Vite bundles all
 * VITE_* values into public browser JavaScript.
 */
export const env = {
  appMode: (import.meta.env.VITE_APP_MODE === 'production' ? 'production' : 'development') as AppMode,
  /** Optional future HTTPS backend URL that verifies Telegram initData & proxies Swiggy MCP. */
  backendBaseUrl: (import.meta.env.VITE_BACKEND_BASE_URL ?? '').trim().replace(/\/+$/, ''),
  /** Must remain false unless authorized Swiggy production access + backend are live. */
  swiggyProductionAuthorized: import.meta.env.VITE_SWIGGY_PROD_AUTHORIZED === 'true',
  /** Optional public Firebase client config (Spark plan only; Firestore stays disabled by default). */
  firebaseProjectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  enableFirestoreSync: import.meta.env.VITE_ENABLE_FIRESTORE === 'true',
} as const;

export const isProductionBackendConfigured =
  env.swiggyProductionAuthorized && env.backendBaseUrl.startsWith('https://');
