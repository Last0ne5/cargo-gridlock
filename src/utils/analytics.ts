// Part 7 — Structured Analytics Instrumentation for Post-Launch Tuning

export type AnalyticsEventName =
  | 'level_start'
  | 'level_complete'
  | 'level_fail'
  | 'near_miss_shown'
  | 'ad_watched'
  | 'ad_declined'
  | 'booster_used'
  | 'credits_purchased'
  | 'subscription_started'
  | 'daily_challenge_complete'
  | 'streak_milestone';

export interface AnalyticsEventPayload {
  level_start: { level: number; attempt_number: number; mode?: string };
  level_complete: {
    level: number;
    lines_cleared: number;
    boosters_used: number;
    time_seconds: number;
  };
  level_fail: {
    level: number;
    board_occupancy_pct: number;
    attempt_number: number;
  };
  near_miss_shown: {
    level: number;
    occupancy_pct: number;
    gap_size: number;
  };
  ad_watched: {
    ad_type: 'rewarded' | 'interstitial';
    context: 'revival' | 'bonus_credits' | 'level_transition' | 'booster';
  };
  ad_declined: {
    context: 'revival' | 'bonus_credits' | 'booster';
  };
  booster_used: {
    booster_type: 'perfect_fit' | 'clear_3x3' | 'extra_slot' | 'skip_level' | 'rotate_pack';
    credit_cost: number;
    level: number;
  };
  credits_purchased: {
    sku: string;
    credits_received: number;
    price_usd: number;
  };
  subscription_started: {
    source: 'upsell_modal' | 'store';
  };
  daily_challenge_complete: {
    date: string;
    lines_cleared: number;
  };
  streak_milestone: {
    streak_day: number;
  };
}

const ANALYTICS_STORAGE_KEY = 'cargo_analytics_log';

export function trackEvent<K extends AnalyticsEventName>(
  eventName: K,
  properties: AnalyticsEventPayload[K]
): void {
  const entry = {
    event: eventName,
    timestamp: new Date().toISOString(),
    ...properties,
  };

  // Structured console log for grep / logcat / Firebase Analytics v2 bridge
  console.log(`[CARGO_ANALYTICS] ${JSON.stringify(entry)}`);

  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    const list: unknown[] = raw ? JSON.parse(raw) : [];
    list.push(entry);
    // Keep ring buffer of most recent 150 events
    while (list.length > 150) {
      list.shift();
    }
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues
  }
}
