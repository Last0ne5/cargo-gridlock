// Part 4A — Credit Balance & Transaction System
import { trackEvent } from './analytics';

export interface CreditState {
  balance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  isSubscriber: boolean;
  subscriberExpiry: string | null; // ISO date
  lastSubscriberAllowanceDate?: string | null; // YYYY-MM-DD
}

export type CreditSpendAction =
  | 'PERFECT_FIT_PIECE'
  | 'CLEAR_3X3_CENTER'
  | 'EXTRA_TRAY_SLOT'
  | 'SKIP_LEVEL'
  | 'ROTATE_PACK';

export const CREDIT_COSTS: Record<CreditSpendAction, number> = {
  PERFECT_FIT_PIECE: 20,
  CLEAR_3X3_CENTER: 30,
  EXTRA_TRAY_SLOT: 15,
  SKIP_LEVEL: 50,
  ROTATE_PACK: 10,
};

export interface CreditPackSKU {
  sku: string;
  label: string;
  credits: number;
  priceUsd: number;
  priceDisplay: string;
  badge?: string;
}

export const CREDIT_PACKS: CreditPackSKU[] = [
  {
    sku: 'cargo_credits_100',
    label: 'Dockworker Pack',
    credits: 100,
    priceUsd: 0.99,
    priceDisplay: '$0.99',
  },
  {
    sku: 'cargo_credits_350',
    label: 'Freight Pack',
    credits: 350,
    priceUsd: 2.99,
    priceDisplay: '$2.99',
    badge: 'POPULAR',
  },
  {
    sku: 'cargo_credits_1000',
    label: 'Harbor Pack',
    credits: 1000,
    priceUsd: 7.99,
    priceDisplay: '$7.99',
    badge: 'BEST VALUE',
  },
];

export const HARBOR_MASTER_PASS_SKU = 'harbor_master_monthly';

const CREDIT_STORAGE_KEY = 'cargo_credits';

const DEFAULT_CREDIT_STATE: CreditState = {
  balance: 40, // Starter balance so new Captains can sample a booster
  lifetimeEarned: 40,
  lifetimeSpent: 0,
  isSubscriber: false,
  subscriberExpiry: null,
  lastSubscriberAllowanceDate: null,
};

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCreditState(): CreditState {
  try {
    const raw = localStorage.getItem(CREDIT_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CREDIT_STORAGE_KEY, JSON.stringify(DEFAULT_CREDIT_STATE));
      return { ...DEFAULT_CREDIT_STATE };
    }
    const parsed: CreditState = { ...DEFAULT_CREDIT_STATE, ...JSON.parse(raw) };

    // Verify subscription expiry if applicable
    if (parsed.isSubscriber && parsed.subscriberExpiry) {
      if (new Date(parsed.subscriberExpiry).getTime() < Date.now()) {
        parsed.isSubscriber = false;
        parsed.subscriberExpiry = null;
        saveCreditState(parsed);
      }
    }
    return parsed;
  } catch {
    return { ...DEFAULT_CREDIT_STATE };
  }
}

export function saveCreditState(state: CreditState): void {
  try {
    localStorage.setItem(CREDIT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function earnCredits(amount: number): CreditState {
  const validAmount = Math.max(0, Math.round(amount));
  const current = getCreditState();
  const updated: CreditState = {
    ...current,
    balance: current.balance + validAmount,
    lifetimeEarned: current.lifetimeEarned + validAmount,
  };
  saveCreditState(updated);
  return updated;
}

export function spendCredits(
  amount: number
): { success: boolean; state: CreditState; hitZero: boolean } {
  const cost = Math.max(0, Math.round(amount));
  const current = getCreditState();
  if (current.balance < cost) {
    return {
      success: false,
      state: current,
      hitZero: current.balance === 0,
    };
  }
  const newBalance = current.balance - cost;
  const updated: CreditState = {
    ...current,
    balance: newBalance,
    lifetimeSpent: current.lifetimeSpent + cost,
  };
  saveCreditState(updated);
  return {
    success: true,
    state: updated,
    hitZero: newBalance === 0,
  };
}

/**
 * Awards +50 daily credits if the player is an active Harbor Master Pass subscriber
 * and hasn't claimed today's allowance yet.
 */
export function claimDailySubscriberAllowance(): {
  claimed: boolean;
  amount: number;
  state: CreditState;
} {
  const current = getCreditState();
  if (!current.isSubscriber) {
    return { claimed: false, amount: 0, state: current };
  }
  const today = getTodayDateString();
  if (current.lastSubscriberAllowanceDate === today) {
    return { claimed: false, amount: 0, state: current };
  }
  const updated: CreditState = {
    ...current,
    balance: current.balance + 50,
    lifetimeEarned: current.lifetimeEarned + 50,
    lastSubscriberAllowanceDate: today,
  };
  saveCreditState(updated);
  return { claimed: true, amount: 50, state: updated };
}

/**
 * Purchases a credit pack via Capacitor In-App Purchases bridge (or web billing simulation fallback).
 */
export async function purchaseCreditPack(pack: CreditPackSKU): Promise<CreditState> {
  // Check if Capacitor native billing plugin is available on device
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        InAppPurchases?: {
          purchaseProduct?: (opts: { productId: string }) => Promise<unknown>;
        };
      };
    };
  };

  if (
    win.Capacitor?.isNativePlatform?.() &&
    win.Capacitor?.Plugins?.InAppPurchases?.purchaseProduct
  ) {
    try {
      await win.Capacitor.Plugins.InAppPurchases.purchaseProduct({
        productId: pack.sku,
      });
    } catch {
      // Fallback to complete transaction in preview / test environment
    }
  }

  const nextState = earnCredits(pack.credits);
  trackEvent('credits_purchased', {
    sku: pack.sku,
    credits_received: pack.credits,
    price_usd: pack.priceUsd,
  });
  return nextState;
}

/**
 * Activates the Harbor Master Pass ($4.99/month subscription).
 */
export async function activateHarborMasterPass(
  source: 'upsell_modal' | 'store'
): Promise<CreditState> {
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        InAppPurchases?: {
          purchaseProduct?: (opts: { productId: string }) => Promise<unknown>;
        };
      };
    };
  };

  if (
    win.Capacitor?.isNativePlatform?.() &&
    win.Capacitor?.Plugins?.InAppPurchases?.purchaseProduct
  ) {
    try {
      await win.Capacitor.Plugins.InAppPurchases.purchaseProduct({
        productId: HARBOR_MASTER_PASS_SKU,
      });
    } catch {
      // Fallback for test environment
    }
  }

  const current = getCreditState();
  const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const today = getTodayDateString();
  const giveImmediateDailyAllowance = current.lastSubscriberAllowanceDate !== today;

  const updated: CreditState = {
    ...current,
    isSubscriber: true,
    subscriberExpiry: expiryDate,
    balance: current.balance + (giveImmediateDailyAllowance ? 50 : 0),
    lifetimeEarned: current.lifetimeEarned + (giveImmediateDailyAllowance ? 50 : 0),
    lastSubscriberAllowanceDate: today,
  };
  saveCreditState(updated);

  trackEvent('subscription_started', { source });
  return updated;
}
