import { Clock, Star } from 'lucide-react';
import type { Restaurant } from '../types';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onSelect: (id: string) => void;
}

export function RestaurantCard({ restaurant, onSelect }: RestaurantCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(restaurant.id)}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:border-[var(--border-strong)] active:scale-[0.99]"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg-muted)]">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
        <div className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#92400E] shadow-sm">
          Sample
        </div>
        {restaurant.offerText && (
          <div className="absolute bottom-2.5 left-3 text-[12px] font-semibold text-white drop-shadow-sm">
            {restaurant.offerText}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[16px] font-bold leading-tight tracking-[-0.01em] text-[var(--text-primary)]">
            {restaurant.name}
          </h3>
          {restaurant.rating !== null && (
            <span className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#15803D] px-1.5 py-0.5 text-[12px] font-bold text-white">
              <Star className="h-3 w-3 fill-white stroke-white" />
              {restaurant.rating.toFixed(1)}
            </span>
          )}
        </div>

        <p className="truncate text-[13px] text-[var(--text-secondary)]">
          {restaurant.cuisines.join(' · ')}
        </p>

        <div className="mt-0.5 flex items-center justify-between text-[12.5px] text-[var(--text-tertiary)]">
          <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            {restaurant.deliveryMinutes}
          </span>
          <span className="tabular-nums">
            {restaurant.area} · ₹{restaurant.costForTwo} for two
          </span>
        </div>
      </div>
    </button>
  );
}
