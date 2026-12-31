import { env, isProductionBackendConfigured } from '../config/env';

/**
 * Real Backend API Client for Live Swiggy MCP Orders.
 * Connects ONLY to your trusted HTTPS backend (`VITE_BACKEND_BASE_URL`) using
 * HttpOnly session cookies — never sends tokens from localStorage and never
 * calls mcp.swiggy.com directly from the browser.
 */

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isProductionBackendConfigured) {
    throw new Error('Live Swiggy backend is not configured yet.');
  }
  const res = await fetch(`${env.backendBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(body.error ?? `Request failed (HTTP ${res.status})`);
  }
  return body;
}

export const liveSwiggyApi = {
  isConfigured: () => isProductionBackendConfigured,

  getSession: () =>
    requestJson<{ connected: boolean; expiresAtMs?: number; swiggyProdAuthorized: boolean }>(
      '/api/swiggy/session'
    ),

  startOAuth: () => requestJson<{ authorizeUrl: string }>('/api/swiggy/auth/start'),

  logout: () => requestJson<{ ok: boolean }>('/api/swiggy/auth/logout', { method: 'POST' }),

  getAddresses: () => requestJson<unknown>('/api/swiggy/addresses'),

  createAddress: (payload: Record<string, unknown>) =>
    requestJson<unknown>('/api/swiggy/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchRestaurants: (addressId: string, query: string) =>
    requestJson<unknown>(
      `/api/swiggy/restaurants?addressId=${encodeURIComponent(addressId)}&query=${encodeURIComponent(query)}`
    ),

  getMenu: (addressId: string, restaurantId: string) =>
    requestJson<unknown>(
      `/api/swiggy/menu?addressId=${encodeURIComponent(addressId)}&restaurantId=${encodeURIComponent(restaurantId)}`
    ),

  getCart: (addressId: string, restaurantName: string) =>
    requestJson<unknown>(
      `/api/swiggy/cart?addressId=${encodeURIComponent(addressId)}&restaurantName=${encodeURIComponent(restaurantName)}`
    ),

  updateCart: (payload: Record<string, unknown>) =>
    requestJson<unknown>('/api/swiggy/cart', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  placeOrder: (payload: { addressId: string; restaurantName: string; paymentMethod: 'Cash' | 'UPI' }) =>
    requestJson<unknown>('/api/swiggy/orders/place', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: () => requestJson<unknown>('/api/swiggy/orders'),

  trackOrder: (orderId: string) =>
    requestJson<unknown>(`/api/swiggy/orders/${encodeURIComponent(orderId)}/track`),
};
