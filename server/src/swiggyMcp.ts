import { getValidSwiggyAccessToken } from './swiggyOAuth.js';

/**
 * Official Swiggy Food MCP Streamable HTTP client (stateless JSON-RPC 2.0).
 * Verified endpoint: POST https://mcp.swiggy.com/food
 * Canonical recipe:  https://mcp.swiggy.com/builders/docs/build/recipes/order-food/
 *
 * NOTE: Builders Club v1 enforces a hard ₹1000 cart cap on Food orders,
 * and `place_food_order` is NOT idempotent — on 5xx errors callers MUST check
 * `get_food_orders` before retrying.
 */

export const BUILDERS_CLUB_MAX_CART_INR = 1000;

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: {
    structuredContent?: unknown;
    content?: { type: string; text?: string }[];
    isError?: boolean;
  };
  error?: {
    code: number;
    message: string;
  };
}

export class SwiggyAuthRequiredError extends Error {
  constructor(message = 'Swiggy login required. Please connect via Phone + OTP.') {
    super(message);
    this.name = 'SwiggyAuthRequiredError';
  }
}

export class SwiggyMcpError extends Error {
  constructor(
    message: string,
    public readonly status = 500,
    public readonly rpcCode?: number
  ) {
    super(message);
    this.name = 'SwiggyMcpError';
  }
}

function foodEndpoint(): string {
  const base = (process.env.SWIGGY_MCP_BASE_URL ?? 'https://mcp.swiggy.com').replace(/\/+$/, '');
  return `${base}/food`;
}

export async function callFoodTool<T = unknown>(
  tgId: string,
  name: string,
  args: Record<string, unknown> = {}
): Promise<T> {
  const token = await getValidSwiggyAccessToken(tgId);
  if (!token) {
    throw new SwiggyAuthRequiredError();
  }

  const res = await fetch(foodEndpoint(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  });

  if (res.status === 401 || res.status === 419) {
    throw new SwiggyAuthRequiredError('Swiggy session expired. Please reconnect via Phone + OTP.');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new SwiggyMcpError(`Swiggy MCP HTTP ${res.status}: ${text}`, res.status);
  }

  const rpc = (await res.json()) as JsonRpcResponse;
  if (rpc.error) {
    if (rpc.error.code === -32001) {
      throw new SwiggyAuthRequiredError(rpc.error.message);
    }
    throw new SwiggyMcpError(rpc.error.message, 502, rpc.error.code);
  }

  if (rpc.result?.isError) {
    const msg = rpc.result.content?.[0]?.text ?? `Swiggy tool ${name} returned an error.`;
    throw new SwiggyMcpError(msg, 400);
  }

  if (rpc.result?.structuredContent !== undefined) {
    return rpc.result.structuredContent as T;
  }

  const fallbackText = rpc.result?.content?.[0]?.text;
  if (fallbackText) {
    try {
      return JSON.parse(fallbackText) as T;
    } catch {
      return fallbackText as unknown as T;
    }
  }
  return {} as T;
}

/** Canonical Step 6 guard: fetch live cart & enforce ₹1000 cap before place_food_order. */
export async function placeFoodOrderSafely(
  tgId: string,
  params: {
    addressId: string;
    restaurantName: string;
    paymentMethod: 'Cash' | 'UPI';
  }
): Promise<unknown> {
  const cart = await callFoodTool<{ data?: { pricing?: { to_pay?: number } } }>(
    tgId,
    'get_food_cart',
    {
      addressId: params.addressId,
      restaurantName: params.restaurantName,
    }
  );

  const toPay = cart?.data?.pricing?.to_pay;
  if (typeof toPay === 'number' && toPay > BUILDERS_CLUB_MAX_CART_INR) {
    throw new SwiggyMcpError(
      `Cart total ₹${toPay} exceeds Swiggy Builders Club v1 cap of ₹${BUILDERS_CLUB_MAX_CART_INR}. Please remove items.`,
      400
    );
  }

  // Note: place_food_order is NOT idempotent. Do not auto-retry on 5xx;
  // instruct caller to inspect get_food_orders first.
  return callFoodTool(tgId, 'place_food_order', {
    addressId: params.addressId,
    paymentMethod: params.paymentMethod,
  });
}
