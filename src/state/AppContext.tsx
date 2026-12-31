import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { env } from '../config/env';
import { SAMPLE_ADDRESSES, SAMPLE_INITIAL_ORDERS, SAMPLE_RESTAURANTS } from '../data/sampleData';
import { devFoodAdapter } from '../services/swiggyClient';
import { devStorage } from '../services/storage';
import {
  detectTelegramEnvironment,
  initTelegramMiniApp,
  syncTelegramBackButton,
  triggerHaptic,
} from '../services/telegram';
import { verifyTelegramInitData } from '../services/telegramAuth';
import type {
  AppMode,
  AuthVerificationState,
  BillBreakdown,
  CartItem,
  DeliveryAddress,
  MenuItem,
  OrderRecord,
  PaymentMethodId,
  Restaurant,
  ScreenName,
  TelegramEnvironment,
} from '../types';

interface PendingRestaurantSwitch {
  item: MenuItem;
  restaurantId: string;
  restaurantName: string;
}

interface AppContextValue {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
  selectedRestaurantId: string | null;
  selectedRestaurant: Restaurant | null;
  openRestaurant: (restaurantId: string) => void;
  goBack: () => void;

  restaurants: Restaurant[];
  isLoadingData: boolean;
  dataError: string | null;
  reloadRestaurants: () => void;

  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  vegOnly: boolean;
  setVegOnly: (v: boolean) => void;

  addresses: DeliveryAddress[];
  selectedAddress: DeliveryAddress;
  selectAddress: (id: string) => void;
  addAddress: (address: Omit<DeliveryAddress, 'id' | 'isSample'>) => void;

  cart: CartItem[];
  cartCount: number;
  cartRestaurantId: string | null;
  cartRestaurantName: string | null;
  billBreakdown: BillBreakdown;
  addToCart: (item: MenuItem, restaurantId: string, restaurantName: string) => void;
  updateItemQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  pendingSwitch: PendingRestaurantSwitch | null;
  confirmRestaurantSwitch: () => void;
  cancelRestaurantSwitch: () => void;
  getItemQuantity: (itemId: string) => number;

  orders: OrderRecord[];
  placeSampleOrder: (paymentMethod: PaymentMethodId) => Promise<OrderRecord>;
  advanceSampleOrderStatus: (orderId: string) => void;

  telegram: TelegramEnvironment;
  authState: AuthVerificationState;

  isAddressSheetOpen: boolean;
  setAddressSheetOpen: (open: boolean) => void;
  isModeSheetOpen: boolean;
  setModeSheetOpen: (open: boolean) => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AppMode>(env.appMode);
  const [screen, setScreen] = useState<ScreenName>('home');
  const [, setScreenHistory] = useState<ScreenName[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(SAMPLE_RESTAURANTS);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [vegOnly, setVegOnly] = useState(false);

  const [addresses, setAddresses] = useState<DeliveryAddress[]>(() =>
    devStorage.loadAddresses(SAMPLE_ADDRESSES)
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(() =>
    devStorage.loadSelectedAddressId(SAMPLE_ADDRESSES[0].id)
  );

  const [cart, setCart] = useState<CartItem[]>(() => devStorage.loadCart());
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    devStorage.loadOrders(SAMPLE_INITIAL_ORDERS)
  );
  const [pendingSwitch, setPendingSwitch] = useState<PendingRestaurantSwitch | null>(null);

  const [telegram, setTelegram] = useState<TelegramEnvironment>(() =>
    detectTelegramEnvironment()
  );
  const [authState, setAuthState] = useState<AuthVerificationState>({
    status: 'idle',
    message: 'Waiting for verification check.',
  });

  const [isAddressSheetOpen, setAddressSheetOpen] = useState(false);
  const [isModeSheetOpen, setModeSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Initialize Telegram WebApp SDK, re-detect after script ready, and run backend initData check
  useEffect(() => {
    initTelegramMiniApp();
    const detected = detectTelegramEnvironment();
    setTelegram(detected);
    const timer = window.setTimeout(() => {
      setTelegram(detectTelegramEnvironment());
    }, 250);
    let active = true;
    verifyTelegramInitData(detected.rawInitData).then((res) => {
      if (active) setAuthState(res);
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Persist non-sensitive Dev Mode state locally
  useEffect(() => {
    devStorage.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    devStorage.saveAddresses(addresses);
  }, [addresses]);

  useEffect(() => {
    devStorage.saveSelectedAddressId(selectedAddressId);
  }, [selectedAddressId]);

  useEffect(() => {
    devStorage.saveOrders(orders);
  }, [orders]);

  const reloadRestaurants = useCallback(() => {
    setIsLoadingData(true);
    setDataError(null);
    devFoodAdapter
      .listRestaurants()
      .then((list) => {
        setRestaurants(list);
      })
      .catch(() => {
        setDataError('Could not load sample restaurants.');
      })
      .finally(() => {
        window.setTimeout(() => setIsLoadingData(false), 180);
      });
  }, []);

  const setMode = useCallback(
    (nextMode: AppMode) => {
      triggerHaptic('light');
      setModeState(nextMode);
      setModeSheetOpen(false);
      if (nextMode === 'production') {
        showToast('Production Mode locked · review setup status');
      } else {
        showToast('Development Mode · sample data active');
      }
    },
    [showToast]
  );

  const navigate = useCallback(
    (next: ScreenName) => {
      triggerHaptic('light');
      if (next === screen) return;
      if (next === 'home' || next === 'orders' || next === 'cart') {
        setScreenHistory(next === 'home' ? [] : ['home']);
      } else {
        setScreenHistory((prev) => [...prev, screen]);
      }
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [screen]
  );

  const openRestaurant = useCallback(
    (restaurantId: string) => {
      triggerHaptic('light');
      setSelectedRestaurantId(restaurantId);
      setScreenHistory((prev) => [...prev, screen]);
      setScreen('restaurant');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [screen]
  );

  const goBack = useCallback(() => {
    triggerHaptic('light');
    if (isAddressSheetOpen) {
      setAddressSheetOpen(false);
      return;
    }
    if (isModeSheetOpen) {
      setModeSheetOpen(false);
      return;
    }
    setScreenHistory((prev) => {
      if (prev.length === 0) {
        setScreen('home');
        return [];
      }
      const next = prev[prev.length - 1];
      setScreen(next);
      return prev.slice(0, -1);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isAddressSheetOpen, isModeSheetOpen]);

  // Sync native Telegram BackButton for secondary screens
  useEffect(() => {
    const showBack =
      mode === 'development' &&
      (screen === 'restaurant' || screen === 'checkout' || isAddressSheetOpen || isModeSheetOpen);
    return syncTelegramBackButton(showBack, goBack);
  }, [mode, screen, isAddressSheetOpen, isModeSheetOpen, goBack]);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedRestaurantId) ?? null,
    [restaurants, selectedRestaurantId]
  );

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0],
    [addresses, selectedAddressId]
  );

  const selectAddress = useCallback(
    (id: string) => {
      triggerHaptic('light');
      setSelectedAddressId(id);
      setAddressSheetOpen(false);
      showToast('Delivery location updated (sample)');
    },
    [showToast]
  );

  const addAddress = useCallback(
    (input: Omit<DeliveryAddress, 'id' | 'isSample'>) => {
      const next: DeliveryAddress = {
        ...input,
        id: `sample-addr-${Date.now()}`,
        isSample: true,
      };
      setAddresses((prev) => [next, ...prev]);
      setSelectedAddressId(next.id);
      setAddressSheetOpen(false);
      triggerHaptic('success');
      showToast('Saved sample delivery address locally');
    },
    [showToast]
  );

  const cartRestaurantId = cart[0]?.restaurantId ?? null;
  const cartRestaurantName = cart[0]?.restaurantName ?? null;

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const billBreakdown = useMemo(() => devFoodAdapter.getBillBreakdown(cart), [cart]);

  const getItemQuantity = useCallback(
    (itemId: string) => cart.find((c) => c.item.id === itemId)?.quantity ?? 0,
    [cart]
  );

  const addToCart = useCallback(
    (item: MenuItem, restaurantId: string, restaurantName: string) => {
      if (cart.length > 0 && cart[0].restaurantId !== restaurantId) {
        triggerHaptic('warning');
        setPendingSwitch({ item, restaurantId, restaurantName });
        return;
      }
      triggerHaptic('light');
      setCart((prev) => {
        const existing = prev.find((e) => e.item.id === item.id);
        if (existing) {
          return prev.map((e) =>
            e.item.id === item.id ? { ...e, quantity: e.quantity + 1 } : e
          );
        }
        return [...prev, { item, restaurantId, restaurantName, quantity: 1 }];
      });
    },
    [cart]
  );

  const updateItemQuantity = useCallback((itemId: string, quantity: number) => {
    triggerHaptic('light');
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((e) => e.item.id !== itemId);
      }
      return prev.map((e) => (e.item.id === itemId ? { ...e, quantity } : e));
    });
  }, []);

  const clearCart = useCallback(() => {
    triggerHaptic('medium');
    setCart([]);
    showToast('Cart cleared');
  }, [showToast]);

  const confirmRestaurantSwitch = useCallback(() => {
    if (!pendingSwitch) return;
    triggerHaptic('medium');
    setCart([
      {
        item: pendingSwitch.item,
        restaurantId: pendingSwitch.restaurantId,
        restaurantName: pendingSwitch.restaurantName,
        quantity: 1,
      },
    ]);
    setPendingSwitch(null);
    showToast(`Started new cart from ${pendingSwitch.restaurantName}`);
  }, [pendingSwitch, showToast]);

  const cancelRestaurantSwitch = useCallback(() => {
    setPendingSwitch(null);
  }, []);

  const placeSampleOrder = useCallback(
    async (paymentMethod: PaymentMethodId) => {
      if (cart.length === 0) {
        throw new Error('Your cart is empty.');
      }
      const restId = cart[0].restaurantId;
      const restName = cart[0].restaurantName;
      const restImage =
        restaurants.find((r) => r.id === restId)?.image ?? './images/biryani.jpg';

      const newOrder = await devFoodAdapter.placeOrder({
        items: cart,
        restaurantId: restId,
        restaurantName: restName,
        restaurantImage: restImage,
        address: selectedAddress,
        paymentMethod,
      });

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      triggerHaptic('success');
      showToast('Simulated dev order saved (not sent to Swiggy)');
      setScreenHistory(['home']);
      setScreen('orders');
      return newOrder;
    },
    [cart, restaurants, selectedAddress, showToast]
  );

  const advanceSampleOrderStatus = useCallback(
    (orderId: string) => {
      triggerHaptic('light');
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId || !order.isSample) return order;
          if (order.status === 'SAMPLE_PLACED') {
            return {
              ...order,
              status: 'SAMPLE_PREPARING',
              statusLabel: 'Sample preparing (simulation only)',
            };
          }
          if (order.status === 'SAMPLE_PREPARING') {
            return {
              ...order,
              status: 'SAMPLE_DELIVERED',
              statusLabel: 'Sample delivered (not a real order)',
            };
          }
          return order;
        })
      );
      showToast('Updated simulated order step');
    },
    [showToast]
  );

  const value: AppContextValue = {
    mode,
    setMode,
    screen,
    navigate,
    selectedRestaurantId,
    selectedRestaurant,
    openRestaurant,
    goBack,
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
    addresses,
    selectedAddress,
    selectAddress,
    addAddress,
    cart,
    cartCount,
    cartRestaurantId,
    cartRestaurantName,
    billBreakdown,
    addToCart,
    updateItemQuantity,
    clearCart,
    pendingSwitch,
    confirmRestaurantSwitch,
    cancelRestaurantSwitch,
    getItemQuantity,
    orders,
    placeSampleOrder,
    advanceSampleOrderStatus,
    telegram,
    authState,
    isAddressSheetOpen,
    setAddressSheetOpen,
    isModeSheetOpen,
    setModeSheetOpen,
    toastMessage,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
