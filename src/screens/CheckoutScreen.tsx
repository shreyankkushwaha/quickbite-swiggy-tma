import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  ExternalLink,
  MapPin,
  ShieldAlert,
  SmartphoneNfc,
} from 'lucide-react';
import { devFoodAdapter } from '../services/swiggyClient';
import { openExternalLink } from '../services/telegram';
import { useApp } from '../state/AppContext';
import type { PaymentMethodId } from '../types';
import { VegBadge } from '../components/VegBadge';
import { EmptyState } from '../components/EmptyState';

export function CheckoutScreen() {
  const {
    cart,
    cartRestaurantName,
    billBreakdown,
    selectedAddress,
    setAddressSheetOpen,
    placeSampleOrder,
    goBack,
    navigate,
  } = useApp();

  const paymentOptions = devFoodAdapter.getPaymentOptions();
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodId>('cod');
  const [submitting, setSubmitting] = useState(false);

  if (cart.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title="Nothing to check out"
        description="Add items to your cart before reviewing checkout."
        actionLabel="Browse restaurants"
        onAction={() => navigate('home')}
      />
    );
  }

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await placeSampleOrder(selectedPayment);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-48">
      <header className="flex items-center gap-3 border-b border-[var(--border-subtle)] bg-white px-4 py-3.5">
        <button
          type="button"
          onClick={goBack}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-primary)]"
          aria-label="Back to cart"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <div>
          <h1 className="text-[18px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
            Checkout (Sample)
          </h1>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            Development UI review · No real order placed
          </p>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Prominent non-real-order disclaimer */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[12.5px] leading-snug text-[#92400E]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <p>
            <strong>Simulation only:</strong> Confirming here stores a sample order locally for UI
            testing. It does <strong>not</strong> place a Swiggy order, charge money, or notify any
            restaurant.
          </p>
        </div>

        {/* Delivery Address */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
              <div>
                <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
                  Deliver to {selectedAddress.label}
                </h2>
                <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                  {selectedAddress.addressLine}, {selectedAddress.area}, {selectedAddress.city}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAddressSheetOpen(true)}
              className="shrink-0 text-[12.5px] font-bold text-[var(--accent)]"
            >
              Change
            </button>
          </div>
        </section>

        {/* Order Summary */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
          <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
            Order summary · {cartRestaurantName}
          </h2>
          <div className="mt-2.5 divide-y divide-[var(--border-subtle)]">
            {cart.map(({ item, quantity }) => (
              <div key={item.id} className="flex items-center justify-between gap-2 py-2 text-[13px]">
                <div className="flex min-w-0 items-center gap-2">
                  <VegBadge isVeg={item.isVeg} />
                  <span className="truncate text-[var(--text-primary)]">
                    {quantity} × {item.name}
                  </span>
                </div>
                <span className="tabular-nums shrink-0 font-semibold text-[var(--text-primary)]">
                  ₹{item.price * quantity}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[14.5px] font-extrabold text-[var(--text-primary)]">
            <span>Sample subtotal</span>
            <span className="tabular-nums">₹{billBreakdown.toPay}</span>
          </div>
        </section>

        {/* Payment Options */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
          <h2 className="mb-3 text-[14px] font-bold text-[var(--text-primary)]">
            Payment options
          </h2>
          <div className="space-y-2.5">
            {paymentOptions.map((opt) => {
              const active = selectedPayment === opt.id && opt.available;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!opt.available}
                  onClick={() => setSelectedPayment(opt.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : opt.available
                      ? 'border-[var(--border-subtle)] bg-white'
                      : 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-65'
                  }`}
                >
                  {opt.id === 'cod' ? (
                    <Banknote className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <SmartphoneNfc className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--text-tertiary)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-bold text-[var(--text-primary)]">
                      {opt.label}
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                      {opt.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-start gap-2 text-[11.5px] text-[var(--text-tertiary)]">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Real UPI/online payment options require authorized Swiggy MCP production access.
            </span>
          </div>

          <button
            type="button"
            onClick={() => openExternalLink('https://www.swiggy.com/')}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white py-2.5 text-[12.5px] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
          >
            Need real food now? Open Swiggy.com
            <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
          </button>
        </section>
      </div>

      {/* Sticky Confirm Bar */}
      <div className="fixed bottom-[64px] left-1/2 z-20 w-full max-w-[480px] -translate-x-1/2 px-4 pb-2">
        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          id="btn-confirm-sample-order"
          className="flex w-full items-center justify-center rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-[14.5px] font-bold text-white shadow-lg transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {submitting ? 'Saving sample order…' : 'Place Sample Order (No Charge)'}
        </button>
      </div>
    </div>
  );
}
