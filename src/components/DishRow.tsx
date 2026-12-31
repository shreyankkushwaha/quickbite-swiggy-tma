import { Minus, Plus } from 'lucide-react';
import type { MenuItem } from '../types';
import { VegBadge } from './VegBadge';

interface DishRowProps {
  item: MenuItem;
  quantity: number;
  onAdd: () => void;
  onDecrement: () => void;
  onIncrement: () => void;
  restaurantLabel?: string;
}

export function DishRow({
  item,
  quantity,
  onAdd,
  onDecrement,
  onIncrement,
  restaurantLabel,
}: DishRowProps) {
  return (
    <div className="flex items-start justify-between gap-3.5 py-4">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <VegBadge isVeg={item.isVeg} />
          {item.isBestseller && (
            <span className="text-[11px] font-semibold text-[#C2410C]">Popular</span>
          )}
        </div>
        <h4 className="text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {item.name}
        </h4>
        {restaurantLabel && (
          <p className="mt-0.5 text-[12px] font-medium text-[var(--text-tertiary)]">
            {restaurantLabel}
          </p>
        )}
        <p className="tabular-nums mt-1 text-[14px] font-bold text-[var(--text-primary)]">
          ₹{item.price}
        </p>
        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          {item.description}
        </p>
      </div>

      <div className="relative flex w-[104px] shrink-0 flex-col items-center">
        {item.image && (
          <div className="h-[88px] w-[104px] overflow-hidden rounded-xl bg-[var(--bg-muted)]">
            <img
              src={item.image}
              alt={item.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className={item.image ? '-mt-4 z-10 w-[88px]' : 'mt-2 w-[88px]'}>
          {quantity === 0 ? (
            <button
              type="button"
              disabled={!item.inStock}
              onClick={onAdd}
              className="flex h-8 w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white text-[13px] font-bold uppercase tracking-wide text-[var(--accent)] shadow-sm transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-50"
            >
              {item.inStock ? 'Add' : 'Out'}
            </button>
          ) : (
            <div className="flex h-8 w-full items-center justify-between rounded-lg bg-[var(--accent)] px-1.5 text-white shadow-sm">
              <button
                type="button"
                onClick={onDecrement}
                className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/15"
                aria-label={`Remove one ${item.name}`}
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={2.8} />
              </button>
              <span className="tabular-nums text-[13px] font-bold">{quantity}</span>
              <button
                type="button"
                onClick={onIncrement}
                className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/15"
                aria-label={`Add one more ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
