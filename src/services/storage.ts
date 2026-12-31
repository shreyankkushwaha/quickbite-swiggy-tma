import type { CartItem, DeliveryAddress, OrderRecord } from '../types';

/**
 * Local storage persistence for Development Mode UI state ONLY.
 *
 * SECURITY RULE:
 * Never store Swiggy access tokens, refresh tokens, Telegram bot tokens, or
 * session credentials in localStorage.
 */
const KEYS = {
  cart: 'qb_dev_cart_v1',
  addresses: 'qb_dev_addresses_v1',
  selectedAddressId: 'qb_dev_selected_addr_v1',
  orders: 'qb_dev_orders_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors inside restricted WebViews
  }
}

export const devStorage = {
  loadCart: (): CartItem[] => readJson<CartItem[]>(KEYS.cart, []),
  saveCart: (cart: CartItem[]) => writeJson(KEYS.cart, cart),

  loadAddresses: (fallback: DeliveryAddress[]): DeliveryAddress[] =>
    readJson<DeliveryAddress[]>(KEYS.addresses, fallback),
  saveAddresses: (addresses: DeliveryAddress[]) => writeJson(KEYS.addresses, addresses),

  loadSelectedAddressId: (fallback: string): string =>
    readJson<string>(KEYS.selectedAddressId, fallback),
  saveSelectedAddressId: (id: string) => writeJson(KEYS.selectedAddressId, id),

  loadOrders: (fallback: OrderRecord[]): OrderRecord[] =>
    readJson<OrderRecord[]>(KEYS.orders, fallback),
  saveOrders: (orders: OrderRecord[]) => writeJson(KEYS.orders, orders),
};
