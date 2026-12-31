interface VegBadgeProps {
  isVeg: boolean;
  size?: 'sm' | 'md';
}

/** Authentic Indian FSSAI-style veg (green) / non-veg (crimson) square mark. */
export function VegBadge({ isVeg, size = 'sm' }: VegBadgeProps) {
  const box = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const dot = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  const borderColor = isVeg ? 'border-[#15803D]' : 'border-[#B91C1C]';
  const bgColor = isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white ${box} ${borderColor}`}
      aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      title={isVeg ? 'Veg' : 'Non-veg'}
    >
      <span className={`rounded-full ${dot} ${bgColor}`} />
    </span>
  );
}
