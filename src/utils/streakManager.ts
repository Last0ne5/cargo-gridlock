// Part 2A — Daily Login Streak System
import { ContainerSkinId } from '../types/game';
import { trackEvent } from './analytics';

export interface StreakState {
  lastLoginDate: string; // ISO date string YYYY-MM-DD
  currentStreak: number;
  longestStreak: number;
}

export interface StreakRewardSpec {
  streakDay: number;
  credits: number;
  bonusLabel: string | null;
  unlockedSkin?: ContainerSkinId;
  unlockedBadge?: string;
}

const STREAK_STORAGE_KEY = 'cargo_streak';

export const STREAK_REWARD_TABLE: StreakRewardSpec[] = [
  { streakDay: 1, credits: 10, bonusLabel: null },
  { streakDay: 2, credits: 15, bonusLabel: null },
  { streakDay: 3, credits: 20, bonusLabel: null },
  { streakDay: 4, credits: 25, bonusLabel: null },
  { streakDay: 5, credits: 35, bonusLabel: null },
  { streakDay: 6, credits: 40, bonusLabel: null },
  {
    streakDay: 7,
    credits: 75,
    bonusLabel: 'Unlock "Rust Bucket" container skin',
    unlockedSkin: 'RUST_BUCKET',
  },
  {
    streakDay: 14,
    credits: 150,
    bonusLabel: 'Unlock "Arctic Freeze" deck theme',
    unlockedSkin: 'ARCTIC_FREEZE',
  },
  {
    streakDay: 30,
    credits: 300,
    bonusLabel: 'Unlock "Gold Manifest" title badge',
    unlockedSkin: 'GOLD_MANIFEST',
    unlockedBadge: 'Gold Manifest',
  },
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysBetweenDates(dateA: string, dateB: string): number {
  const [yA, mA, dA] = dateA.split('-').map(Number);
  const [yB, mB, dB] = dateB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcB - utcA) / (1000 * 60 * 60 * 24));
}

export function getRewardForStreakDay(streakDay: number): StreakRewardSpec {
  // Exact milestone match for 14 or 30
  if (streakDay === 30) {
    return STREAK_REWARD_TABLE.find((r) => r.streakDay === 30)!;
  }
  if (streakDay === 14) {
    return STREAK_REWARD_TABLE.find((r) => r.streakDay === 14)!;
  }
  // Cycle 1–7 reward tiers for regular days
  const cycleDay = ((Math.max(1, streakDay) - 1) % 7) + 1;
  const match = STREAK_REWARD_TABLE.find((r) => r.streakDay === cycleDay);
  return match || STREAK_REWARD_TABLE[0];
}

export function getStreakState(): StreakState {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      return {
        lastLoginDate: '',
        currentStreak: 0,
        longestStreak: 0,
      };
    }
    return JSON.parse(raw);
  } catch {
    return {
      lastLoginDate: '',
      currentStreak: 0,
      longestStreak: 0,
    };
  }
}

/**
 * Evaluates today's login against `lastLoginDate`.
 * If it is a new day, updates `cargo_streak` and returns `isNewDayLogin: true`
 * along with the reward to show in `DailyStreakModal.tsx`.
 */
export function checkAndAdvanceDailyStreak(): {
  isNewDayLogin: boolean;
  state: StreakState;
  reward: StreakRewardSpec;
} {
  const today = getTodayISO();
  const prev = getStreakState();

  if (prev.lastLoginDate === today && prev.currentStreak > 0) {
    return {
      isNewDayLogin: false,
      state: prev,
      reward: getRewardForStreakDay(prev.currentStreak),
    };
  }

  let nextStreak = 1;
  if (prev.lastLoginDate) {
    const diffDays = getDaysBetweenDates(prev.lastLoginDate, today);
    if (diffDays === 1) {
      nextStreak = prev.currentStreak + 1;
    } else if (diffDays <= 0) {
      nextStreak = Math.max(1, prev.currentStreak);
    } else {
      nextStreak = 1;
    }
  }

  const nextLongest = Math.max(prev.longestStreak || 0, nextStreak);
  const updated: StreakState = {
    lastLoginDate: today,
    currentStreak: nextStreak,
    longestStreak: nextLongest,
  };

  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }

  if ([3, 7, 14, 30].includes(nextStreak) || nextStreak % 7 === 0) {
    trackEvent('streak_milestone', { streak_day: nextStreak });
  }

  return {
    isNewDayLogin: true,
    state: updated,
    reward: getRewardForStreakDay(nextStreak),
  };
}
