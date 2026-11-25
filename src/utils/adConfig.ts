// Part 5 — AdMob Integration & Interstitial Cooldown Rules
import { trackEvent } from './analytics';

export interface AdConfigSpec {
  rewardedVideoAdUnitId: string;
  interstitialAdUnitId: string;
}

// Test IDs for development/preview; replace with production AdMob IDs before Play Store production promotion
export const AD_CONFIG: AdConfigSpec = {
  rewardedVideoAdUnitId: 'ca-app-pub-3940256099942544/5224354917', // Google test rewarded ID
  interstitialAdUnitId: 'ca-app-pub-3940256099942544/1033173712', // Google test interstitial ID
};

let lastRewardedAdWatchedTimestamp = 0;
let sessionAdsWatchedCount = 0;

export function getSessionAdsWatchedCount(): number {
  return sessionAdsWatchedCount;
}

export function recordRewardedAdWatched(
  context: 'revival' | 'bonus_credits' | 'booster'
): { sessionTotal: number; shouldTriggerUpsell: boolean } {
  lastRewardedAdWatchedTimestamp = Date.now();
  sessionAdsWatchedCount += 1;

  trackEvent('ad_watched', {
    ad_type: 'rewarded',
    context,
  });

  // Trigger Harbor Master Pass upsell when player watches 3+ ads in a single session
  return {
    sessionTotal: sessionAdsWatchedCount,
    shouldTriggerUpsell: sessionAdsWatchedCount >= 3,
  };
}

export function recordInterstitialAdWatched(): void {
  trackEvent('ad_watched', {
    ad_type: 'interstitial',
    context: 'level_transition',
  });
}

/**
 * Part 5 — Interstitial Ad Placement Rules:
 * - Only show after every 3rd level completion (never on game-over — game-over is for rewarded revival)
 * - Never show if player watched a rewarded ad in the last 90 seconds
 * - Never show if `isSubscriber === true`
 */
export function shouldShowInterstitialAd(
  levelsCompletedInSession: number,
  isSubscriber: boolean
): boolean {
  if (isSubscriber) return false;
  if (levelsCompletedInSession <= 0 || levelsCompletedInSession % 3 !== 0) {
    return false;
  }
  const secondsSinceRewarded = (Date.now() - lastRewardedAdWatchedTimestamp) / 1000;
  if (lastRewardedAdWatchedTimestamp > 0 && secondsSinceRewarded < 90) {
    return false;
  }
  return true;
}

/**
 * Attempts to invoke native Capacitor AdMob rewarded video if running inside the Android shell;
 * returns `true` if native ad completed directly, or `false` so the interactive web/PWA fallback modal plays.
 */
export async function tryShowNativeRewardedAd(): Promise<boolean> {
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        AdMob?: {
          prepareRewardVideoAd?: (opts: { adId: string }) => Promise<unknown>;
          showRewardVideoAd?: () => Promise<unknown>;
        };
      };
    };
  };

  if (
    win.Capacitor?.isNativePlatform?.() &&
    win.Capacitor?.Plugins?.AdMob?.prepareRewardVideoAd &&
    win.Capacitor?.Plugins?.AdMob?.showRewardVideoAd
  ) {
    try {
      await win.Capacitor.Plugins.AdMob.prepareRewardVideoAd({
        adId: AD_CONFIG.rewardedVideoAdUnitId,
      });
      await win.Capacitor.Plugins.AdMob.showRewardVideoAd();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
