import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Lock,
  MapPin,
  Phone,
  ServerOff,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import {
  getProductionBlockReason,
  PRODUCTION_REQUIREMENTS,
  SWIGGY_FOOD_MCP_TOOLS,
} from '../services/swiggyClient';
import { liveSwiggyApi } from '../services/liveSwiggyApi';
import { openExternalLink } from '../services/telegram';
import { useApp } from '../state/AppContext';

export function ProductionGateScreen() {
  const { setMode, showToast } = useApp();
  const [connecting, setConnecting] = useState(false);
  const backendLive = liveSwiggyApi.isConfigured();

  const handleConnectSwiggy = async () => {
    setConnecting(true);
    try {
      const { authorizeUrl } = await liveSwiggyApi.startOAuth();
      openExternalLink(authorizeUrl);
      showToast('Opening Swiggy Phone + OTP login...');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not start Swiggy login.');
    } finally {
      setConnecting(false);
    }
  };

  const badge = (status: (typeof PRODUCTION_REQUIREMENTS)[number]['status']) => {
    switch (status) {
      case 'ready':
        return { label: 'Ready', cls: 'bg-[#F0FDF4] text-[#15803D]', Icon: CheckCircle2 };
      case 'blocked_budget':
        return { label: 'Blocked by ₹0', cls: 'bg-[#FEF2F2] text-[#B91C1C]', Icon: ServerOff };
      case 'requires_approval':
        return { label: 'Swiggy approval', cls: 'bg-[#FFFBEB] text-[#92400E]', Icon: ShieldAlert };
      case 'requires_backend':
        return { label: 'Backend needed', cls: 'bg-[#F3F4F6] text-[#374151]', Icon: Lock };
    }
  };

  return (
    <div className="space-y-4 px-4 py-5 pb-12">
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
        <div className="flex items-center gap-2 text-[#991B1B]">
          <Lock className="h-5 w-5 shrink-0" />
          <h1 className="text-[18px] font-extrabold tracking-[-0.02em]">
            {backendLive ? 'Connect Swiggy Account' : 'Real Ordering Setup'}
          </h1>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-[#7F1D1D]">
          {backendLive
            ? 'Your backend is configured. Sign in with your Swiggy Phone + OTP via OAuth 2.1 + PKCE to load real addresses and place real orders (₹1000 v1 cap).'
            : getProductionBlockReason()}
        </p>

        {backendLive && (
          <button
            type="button"
            disabled={connecting}
            onClick={handleConnectSwiggy}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-[13.5px] font-bold text-white"
          >
            <Phone className="h-4 w-4" />
            {connecting ? 'Starting OAuth...' : 'Login with Swiggy (Phone + OTP)'}
          </button>
        )}
      </div>

      {/* Exact 3-Step Real Order Flow */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
        <h2 className="text-[15px] font-extrabold text-[var(--text-primary)]">
          How real Swiggy ordering works
        </h2>
        <ol className="mt-3 space-y-3 text-[12.5px] text-[var(--text-secondary)]">
          <li className="flex items-start gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <Phone className="h-3.5 w-3.5" />
            </span>
            <div>
              <strong className="text-[var(--text-primary)]">1. Swiggy Login (Phone + OTP)</strong>
              <p className="mt-0.5 leading-snug">
                OAuth 2.1 + PKCE opens Swiggy&apos;s official consent page. Tokens stay on the
                backend server (<code className="rounded bg-black/5 px-1">server/src/swiggyOAuth.ts</code>) — never in your browser.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <div>
              <strong className="text-[var(--text-primary)]">2. Real Saved Address</strong>
              <p className="mt-0.5 leading-snug">
                Calls <code className="rounded bg-black/5 px-1">get_addresses</code> (or{' '}
                <code className="rounded bg-black/5 px-1">create_address</code>) so Swiggy returns
                your real open restaurants &amp; live menu prices.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <ShoppingBag className="h-3.5 w-3.5" />
            </span>
            <div>
              <strong className="text-[var(--text-primary)]">3. Place Real Order &amp; Track</strong>
              <p className="mt-0.5 leading-snug">
                Calls <code className="rounded bg-black/5 px-1">update_food_cart</code> →{' '}
                <code className="rounded bg-black/5 px-1">get_food_cart</code> (checks{' '}
                <strong>₹1000 v1 cap</strong>) → <code className="rounded bg-black/5 px-1">place_food_order</code>{' '}
                (<code className="rounded bg-black/5 px-1">Cash</code> COD or UPI) →{' '}
                <code className="rounded bg-black/5 px-1">track_food_order</code>.
              </p>
            </div>
          </li>
        </ol>
      </section>

      {/* Verified Prerequisites */}
      <section className="space-y-2.5">
        <h2 className="text-[15px] font-extrabold text-[var(--text-primary)]">
          Verified launch requirements
        </h2>
        {PRODUCTION_REQUIREMENTS.map((req) => {
          const b = badge(req.status);
          const Icon = b.Icon;
          return (
            <div
              key={req.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[13.5px] font-bold text-[var(--text-primary)]">{req.title}</h3>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${b.cls}`}
                >
                  <Icon className="h-3 w-3" />
                  {b.label}
                </span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                {req.detail}
              </p>
            </div>
          );
        })}
      </section>

      {/* Official Tool Reference */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
        <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
          Official Swiggy Food MCP Tools (20)
        </h2>
        <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
          Backend adapter built in <code className="rounded bg-black/5 px-1">server/</code> for{' '}
          <code className="rounded bg-black/5 px-1">POST https://mcp.swiggy.com/food</code>:
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SWIGGY_FOOD_MCP_TOOLS.map((tool) => (
            <code
              key={tool}
              className="rounded-md bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
            >
              {tool}
            </code>
          ))}
        </div>
      </section>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={() => openExternalLink('https://www.swiggy.com/')}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white py-3 text-[13.5px] font-bold text-[var(--text-primary)]"
        >
          Order real food now on Swiggy.com
          <ExternalLink className="h-4 w-4 text-[var(--accent)]" />
        </button>

        <button
          type="button"
          onClick={() => openExternalLink('https://mcp.swiggy.com/builders/access/')}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white py-3 text-[13.5px] font-bold text-[var(--text-primary)]"
        >
          Apply for Swiggy Builders Club Access
          <ExternalLink className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setMode('development')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-[14px] font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Development Mode
        </button>
      </div>
    </div>
  );
}
