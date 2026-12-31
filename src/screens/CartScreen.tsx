import { ArrowRight, Info, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { VegBadge } from '../components/VegBadge';
import { EmptyState } from '../components/EmptyState';

export function CartScreen() {
  const {
    cart,
    cartRestaurantName,
    cartRestaurantId,
    billBreakdown,
    updateItemQuantity,
    clearCart,
    navigate,
    openRestaurant,
  } = useApp();

  if (cart.length === 0) {
    return (
      <div className="pb-24">
        <header className="border-b border-[var(--border-subtle)] bg-white px-4 py-4">
          <h1 className="text-[19px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
            Cart
          </h1>
        </header>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Browse the sample restaurants and add a few dishes to test quantities, totals, and checkout."
          actionLabel="Explore restaurants"
          onAction={() => navigate('home')}
        />
      </div>
    );
  }

  return (
    <div className="pb-36">
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-white px-4 py-4">
        <div>
          <h1 className="text-[19px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
            Cart
          </h1>
          {cartRestaurantName && (
            <button
              type="button"
              onClick={() => cartRestaurantId && openRestaurant(cartRestaurantId)}
              className="mt-0.5 text-[12.5px] font-semibold text-[var(--accent)]"
            >
              {cartRestaurantName}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Selected Items */}
        <section className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-white px-4">
          {cart.map(({ item, quantity }) => (
            <div key={item.id} className="flex items-start gap-2.5 py-3.5">
              <div className="mt-0.5">
                <VegBadge isVeg={item.isVeg} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold leading-snug text-[var(--text-primary)]">
                  {item.name}
                </p>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="tabular-nums text-[12.5px] font-medium text-[var(--text-secondary)]">
                    ₹{item.price} each
                  </span>
                  <button
                    type="button"
                    onClick={() => updateItemQuantity(item.id, 0)}
                    className="text-[11.5px] font-semibold text-[#B91C1C]/80 hover:text-[#B91C1C]"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <div className="flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
                  <button
                    type="button"
                    onClick={() => updateItemQuantity(item.id, quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center text-[var(--text-primary)]"
                    aria-label={`Decrease quantity of ${item.name}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums w-6 text-center text-[12.5px] font-bold text-[var(--text-primary)]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateItemQuantity(item.id, quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center text-[var(--accent)]"
                    aria-label={`Increase quantity of ${item.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="tabular-nums text-[13.5px] font-bold text-[var(--text-primary)]">
                  ₹{item.price * quantity}
                </span>
              </div>
            </div>
          ))}
        </section>

        {/* Honest Bill Breakdown */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
          <h2 className="mb-3 text-[14.5px] font-extrabold text-[var(--text-primary)]">
            Bill breakdown
          </h2>
          <dl className="space-y-2 text-[13.5px]">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Item total (sample)</dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                ₹{billBreakdown.itemTotal}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Delivery fee</dt>
              <dd className="text-[var(--text-tertiary)]">
                {billBreakdown.deliveryFee !== null ? `₹${billBreakdown.deliveryFee}` : '— live only'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Platform fee</dt>
              <dd className="text-[var(--text-tertiary)]">
                {billBreakdown.platformFee !== null ? `₹${billBreakdown.platformFee}` : '— live only'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Taxes &amp; charges</dt>
              <dd className="text-[var(--text-tertiary)]">
                {billBreakdown.taxes !== null ? `₹${billBreakdown.taxes}` : '— live only'}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[15px] font-extrabold">
              <dt className="text-[var(--text-primary)]">Sample subtotal</dt>
              <dd className="tabular-nums text-[var(--text-primary)]">₹{billBreakdown.toPay}</dd>
            </div>
          </dl>

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-[var(--bg-canvas)] p-2.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]" />
            <p>{billBreakdown.note}</p>
          </div>
        </section>
      </div>

      {/* Sticky Checkout Bar */}
      <div className="fixed bottom-[64px] left-1/2 z-20 w-full max-w-[480px] -translate-x-1/2 px-4 pb-2">
        <button
          type="button"
          onClick={() => navigate('checkout')}
          id="btn-proceed-checkout"
          className="flex w-full items-center justify-between rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-white shadow-lg transition-colors hover:bg-[var(--accent-hover)]"
        >
          <span className="tabular-nums text-[15px] font-extrabold">
            ₹{billBreakdown.toPay} subtotal
          </span>
          <span className="inline-flex items-center gap-1 text-[14px] font-bold">
            Checkout
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>
      </div>
    </div>
  );
}
