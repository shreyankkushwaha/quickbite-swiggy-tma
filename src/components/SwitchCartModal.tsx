import { useApp } from '../state/AppContext';

export function SwitchCartModal() {
  const { pendingSwitch, cartRestaurantName, confirmRestaurantSwitch, cancelRestaurantSwitch } =
    useApp();

  if (!pendingSwitch) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Replace cart items"
    >
      <div className="w-full max-w-[340px] rounded-2xl bg-white p-5 shadow-2xl">
        <h3 className="text-[17px] font-bold text-[var(--text-primary)]">
          Replace cart items?
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          Your cart currently has items from <strong>{cartRestaurantName}</strong>. Starting an order
          from <strong>{pendingSwitch.restaurantName}</strong> will clear the existing cart.
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={cancelRestaurantSwitch}
            className="flex-1 rounded-xl border border-[var(--border-strong)] py-2.5 text-[13.5px] font-semibold text-[var(--text-secondary)]"
          >
            Keep current
          </button>
          <button
            type="button"
            onClick={confirmRestaurantSwitch}
            className="flex-1 rounded-xl bg-[var(--accent)] py-2.5 text-[13.5px] font-semibold text-white"
          >
            Start fresh
          </button>
        </div>
      </div>
    </div>
  );
}
