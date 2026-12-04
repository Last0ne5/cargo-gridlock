// Section 1 & Part 7 — Maritime Analytics Instrumentation for Post-Launch Tuning

export type AnalyticsEventName =
  | 'level_start'
  | 'port_assignment_start'
  | 'level_complete'
  | 'manifest_cleared'
  | 'level_fail'
  | 'port_overloaded'
  | 'near_miss_shown'
  | 'ad_watched'
  | 'ad_declined'
  | 'booster_used'
  | 'dock_equipment_used'
  | 'credits_purchased'
  | 'harbor_credits_purchased'
  | 'subscription_started'
  | 'daily_challenge_complete'
  | 'daily_manifest_complete'
  | 'streak_milestone'
  | 'voyage_streak_milestone';

export interface AnalyticsEventPayload {
  level_start: { level: number; attempt_number: number; mode?: string };
  port_assignment_start: { port: number; attempt_number: number; mode?: string };
  level_complete: {
    level: number;
    lines_cleared: number;
    boosters_used: number;
    time_seconds: number;
  };
  manifest_cleared: {
    port: number;
    shipments_dispatched: number;
    cargo_tonnage: number;
    dock_equipment_used: number;
    time_seconds: number;
  };
  level_fail: {
    level: number;
    board_occupancy_pct: number;
    attempt_number: number;
  };
  port_overloaded: {
    port: number;
    deck_occupancy_pct: number;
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
  dock_equipment_used: {
    equipment_type: 'perfect_fit' | 'clear_3x3' | 'extra_slot' | 'skip_level' | 'rotate_pack';
    hc_cost: number;
    port: number;
  };
  credits_purchased: {
    sku: string;
    credits_received: number;
    price_usd: number;
  };
  harbor_credits_purchased: {
    sku: string;
    hc_received: number;
    price_usd: number;
  };
  subscription_started: {
    source: 'upsell_modal' | 'store';
  };
  daily_challenge_complete: {
    date: string;
    lines_cleared: number;
  };
  daily_manifest_complete: {
    date: string;
    shipments_dispatched: number;
  };
  streak_milestone: {
    streak_day: number;
  };
  voyage_streak_milestone: {
    voyage_day: number;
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

  console.log(`[CARGO_ANALYTICS] ${JSON.stringify(entry)}`);

  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    const list: unknown[] = raw ? JSON.parse(raw) : [];
    list.push(entry);
    while (list.length > 150) {
      list.shift();
    }
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues
  }
}
