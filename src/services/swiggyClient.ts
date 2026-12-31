import { isProductionBackendConfigured } from '../config/env';
import type {
  BillBreakdown,
  CartItem,
  DeliveryAddress,
  OrderRecord,
  PaymentMethodId,
  PaymentOption,
  ProductionRequirement,
  Restaurant,
} from '../types';
import {
  SAMPLE_ADDRESSES,
  SAMPLE_RESTAURANTS,
} from '../data/sampleData';

/**
 * OFFICIAL SWIGGY MCP FOOD TOOL CATALOG (verified via mcp.swiggy.com/builders)
 * ----------------------------------------------------------------------------
 * Endpoint: POST https://mcp.swiggy.com/food (Streamable HTTP, stateless JSON-RPC 2.0)
 * Auth: OAuth 2.1 + PKCE (S256), Dynamic Client Registration, Bearer JWT.
 *
 * All 20 official Swiggy Food MCP tool names are documented here strictly as
 * reference metadata. The frontend NEVER calls mcp.swiggy.com directly because:
 *   1. Swiggy tokens/refresh tokens must remain server-side.
 *   2. Production requires invite-based redirect URI allowlisting & static IP info.
 *   3. Browser CORS & Telegram WebView OAuth redirect restrictions apply.
 */
export const SWIGGY_FOOD_MCP_TOOLS = [
  'get_addresses',
  'create_address',
  'delete_address',
  'search_restaurants',
  'search_menu',
  'get_restaurant_menu',
  'get_food_cart',
  'update_food_cart',
  'flush_food_cart',
  'fetch_food_coupons',
  'apply_food_coupon',
  'get_payment_options',
  'place_food_order',
  'check_payment_status',
  'confirm_order',
  'get_food_orders',
  'get_food_order_details',
  'get_food_delivery_status',
  'track_food_order',
  'report_error',
] as const;

export const PRODUCTION_REQUIREMENTS: ProductionRequirement[] = [
  {
    id: 'swiggy-approval',
    title: 'Swiggy Builders Club production approval',
    detail:
      'Prototyping works on http://localhost without approval, but live hosted HTTPS redirect URIs require invite-based review at mcp.swiggy.com/builders/access/ with a demo video and 48h+ green staging run.',
    status: 'requires_approval',
  },
  {
    id: 'static-ip',
    title: 'Static egress IP requirement',
    detail:
      'Swiggy’s production application form (input #05) requests static IP ranges or gateway IP(s). Firebase Spark Hosting has no backend or static egress IP; paid NAT/VPS infrastructure conflicts with ₹0.',
    status: 'blocked_budget',
  },
  {
    id: 'backend-oauth',
    title: 'Trusted backend for OAuth 2.1 tokens & Telegram auth',
    detail:
      'TELEGRAM_BOT_TOKEN (for initData HMAC-SHA256 verification) and Swiggy OAuth access/refresh tokens cannot live in frontend JS or client-readable Firestore. A server-side proxy is mandatory.',
    status: 'blocked_budget',
  },
  {
    id: 'webview-cors',
    title: 'CORS & Telegram WebView OAuth redirect compatibility',
    detail:
      'Swiggy MCP does not document arbitrary browser CORS access. Phone + OTP OAuth redirects need an exact-match HTTPS allowlisted callback URL handled outside the embedded WebView sandbox.',
    status: 'requires_backend',
  },
  {
    id: 'frontend-ready',
    title: 'Mobile-first Telegram Mini App frontend',
    detail:
      'All 5 screens (Home, Restaurant Details, Cart, Checkout, Orders), Telegram WebApp SDK hooks, and Firebase Spark Hosting configs are built and ready.',
    status: 'ready',
  },
];

export interface FoodOrderingAdapter {
  readonly isSampleData: boolean;
  listAddresses(): Promise<DeliveryAddress[]>;
  listRestaurants(): Promise<Restaurant[]>;
  getBillBreakdown(items: CartItem[]): BillBreakdown;
  getPaymentOptions(): PaymentOption[];
  placeOrder(params: {
    items: CartItem[];
    restaurantId: string;
    restaurantName: string;
    restaurantImage: string;
    address: DeliveryAddress;
    paymentMethod: PaymentMethodId;
  }): Promise<OrderRecord>;
}

/**
 * Development Mode Adapter
 * Strictly uses local sample fixtures. Never contacts Swiggy or claims real orders.
 */
export const devFoodAdapter: FoodOrderingAdapter = {
  isSampleData: true,

  async listAddresses() {
    return SAMPLE_ADDRESSES;
  },

  async listRestaurants() {
    return SAMPLE_RESTAURANTS;
  },

  getBillBreakdown(items: CartItem[]): BillBreakdown {
    const itemTotal = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
    // Do NOT fabricate Swiggy delivery fees, platform fees, or GST in Dev Mode.
    return {
      itemTotal,
      deliveryFee: null,
      platformFee: null,
      taxes: null,
      toPay: itemTotal,
      note: 'Development preview shows item subtotal only. Live delivery fee, platform fee, taxes, and coupons require authorized Swiggy cart data (get_food_cart).',
    };
  },

  getPaymentOptions(): PaymentOption[] {
    return [
      {
        id: 'cod',
        label: 'Cash on Delivery (Sample preview)',
        description: 'Simulates a local dev order record only — no real order or cash charge.',
        available: true,
        isSample: true,
      },
      {
        id: 'upi',
        label: 'UPI Payment (Unavailable in Dev Mode)',
        description: 'Requires live Swiggy MCP place_food_order → check_payment_status → confirm_order flow.',
        available: false,
        isSample: true,
      },
    ];
  },

  async placeOrder({ items, restaurantId, restaurantName, restaurantImage, address, paymentMethod }) {
    const itemTotal = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
    const shortCode = Math.floor(1000 + Math.random() * 9000);
    return {
      id: `SAMPLE-DEV-${shortCode}`,
      restaurantId,
      restaurantName,
      restaurantImage,
      items: items.map((entry) => ({
        name: entry.item.name,
        quantity: entry.quantity,
        price: entry.item.price,
        isVeg: entry.item.isVeg,
      })),
      itemTotal,
      toPay: itemTotal,
      addressLabel: address.label,
      addressLine: `${address.addressLine}, ${address.area}`,
      paymentMethod,
      status: 'SAMPLE_PLACED',
      statusLabel: 'Simulated dev order (NOT sent to Swiggy)',
      createdAt: new Date().toISOString(),
      isSample: true,
      note: 'Stored locally in your browser for UI testing only. No payment was taken and no restaurant received this order.',
    };
  },
};

export function canActivateProductionMode(): boolean {
  return isProductionBackendConfigured;
}

export function getProductionBlockReason(): string {
  return 'Production ordering is disabled because authorized Swiggy MCP production access and a trusted server-side backend (with static IP and secret storage) are not configured under the ₹0 Firebase Spark budget.';
}
