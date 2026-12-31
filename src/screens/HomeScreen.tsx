import { useMemo } from 'react';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  Plus,
  RotateCw,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { POPULAR_DISH_IDS, SAMPLE_CATEGORIES } from '../data/sampleData';
import { useApp } from '../state/AppContext';
import { RestaurantCard } from '../components/RestaurantCard';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { VegBadge } from '../components/VegBadge';

export function HomeScreen() {
  const {
    restaurants,
    isLoadingData,
    dataError,
    reloadRestaurants,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    vegOnly,
    setVegOnly,
    selectedAddress,
    setAddressSheetOpen,
    openRestaurant,
    addToCart,
    getItemQuantity,
    cartCount,
    billBreakdown,
    navigate,
    telegram,
  } = useApp();

  const popularDishes = useMemo(() => {
    const entries: {
      item: (typeof restaurants)[number]['menu'][number];
      restaurantId: string;
      restaurantName: string;
    }[] = [];
    for (const rest of restaurants) {
      for (const item of rest.menu) {
        if (POPULAR_DISH_IDS.includes(item.id) && (!vegOnly || item.isVeg)) {
          entries.push({ item, restaurantId: rest.id, restaurantName: rest.name });
        }
      }
    }
    return entries;
  }, [restaurants, vegOnly]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((rest) => {
      if (selectedCategory !== 'all' && !rest.categories.includes(selectedCategory)) {
        return false;
      }
      if (vegOnly && !rest.menu.some((m) => m.isVeg)) {
        return false;
      }
      if (!q) return true;
      const inMeta =
        rest.name.toLowerCase().includes(q) ||
        rest.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        rest.area.toLowerCase().includes(q);
      const inMenu = rest.menu.some((m) => m.name.toLowerCase().includes(q));
      return inMeta || inMenu;
    });
  }, [restaurants, selectedCategory, vegOnly, searchQuery]);

  const isFiltering = searchQuery.trim().length > 0 || selectedCategory !== 'all';

  return (
    <div className={cartCount > 0 ? 'pb-36' : 'pb-24'}>
      {/* Sticky Location + Search Header */}
      <header className="border-b border-[var(--border-subtle)] bg-white px-4 pb-3.5 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAddressSheetOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
            id="btn-select-address"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <MapPin className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-[15px] font-bold text-[var(--text-primary)]">
                <span className="truncate">{selectedAddress.label}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-tertiary)]" />
              </span>
              <span className="block truncate text-[12px] text-[var(--text-secondary)]">
                {selectedAddress.area}, {selectedAddress.city}
              </span>
            </span>
          </button>

          {telegram.userPreview && (
            <span
              className="shrink-0 rounded-full bg-[var(--bg-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]"
              title="Parsed from initDataUnsafe for display only (unverified)"
            >
              Hi, {telegram.userPreview.firstName}
            </span>
          )}
        </div>

        {/* Search Input + Veg Filter */}
        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              id="input-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes or cafes"
              className={`h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:bg-white ${
                searchQuery ? 'pr-9' : 'pr-3'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-bold transition-colors ${
              vegOnly
                ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
            }`}
            aria-pressed={vegOnly}
          >
            <VegBadge isVeg={true} />
            Veg
          </button>
        </div>
      </header>

      {/* Food Categories Rail */}
      <section className="mt-4" aria-label="Food categories">
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
          {SAMPLE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="flex shrink-0 flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 transition-all ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                      : 'border-transparent bg-[var(--bg-muted)]'
                  }`}
                >
                  {cat.id === 'all' ? (
                    <UtensilsCrossed
                      className={`h-6 w-6 ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                      }`}
                      strokeWidth={1.9}
                    />
                  ) : (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                </span>
                <span
                  className={`text-[11.5px] font-semibold ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Sample Dishes Rail (hidden while actively filtering) */}
      {!isFiltering && popularDishes.length > 0 && (
        <section className="mt-5" aria-label="Popular food">
          <div className="mb-2.5 flex items-baseline justify-between px-4">
            <h2 className="text-[16px] font-extrabold tracking-[-0.015em] text-[var(--text-primary)]">
              Popular dishes
            </h2>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-tertiary)]">
              Sample picks
            </span>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
            {popularDishes.map(({ item, restaurantId, restaurantName }) => {
              const qty = getItemQuantity(item.id);
              return (
                <div
                  key={item.id}
                  className="flex w-[160px] shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white"
                >
                  <button
                    type="button"
                    onClick={() => openRestaurant(restaurantId)}
                    className="relative h-[100px] w-full overflow-hidden bg-[var(--bg-muted)] text-left"
                  >
                    <img
                      src={item.image ?? './images/biryani.jpg'}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="flex flex-1 flex-col justify-between p-2.5">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <VegBadge isVeg={item.isVeg} />
                        <span className="truncate text-[10.5px] text-[var(--text-tertiary)]">
                          {restaurantName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openRestaurant(restaurantId)}
                        className="mt-1 line-clamp-1 text-left text-[13px] font-bold text-[var(--text-primary)]"
                      >
                        {item.name}
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="tabular-nums text-[13px] font-extrabold text-[var(--text-primary)]">
                        ₹{item.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item, restaurantId, restaurantName)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 text-[11.5px] font-bold text-[var(--accent)] hover:bg-[#FFE8D6]"
                      >
                        {qty > 0 ? (
                          <span className="tabular-nums">{qty} in cart</span>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" strokeWidth={2.8} />
                            Add
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Restaurant Listings */}
      <section className="mt-6 px-4" aria-label="Restaurants">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-[17px] font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
            {isFiltering
              ? `Matching restaurants (${filteredRestaurants.length})`
              : 'Sample restaurants nearby'}
          </h1>
          {isFiltering && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setVegOnly(false);
              }}
              className="text-[12px] font-semibold text-[var(--accent)]"
            >
              Reset
            </button>
          )}
        </div>

        {isLoadingData ? (
          <LoadingState />
        ) : dataError ? (
          <EmptyState
            icon={RotateCw}
            title="Unable to load listings"
            description={dataError}
            actionLabel="Retry"
            onAction={reloadRestaurants}
          />
        ) : filteredRestaurants.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No sample matches found"
            description="Try a different search term or reset your cuisine and veg filters."
            actionLabel="Show all restaurants"
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setVegOnly(false);
            }}
          />
        ) : (
          <div className="space-y-4">
            {filteredRestaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.id}
                restaurant={restaurant}
                onSelect={openRestaurant}
              />
            ))}
          </div>
        )}
      </section>

      {/* Fast 2-tap floating cart bar on Home */}
      {cartCount > 0 && (
        <div className="fixed bottom-[64px] left-1/2 z-20 w-full max-w-[480px] -translate-x-1/2 px-4 pb-2">
          <button
            type="button"
            onClick={() => navigate('cart')}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--accent)] px-4 py-3 text-white shadow-lg transition-colors hover:bg-[var(--accent-hover)]"
          >
            <div className="text-left">
              <div className="tabular-nums text-[13.5px] font-extrabold">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} · ₹{billBreakdown.itemTotal}
              </div>
              <div className="text-[11px] text-white/85">Sample cart · Tap to checkout</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[13.5px] font-bold">
              View cart
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
