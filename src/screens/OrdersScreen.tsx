import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Info, Play, ReceiptText } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { openExternalLink } from '../services/telegram';
import { VegBadge } from '../components/VegBadge';
import { EmptyState } from '../components/EmptyState';
import type { OrderStatus } from '../types';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const SAMPLE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'SAMPLE_PLACED', label: 'Placed' },
  { key: 'SAMPLE_PREPARING', label: 'Preparing' },
  { key: 'SAMPLE_DELIVERED', label: 'Delivered' },
];

function getStepIndex(status: OrderStatus): number {
  const idx = SAMPLE_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export function OrdersScreen() {
  const { orders, navigate, advanceSampleOrderStatus } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(orders[0]?.id ?? null);

  return (
    <div className="pb-24">
      <header className="border-b border-[var(--border-subtle)] bg-white px-4 py-4">
        <h1 className="text-[19px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
          Orders
        </h1>
        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
          Prototype simulation history · Real tracking activates after Swiggy approval
        </p>
      </header>

      {orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No sample orders yet"
          description="Add dishes to your cart and complete the sample checkout flow to inspect how orders appear here."
          actionLabel="Browse restaurants"
          onAction={() => navigate('home')}
        />
      ) : (
        <div className="space-y-3.5 px-4 pt-4">
          {orders.map((order) => {
            const isOpen = expandedId === order.id;
            const stepIndex = getStepIndex(order.status);
            const canAdvance =
              order.isSample &&
              (order.status === 'SAMPLE_PLACED' || order.status === 'SAMPLE_PREPARING');

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : order.id)}
                  className="flex w-full items-center gap-3 p-3.5 text-left"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)]">
                    <img
                      src={order.restaurantImage}
                      alt={order.restaurantName}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-[15px] font-bold text-[var(--text-primary)]">
                        {order.restaurantName}
                      </h2>
                      <span className="tabular-nums shrink-0 text-[14px] font-extrabold text-[var(--text-primary)]">
                        ₹{order.toPay}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[var(--text-tertiary)]">
                      {formatDate(order.createdAt)} · {order.id}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10.5px] font-bold text-[#92400E]">
                        {order.statusLabel}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[var(--text-tertiary)]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[var(--text-tertiary)]" />
                      )}
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-3.5">
                    {/* Interactive Prototype Status Stepper */}
                    {order.isSample && (
                      <div className="mb-3.5 rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#92400E]">
                            Prototype tracker (simulated)
                          </span>
                          {canAdvance && (
                            <button
                              type="button"
                              onClick={() => advanceSampleOrderStatus(order.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)] hover:bg-[#FFE8D6]"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              Next step
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {SAMPLE_STEPS.map((step, i) => {
                            const done = i <= stepIndex;
                            return (
                              <div key={step.key} className="flex flex-col gap-1">
                                <div
                                  className={`h-1.5 w-full rounded-full transition-colors ${
                                    done ? 'bg-[var(--accent)]' : 'bg-[var(--bg-muted)]'
                                  }`}
                                />
                                <span
                                  className={`text-[11px] font-semibold ${
                                    done ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {order.items.map((entry, idx) => (
                        <div
                          key={`${order.id}-${idx}`}
                          className="flex items-center justify-between text-[12.5px]"
                        >
                          <span className="flex items-center gap-2 text-[var(--text-primary)]">
                            <VegBadge isVeg={entry.isVeg} />
                            {entry.quantity} × {entry.name}
                          </span>
                          <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
                            ₹{entry.price * entry.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-[12px] text-[var(--text-secondary)]">
                      <p>
                        <strong>Address:</strong> {order.addressLabel} — {order.addressLine}
                      </p>
                      <p className="mt-0.5">
                        <strong>Payment:</strong>{' '}
                        {order.paymentMethod === 'cod' ? 'COD (sample simulation)' : 'UPI'}
                      </p>
                    </div>

                    {order.trackUrl ? (
                      <button
                        type="button"
                        onClick={() => openExternalLink(order.trackUrl!)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 text-[13px] font-bold text-white"
                      >
                        Track on Swiggy
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-white p-2.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" />
                          <p>
                            Simulated prototype only. Real orders via Swiggy MCP provide{' '}
                            <code className="rounded bg-black/5 px-1">track_food_order</code> with
                            a live <code className="rounded bg-black/5 px-1">swiggy.com/track-order/&lt;id&gt;</code>{' '}
                            URL.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openExternalLink('https://www.swiggy.com/')}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white py-2 text-[12.5px] font-bold text-[var(--text-primary)]"
                        >
                          Place a real order on Swiggy.com
                          <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
