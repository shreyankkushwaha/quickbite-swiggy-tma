import { Lock, ShieldCheck, ShieldOff, Smartphone, X } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function ModeStatusSheet() {
  const { mode, setMode, telegram, authState, isModeSheetOpen, setModeSheetOpen } = useApp();

  if (!isModeSheetOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Mode and integration status"
      onClick={() => setModeSheetOpen(false)}
    >
      <div
        className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
              Environment &amp; Mode
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Transparent separation between sample dev preview and live Swiggy ordering
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModeSheetOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            aria-label="Close status sheet"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode('development')}
            className={`rounded-2xl border p-3.5 text-left transition-colors ${
              mode === 'development'
                ? 'border-[#D97706] bg-[#FFF8EB]'
                : 'border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]'
            }`}
          >
            <span className="text-[13px] font-bold text-[var(--text-primary)]">
              Development Mode
            </span>
            <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
              Sample restaurants, menus &amp; simulated cart flow.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('production')}
            className={`rounded-2xl border p-3.5 text-left transition-colors ${
              mode === 'production'
                ? 'border-[#DC2626] bg-[#FEF2F2]'
                : 'border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]'
            }`}
          >
            <span className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--text-primary)]">
              <Lock className="h-3.5 w-3.5 text-[#DC2626]" />
              Production Mode
            </span>
            <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
              Inspect why live Swiggy ordering is gated under ₹0.
            </p>
          </button>
        </div>

        {/* Telegram Runtime Diagnostics */}
        <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="mb-2 flex items-center gap-2 text-[12.5px] font-bold text-[var(--text-primary)]">
            <Smartphone className="h-4 w-4 text-[var(--accent)]" />
            Telegram Mini App Context
          </div>
          <dl className="space-y-1.5 text-[12px]">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Inside Telegram WebView</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {telegram.isInsideTelegram ? `Yes (${telegram.platform})` : 'No (browser preview)'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Raw signed initData present</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {telegram.hasRawInitData ? 'Yes' : 'No'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Display profile (unverified)</dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {telegram.userPreview
                  ? `${telegram.userPreview.firstName} (@${telegram.userPreview.username ?? 'no-handle'})`
                  : 'None'}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5">
              <dt className="flex items-center gap-1 text-[var(--text-secondary)]">
                {authState.status === 'verified' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5 text-[#D97706]" />
                )}
                Server HMAC verification
              </dt>
              <dd className="text-right font-semibold text-[#92400E]">
                {authState.status === 'verified' ? 'Verified' : 'Not configured (₹0 Spark)'}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-[11px] leading-snug text-[var(--text-tertiary)]">
            Security note: <code className="rounded bg-black/5 px-1">initDataUnsafe</code> is never
            trusted for authentication or accessing orders.
          </p>
        </div>
      </div>
    </div>
  );
}
