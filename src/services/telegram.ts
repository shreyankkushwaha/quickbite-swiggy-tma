import WebApp from '@twa-dev/sdk';
import type { TelegramEnvironment, TelegramUserPreview } from '../types';

/**
 * Safely read and wrap Telegram Mini App runtime context.
 *
 * SECURITY RULE:
 * `initDataUnsafe` is ONLY used for harmless UI display preview (e.g. greeting
 * by first name). NEVER trust `initDataUnsafe.user.id` for authorization,
 * allowlisting, or accessing orders. Real verification must occur server-side
 * using `rawInitData` + HMAC-SHA256 with the Telegram bot token.
 */
function getRawWebApp() {
  try {
    if (typeof window === 'undefined') return null;
    // Prefer SDK instance; verify Telegram actually populated initData or a known platform
    if (WebApp && typeof WebApp.ready === 'function') {
      return WebApp;
    }
    return null;
  } catch {
    return null;
  }
}

export function detectTelegramEnvironment(): TelegramEnvironment {
  const wa = getRawWebApp();
  const rawInitData = wa?.initData ?? '';
  const platform: string = wa?.platform ?? 'unknown';
  const version = wa?.version ?? '0.0';
  const colorScheme = wa?.colorScheme === 'dark' ? 'dark' : 'light';

  // Outside Telegram, @twa-dev/sdk reports platform="unknown" and empty initData.
  // Checking both catches desktop/mobile web browsers accurately.
  const isInsideTelegram =
    rawInitData.length > 0 ||
    (platform !== 'unknown' && platform !== 'web' && platform !== '');

  let userPreview: TelegramUserPreview | null = null;
  const unsafeUser = wa?.initDataUnsafe?.user;
  if (unsafeUser && typeof unsafeUser.id === 'number') {
    userPreview = {
      id: unsafeUser.id,
      firstName: unsafeUser.first_name ?? 'Telegram User',
      lastName: unsafeUser.last_name,
      username: unsafeUser.username,
      languageCode: unsafeUser.language_code,
      isVerified: false, // Always unverified on client
    };
  }

  return {
    isInsideTelegram,
    platform,
    version,
    colorScheme,
    hasRawInitData: rawInitData.length > 0,
    rawInitData,
    userPreview,
  };
}

export function initTelegramMiniApp(): void {
  const wa = getRawWebApp();
  if (!wa) return;
  try {
    wa.ready();
    wa.expand();
    if (typeof wa.setHeaderColor === 'function') {
      wa.setHeaderColor('#FFFFFF');
    }
    if (typeof wa.setBackgroundColor === 'function') {
      wa.setBackgroundColor('#F6F6F3');
    }
  } catch {
    // Gracefully ignore unsupported methods in older WebView versions or regular browsers
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' = 'light'): void {
  const wa = getRawWebApp();
  try {
    if (!wa?.HapticFeedback) return;
    if (type === 'success' || type === 'warning') {
      wa.HapticFeedback.notificationOccurred(type);
    } else {
      wa.HapticFeedback.impactOccurred(type);
    }
  } catch {
    // No-op outside Telegram
  }
}

export function syncTelegramBackButton(visible: boolean, onBack: () => void): () => void {
  const wa = getRawWebApp();
  if (!wa?.BackButton) return () => {};
  try {
    if (visible) {
      wa.BackButton.onClick(onBack);
      wa.BackButton.show();
    } else {
      wa.BackButton.hide();
    }
  } catch {
    return () => {};
  }
  return () => {
    try {
      wa.BackButton.offClick(onBack);
    } catch {
      // No-op
    }
  };
}

export function openExternalLink(url: string): void {
  const wa = getRawWebApp();
  try {
    if (wa && typeof wa.openLink === 'function' && wa.platform !== 'unknown') {
      wa.openLink(url);
      return;
    }
  } catch {
    // Fallback to standard browser tab
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
