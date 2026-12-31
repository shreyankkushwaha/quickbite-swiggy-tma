export type AppMode = 'development' | 'production';

export type ScreenName = 'home' | 'restaurant' | 'cart' | 'checkout' | 'orders';

export type PaymentMethodId = 'cod' | 'upi';

export interface DeliveryAddress {
  id: string;
  label: string;
  addressLine: string;
  area: string;
  landmark?: string;
  city: string;
  isSample: boolean;
}

export interface FoodCategory {
  id: string;
  name: string;
  image: string;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  description: string;
  price: number; // INR
  isVeg: boolean;
  isBestseller?: boolean;
  image?: string;
  inStock: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisines: string[];
  area: string;
  distanceKm: number;
  deliveryMinutes: string;
  rating: number | null;
  ratingCount?: string;
  costForTwo: number;
  image: string;
  categories: string[];
  isOpen: boolean;
  isSample: boolean;
  offerText?: string;
  menu: MenuItem[];
}

export interface CartItem {
  item: MenuItem;
  restaurantId: string;
  restaurantName: string;
  quantity: number;
}

export interface BillBreakdown {
  itemTotal: number;
  deliveryFee: number | null;
  platformFee: number | null;
  taxes: number | null;
  toPay: number | null;
  note: string;
}

export interface PaymentOption {
  id: PaymentMethodId;
  label: string;
  description: string;
  available: boolean;
  isSample: boolean;
}

export type OrderStatus =
  | 'SAMPLE_PLACED'
  | 'SAMPLE_PREPARING'
  | 'SAMPLE_DELIVERED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderRecord {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantImage: string;
  items: { name: string; quantity: number; price: number; isVeg: boolean }[];
  itemTotal: number;
  toPay: number;
  addressLabel: string;
  addressLine: string;
  paymentMethod: PaymentMethodId;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  isSample: boolean;
  trackUrl?: string;
  note?: string;
}

export interface TelegramUserPreview {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  languageCode?: string;
  /** Always false in the browser — initDataUnsafe is never trusted for auth. */
  isVerified: false;
}

export interface TelegramEnvironment {
  isInsideTelegram: boolean;
  platform: string;
  version: string;
  colorScheme: 'light' | 'dark';
  hasRawInitData: boolean;
  rawInitData: string;
  userPreview: TelegramUserPreview | null;
}

export interface AuthVerificationState {
  status: 'unconfigured' | 'idle' | 'verifying' | 'verified' | 'rejected' | 'error';
  message: string;
  verifiedUserId?: string;
}

export interface ProductionRequirement {
  id: string;
  title: string;
  detail: string;
  status: 'blocked_budget' | 'requires_approval' | 'requires_backend' | 'ready';
}
