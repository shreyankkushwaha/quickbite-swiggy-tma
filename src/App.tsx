import { AppProvider, useApp } from './state/AppContext';
import { ModeBanner } from './components/ModeBanner';
import { BottomNav } from './components/BottomNav';
import { AddressSheet } from './components/AddressSheet';
import { ModeStatusSheet } from './components/ModeStatusSheet';
import { SwitchCartModal } from './components/SwitchCartModal';
import { HomeScreen } from './screens/HomeScreen';
import { RestaurantScreen } from './screens/RestaurantScreen';
import { CartScreen } from './screens/CartScreen';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { ProductionGateScreen } from './screens/ProductionGateScreen';

function AppShell() {
  const { mode, screen, toastMessage } = useApp();

  const renderScreen = () => {
    if (mode === 'production') {
      return <ProductionGateScreen />;
    }
    switch (screen) {
      case 'home':
        return <HomeScreen />;
      case 'restaurant':
        return <RestaurantScreen />;
      case 'cart':
        return <CartScreen />;
      case 'checkout':
        return <CheckoutScreen />;
      case 'orders':
        return <OrdersScreen />;
    }
  };

  return (
    <div className="app-shell">
      <ModeBanner />
      <main className="flex-1">{renderScreen()}</main>
      <BottomNav />
      <AddressSheet />
      <ModeStatusSheet />
      <SwitchCartModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-[#171717] px-4 py-2 text-[12.5px] font-semibold text-white shadow-lg ${
            mode === 'development' ? 'bottom-[74px]' : 'bottom-6'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
