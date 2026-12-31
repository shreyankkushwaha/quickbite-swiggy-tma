import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Star, MapPin } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { DishRow } from '../components/DishRow';
import { VegBadge } from '../components/VegBadge';
import { EmptyState } from '../components/EmptyState';

export function RestaurantScreen() {
  const {
    selectedRestaurant,
    goBack,
    navigate,
    addToCart,
    updateItemQuantity,
    getItemQuantity,
    cartCount,
    billBreakdown,
  } = useApp();

  const [menuVegOnly, setMenuVegOnly] = useState(false);

  const groupedMenu = useMemo(() => {
    if (!selectedRestaurant) return [];
    const groups = new Map<string, typeof selectedRestaurant.menu>();
    for (const item of selectedRestaurant.menu) {
      if (menuVegOnly && !item.isVeg) continue;
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [selectedRestaurant, menuVegOnly]);

  if (!selectedRestaurant) {
    return (
      <EmptyState
        icon={MapPin}
        title="Restaurant not found"
        description="Please go back and pick a restaurant from the Home screen."
        actionLabel="Back to Home"
        onAction={() => navigate('home')}
      />
    );
  }

  return (
    <div className={cartCount > 0 ? 'pb-36' : 'pb-24'}>
      {/* Hero Banner */}
      <div className="relative h-52 w-full bg-[var(--bg-muted)]">
        <img
          src={selectedRestaurant.image}
          alt={selectedRestaurant.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/25" />
        <button
          type="button"
          onClick={goBack}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[var(--text-primary)] shadow-md"
          aria-label="Go back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="absolute right-4 top-4 rounded-full bg-white/95 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-[#92400E] shadow-sm">
          Sample Menu
        </span>
      </div>

      {/* Restaurant Meta Card */}
      <div className="-mt-6 relative z-10 mx-4 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
              {selectedRestaurant.name}
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {selectedRestaurant.cuisines.join(' · ')}
            </p>
          </div>
          {selectedRestaurant.rating !== null && (
            <span className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#15803D] px-2 py-1 text-[13px] font-bold text-white">
              <Star className="h-3.5 w-3.5 fill-white stroke-white" />
              {selectedRestaurant.rating.toFixed(1)}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-[12.5px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            {selectedRestaurant.deliveryMinutes}
          </span>
          <span className="tabular-nums">{selectedRestaurant.distanceKm.toFixed(1)} km away</span>
          <span className="tabular-nums">₹{selectedRestaurant.costForTwo} for two</span>
          <span>{selectedRestaurant.area}</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#FFF8EB] px-3 py-2 text-[11.5px] text-[#92400E]">
          <span>Sample menu items &amp; prices for UI testing only.</span>
          <button
            type="button"
            onClick={() => setMenuVegOnly(!menuVegOnly)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
              menuVegOnly
                ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FDE68A] bg-white text-[var(--text-secondary)]'
            }`}
            aria-pressed={menuVegOnly}
          >
            <VegBadge isVeg={true} />
            Veg only
          </button>
        </div>
      </div>

      {/* Menu Categories */}
      <div className="mt-5 space-y-5 px-4">
        {groupedMenu.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-8 text-center">
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">
              No vegetarian items in this sample menu.
            </p>
            <button
              type="button"
              onClick={() => setMenuVegOnly(false)}
              className="mt-3 text-[13px] font-semibold text-[var(--accent)]"
            >
              Show full menu
            </button>
          </div>
        ) : (
          groupedMenu.map(([category, items]) => (
            <section
              key={category}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white px-4 pt-3.5"
            >
              <h2 className="pb-1 text-[15px] font-extrabold text-[var(--text-primary)]">
                {category}{' '}
                <span className="tabular-nums text-[12.5px] font-semibold text-[var(--text-tertiary)]">
                  ({items.length})
                </span>
              </h2>
              <div className="divide-y divide-[var(--border-subtle)]">
                {items.map((item) => {
                  const qty = getItemQuantity(item.id);
                  return (
                    <DishRow
                      key={item.id}
                      item={item}
                      quantity={qty}
                      onAdd={() =>
                        addToCart(item, selectedRestaurant.id, selectedRestaurant.name)
                      }
                      onDecrement={() => updateItemQuantity(item.id, qty - 1)}
                      onIncrement={() => updateItemQuantity(item.id, qty + 1)}
                    />
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Sticky View Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-[64px] left-1/2 z-20 w-full max-w-[480px] -translate-x-1/2 px-4 pb-2">
          <button
            type="button"
            onClick={() => navigate('cart')}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-white shadow-lg transition-colors hover:bg-[var(--accent-hover)]"
          >
            <div className="text-left">
              <div className="tabular-nums text-[13.5px] font-extrabold">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} · ₹{billBreakdown.itemTotal}
              </div>
              <div className="text-[11px] text-white/85">Sample subtotal (excl. live fees)</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[14px] font-bold">
              View cart
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
