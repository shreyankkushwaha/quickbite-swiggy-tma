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
const MCP_PROTOCOL_VERSION = '2025-03-26';

const initializedUsers = new Set<string>();

export function resetMcpSession(tgId: string): void {
  initializedUsers.delete(tgId);
}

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

function formatUpstreamError(status: number, body: string, contentType: string): string {
  const isHtml = contentType.includes('html') || /^\s*<!doctype|^\s*<html/i.test(body);
  if (isHtml) {
    if (status === 403) {
      return 'Swiggy returned HTTP 403 (edge/WAF blocked this request). Close the Swiggy mobile app, wait 15 seconds, check your internet/VPN, or try Re-login.';
    }
    return `Swiggy returned HTTP ${status} HTML error page (temporary glitch). Try again in a moment.`;
  }
  return `Swiggy MCP HTTP ${status}: ${body.slice(0, 300)}`;
}

async function postMcp(
  token: string,
  payload: Record<string, unknown>,
  label: string
): Promise<{ status: number; text: string; contentType: string; json: JsonRpcResponse | null }> {
  const url = foodEndpoint();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': MCP_PROTOCOL_VERSION,
      'User-Agent': 'QuickBite-MCP-Client/1.0 (Node; StreamableHTTP)',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const contentType = res.headers.get('content-type') ?? '';
  const text = await res.text();
  if (!res.ok) {
    console.error(
      `[Swiggy MCP] ${label} -> HTTP ${res.status} | content-type=${contentType} | server=${res.headers.get('server') ?? 'n/a'} | x-cache=${res.headers.get('x-cache') ?? 'n/a'}`
    );
  }

  let json: JsonRpcResponse | null = null;
  if (contentType.includes('event-stream')) {
    const dataLine = text.split('\n').find((line) => line.startsWith('data:'));
    if (dataLine) {
      try {
        json = JSON.parse(dataLine.slice(5).trim()) as JsonRpcResponse;
      } catch {
        json = null;
      }
    }
  } else if (text.trim().startsWith('{')) {
    try {
      json = JSON.parse(text) as JsonRpcResponse;
    } catch {
      json = null;
    }
  }

  return { status: res.status, text, contentType, json };
}

async function ensureInitialized(tgId: string, token: string): Promise<void> {
  if (initializedUsers.has(tgId)) return;

  const init = await postMcp(
    token,
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'quickbite-personal', version: '1.0.0' },
      },
    },
    'initialize'
  );

  if (init.status === 401 || init.status === 419) {
    initializedUsers.delete(tgId);
    throw new SwiggyAuthRequiredError('Swiggy session expired. Please reconnect via Phone + OTP.');
  }
  if (init.status >= 400) {
    throw new SwiggyMcpError(
      formatUpstreamError(init.status, init.text, init.contentType),
      init.status
    );
  }

  // Send notifications/initialized (best-effort)
  try {
    await postMcp(
      token,
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      'notifications/initialized'
    );
  } catch {
    // Non-fatal on stateless JSON mode
  }

  initializedUsers.add(tgId);
}

export async function callFoodTool<T = unknown>(
  tgId: string,
  name: string,
  args: Record<string, unknown> = {}
): Promise<T> {
  const token = await getValidSwiggyAccessToken(tgId);
  if (!token) {
    initializedUsers.delete(tgId);
    throw new SwiggyAuthRequiredError();
  }

  await ensureInitialized(tgId, token);

  const res = await postMcp(
    token,
    {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name, arguments: args },
    },
    `tools/call:${name}`
  );

  if (res.status === 401 || res.status === 419) {
    initializedUsers.delete(tgId);
    throw new SwiggyAuthRequiredError('Swiggy session expired. Please reconnect via Phone + OTP.');
  }
  if (res.status >= 400) {
    throw new SwiggyMcpError(
      formatUpstreamError(res.status, res.text, res.contentType),
      res.status
    );
  }

  const rpc = res.json;
  if (!rpc) {
    throw new SwiggyMcpError(
      `Unexpected non-JSON response from Swiggy MCP (${res.contentType || 'unknown'}).`,
      502
    );
  }

  if (rpc.error) {
    if (rpc.error.code === -32001) {
      initializedUsers.delete(tgId);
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
