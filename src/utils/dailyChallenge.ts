// Part 2B — Daily Challenge & Weekly Leaderboard System
import { CargoColorId, CargoPiece, GridCell, RibStyle } from '../types/game';
import {
  canPieceFitAnywhere,
  CARGO_TEMPLATES,
  createEmptyGrid,
  GRID_SIZE,
} from './nearMissDirector';
import { getTodayISO } from './streakManager';

export const DAILY_CHALLENGE_TARGET_LINES = 8;
export const DAILY_CHALLENGE_CREDIT_REWARD = 50;

export function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash) || 123456789;
}

/**
 * Deterministic PRNG (Mulberry32) seeded by date hash.
 */
export function createSeededRNG(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyChallengeStorageKey(dateStr: string = getTodayISO()): string {
  return `daily_challenge_${dateStr}`;
}

export interface DailyChallengeRecord {
  date: string;
  attempted: boolean;
  completed: boolean;
  linesCleared: number;
  score: number;
}

export function getTodayDailyChallengeStatus(): DailyChallengeRecord {
  const today = getTodayISO();
  const key = getDailyChallengeStorageKey(today);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore
  }
  return {
    date: today,
    attempted: false,
    completed: false,
    linesCleared: 0,
    score: 0,
  };
}

export function saveTodayDailyChallengeStatus(
  record: Partial<DailyChallengeRecord>
): DailyChallengeRecord {
  const current = getTodayDailyChallengeStatus();
  const updated: DailyChallengeRecord = {
    ...current,
    ...record,
    date: current.date,
  };
  try {
    localStorage.setItem(
      getDailyChallengeStorageKey(current.date),
      JSON.stringify(updated)
    );
  } catch {
    // Ignore
  }
  return updated;
}

/**
 * Generates a deterministic starting 8x8 board and deterministic 3-piece tray
 * derived from today's calendar date string YYYY-MM-DD.
 */
export function generateDeterministicDailyBoard(dateStr: string = getTodayISO()): {
  grid: GridCell[][];
  initialTray: CargoPiece[];
} {
  const seed = hashCode(dateStr);
  const rng = createSeededRNG(seed);
  const grid = createEmptyGrid();

  const colors: CargoColorId[] = ['CYAN', 'AMBER', 'RUST', 'EMERALD', 'VIOLET', 'TITANIUM'];
  const ribs: RibStyle[] = ['CORRUGATED', 'TANK', 'BATTERY', 'HAZARD', 'TITANIUM'];

  // Place 10 deterministic pre-bolted cargo blocks so today's puzzle feels handcrafted
  let placed = 0;
  let attempts = 0;
  while (placed < 10 && attempts < 100) {
    attempts++;
    const r = Math.floor(rng() * GRID_SIZE);
    const c = Math.floor(rng() * GRID_SIZE);
    if (grid[r][c].occupied) continue;

    // Keep rows and columns from starting more than half full
    const rowOcc = grid[r].filter((cell) => cell.occupied).length;
    if (rowOcc >= 4) continue;

    const colorId = colors[Math.floor(rng() * colors.length)];
    const ribStyle = ribs[Math.floor(rng() * ribs.length)];

    grid[r][c] = {
      row: r,
      col: c,
      occupied: true,
      colorId,
      ribStyle,
      isAnchorCrate: placed < 5,
    };
    placed++;
  }

  const initialTray = generateDeterministicDailyTray(grid, dateStr, 1);
  return { grid, initialTray };
}

/**
 * Generates a deterministic 3-piece tray for tray #N of today's daily challenge.
 */
export function generateDeterministicDailyTray(
  grid: GridCell[][],
  dateStr: string = getTodayISO(),
  trayNumber: number = 1
): CargoPiece[] {
  const seed = hashCode(`${dateStr}_tray_${trayNumber}`);
  const rng = createSeededRNG(seed);

  const fittingPool = CARGO_TEMPLATES.filter((t) => canPieceFitAnywhere(grid, t.matrix));
  const pool = fittingPool.length > 0 ? fittingPool : CARGO_TEMPLATES;

  const pieces: CargoPiece[] = [];
  for (let i = 0; i < 3; i++) {
    const template = pool[Math.floor(rng() * pool.length)];
    pieces.push({
      ...template,
      id: `daily_${dateStr}_${trayNumber}_${i}`,
      canFitOnBoard: canPieceFitAnywhere(grid, template.matrix),
    });
  }
  return pieces;
}

// ============================================================================
// Weekly Leaderboard (Local v1 + Sunday 18:00 Local Notification Reminder)
// ============================================================================

const WEEKLY_STORAGE_KEY = 'cargo_weekly_leaderboard';

export interface WeeklyLeaderboardState {
  weekStartISO: string; // Monday YYYY-MM-DD
  weeklyLinesCleared: number;
  bestSingleRunScore: number;
  notificationScheduledForWeek: boolean;
}

export interface LeaderboardRow {
  rank: number;
  captainName: string;
  rankTitle: string;
  linesCleared: number;
  isPlayer: boolean;
}

/**
 * Returns the Monday (00:00 local time) ISO string for the current week.
 */
export function getCurrentMondayISO(): string {
  const now = new Date();
  const day = now.getDay(); // 0 is Sunday, 1 is Monday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeeklyLeaderboardState(): WeeklyLeaderboardState {
  const currentMonday = getCurrentMondayISO();
  try {
    const raw = localStorage.getItem(WEEKLY_STORAGE_KEY);
    if (raw) {
      const parsed: WeeklyLeaderboardState = JSON.parse(raw);
      // Reset every Monday 00:00 local time
      if (parsed.weekStartISO === currentMonday) {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }

  const fresh: WeeklyLeaderboardState = {
    weekStartISO: currentMonday,
    weeklyLinesCleared: 0,
    bestSingleRunScore: 0,
    notificationScheduledForWeek: false,
  };
  try {
    localStorage.setItem(WEEKLY_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}

export function addWeeklyLinesCleared(lines: number, runScore: number = 0): WeeklyLeaderboardState {
  const current = getWeeklyLeaderboardState();
  const updated: WeeklyLeaderboardState = {
    ...current,
    weeklyLinesCleared: current.weeklyLinesCleared + Math.max(0, lines),
    bestSingleRunScore: Math.max(current.bestSingleRunScore, runScore),
  };
  try {
    localStorage.setItem(WEEKLY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

/**
 * Builds the Weekly Leaderboard table with the player's own score
 * and harbor division rivals (placeholder rows for future v2 server scores).
 */
export function getWeeklyLeaderboardRows(playerRankTitle: string): LeaderboardRow[] {
  const state = getWeeklyLeaderboardState();
  const rivals: Array<{ captainName: string; rankTitle: string; linesCleared: number }> = [
    { captainName: 'Capt. Vance (Rotterdam)', rankTitle: 'Harbor Master', linesCleared: 142 },
    { captainName: 'Chief Lin (Singapore)', rankTitle: 'Port Captain', linesCleared: 118 },
    { captainName: 'Bosun Kael (Hamburg)', rankTitle: 'Freight Chief', linesCleared: 86 },
    { captainName: 'Mate Sato (Yokohama)', rankTitle: 'Stevedore', linesCleared: 54 },
    { captainName: 'Deckhand Reyes (Santos)', rankTitle: 'Deckhand', linesCleared: 28 },
  ];

  const combined = [
    ...rivals.map((r) => ({ ...r, isPlayer: false })),
    {
      captainName: 'YOU (Captain)',
      rankTitle: playerRankTitle,
      linesCleared: state.weeklyLinesCleared,
      isPlayer: true,
    },
  ].sort((a, b) => b.linesCleared - a.linesCleared);

  return combined.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}

/**
 * Schedules a local notification at Sunday 18:00:
 * "You're in the Top 3 this week — defend your rank!"
 * Uses Capacitor Local Notifications plugin on Android or Web Notification API fallback.
 */
export async function scheduleSundayRankReminder(): Promise<boolean> {
  const state = getWeeklyLeaderboardState();
  if (state.notificationScheduledForWeek) return true;

  const now = new Date();
  const day = now.getDay(); // 0 = Sunday
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  const sunday18 = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilSunday,
    18,
    0,
    0
  );
  if (sunday18.getTime() <= now.getTime()) {
    sunday18.setDate(sunday18.getDate() + 7);
  }

  const win = window as unknown as {
    Capacitor?: {
      Plugins?: {
        LocalNotifications?: {
          requestPermissions?: () => Promise<{ display: string }>;
          schedule?: (opts: {
            notifications: Array<{
              id: number;
              title: string;
              body: string;
              schedule: { at: Date };
            }>;
          }) => Promise<unknown>;
        };
      };
    };
  };

  try {
    if (win.Capacitor?.Plugins?.LocalNotifications?.schedule) {
      await win.Capacitor.Plugins.LocalNotifications.requestPermissions?.();
      await win.Capacitor.Plugins.LocalNotifications.schedule({
        notifications: [
          {
            id: 7001,
            title: 'Cargo Gridlock — Weekly League',
            body: "You're in the Top 3 this week — defend your rank!",
            schedule: { at: sunday18 },
          },
        ],
      });
    } else if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  } catch {
    // Ignore permission errors
  }

  const updated: WeeklyLeaderboardState = {
    ...state,
    notificationScheduledForWeek: true,
  };
  try {
    localStorage.setItem(WEEKLY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return true;
}
