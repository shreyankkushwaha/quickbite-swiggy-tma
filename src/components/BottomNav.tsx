import { Home, ReceiptText, ShoppingBag } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function BottomNav() {
  const { screen, navigate, cartCount, mode } = useApp();

  if (mode === 'production') return null;

  const isHomeActive = screen === 'home' || screen === 'restaurant';
  const isOrdersActive = screen === 'orders';
  const isCartActive = screen === 'cart' || screen === 'checkout';

  const navItemClass = (active: boolean) =>
    `relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors ${
      active ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
    }`;

  return (
    <nav
      className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-[480px] -translate-x-1/2 items-center border-t border-[var(--border-subtle)] bg-white/95 backdrop-blur-md pb-[var(--safe-bottom)]"
      aria-label="Primary navigation"
    >
      <button
        type="button"
        onClick={() => navigate('home')}
        className={navItemClass(isHomeActive)}
        id="nav-home"
      >
        <Home className="h-5 w-5" strokeWidth={isHomeActive ? 2.4 : 1.9} />
        <span>Home</span>
      </button>

      <button
        type="button"
        onClick={() => navigate('orders')}
        className={navItemClass(isOrdersActive)}
        id="nav-orders"
      >
        <ReceiptText className="h-5 w-5" strokeWidth={isOrdersActive ? 2.4 : 1.9} />
        <span>Orders</span>
      </button>

      <button
        type="button"
        onClick={() => navigate('cart')}
        className={navItemClass(isCartActive)}
        id="nav-cart"
      >
        <span className="relative">
          <ShoppingBag className="h-5 w-5" strokeWidth={isCartActive ? 2.4 : 1.9} />
          {cartCount > 0 && (
            <span className="tabular-nums absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white shadow-sm">
              {cartCount}
            </span>
          )}
        </span>
        <span>Cart</span>
      </button>
    </nav>
  );
}
