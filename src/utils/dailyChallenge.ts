// Section 8 — Daily Manifest & Weekly Harbor League System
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
    hash |= 0;
  }
  return Math.abs(hash) || 123456789;
}

export function createSeededRNG(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyManifestNumber(dateStr: string = getTodayISO()): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const startOfYear = Date.UTC(y, 0, 0);
  const current = Date.UTC(y, m - 1, d);
  const dayOfYear = Math.floor((current - startOfYear) / (1000 * 60 * 60 * 24));
  return Math.max(1, dayOfYear);
}

export function getISOWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  return Math.max(1, Math.ceil((days + start.getDay() + 1) / 7));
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

export function generateDeterministicDailyBoard(dateStr: string = getTodayISO()): {
  grid: GridCell[][];
  initialTray: CargoPiece[];
} {
  const seed = hashCode(dateStr);
  const rng = createSeededRNG(seed);
  const grid = createEmptyGrid();

  const colors: CargoColorId[] = ['CYAN', 'AMBER', 'RUST', 'EMERALD', 'VIOLET', 'TITANIUM'];
  const ribs: RibStyle[] = ['CORRUGATED', 'TANK', 'BATTERY', 'HAZARD', 'TITANIUM'];

  let placed = 0;
  let attempts = 0;
  while (placed < 10 && attempts < 100) {
    attempts++;
    const r = Math.floor(rng() * GRID_SIZE);
    const c = Math.floor(rng() * GRID_SIZE);
    if (grid[r][c].occupied) continue;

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
// Weekly Harbor League (Local v1 + Scheduled Notifications)
// ============================================================================

const WEEKLY_STORAGE_KEY = 'cargo_weekly_leaderboard';

export interface WeeklyLeaderboardState {
  weekStartISO: string; // Monday YYYY-MM-DD
  weeklyLinesCleared: number;
  weeklyTonnage: number;
  bestSingleRunScore: number;
  notificationScheduledForWeek: boolean;
}

export interface LeaderboardRow {
  rank: number;
  captainName: string;
  rankTitle: string;
  linesCleared: number;
  tonnageThisWeek: number;
  isPlayer: boolean;
}

export function getCurrentMondayISO(): string {
  const now = new Date();
  const day = now.getDay();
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
      if (parsed.weekStartISO === currentMonday) {
        return {
          ...parsed,
          weeklyTonnage:
            typeof parsed.weeklyTonnage === 'number'
              ? parsed.weeklyTonnage
              : parsed.weeklyLinesCleared * 240,
        };
      }
    }
  } catch {
    // Ignore
  }

  const fresh: WeeklyLeaderboardState = {
    weekStartISO: currentMonday,
    weeklyLinesCleared: 0,
    weeklyTonnage: 0,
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

export function addWeeklyLinesCleared(
  lines: number,
  tonnageDelta: number = 0
): WeeklyLeaderboardState {
  const current = getWeeklyLeaderboardState();
  const updated: WeeklyLeaderboardState = {
    ...current,
    weeklyLinesCleared: current.weeklyLinesCleared + Math.max(0, lines),
    weeklyTonnage: current.weeklyTonnage + Math.max(0, tonnageDelta),
    bestSingleRunScore: Math.max(current.bestSingleRunScore, tonnageDelta),
  };
  try {
    localStorage.setItem(WEEKLY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function getWeeklyLeaderboardRows(playerRankTitle: string): LeaderboardRow[] {
  const state = getWeeklyLeaderboardState();
  const rivals: Array<{
    captainName: string;
    rankTitle: string;
    linesCleared: number;
    tonnageThisWeek: number;
  }> = [
    {
      captainName: 'Captain Vance (Rotterdam)',
      rankTitle: 'Harbor Master',
      linesCleared: 142,
      tonnageThisWeek: 34200,
    },
    {
      captainName: 'Captain Lin (Singapore)',
      rankTitle: 'Port Captain',
      linesCleared: 118,
      tonnageThisWeek: 24800,
    },
    {
      captainName: 'Captain Kael (Hamburg)',
      rankTitle: 'Freight Chief',
      linesCleared: 86,
      tonnageThisWeek: 15400,
    },
    {
      captainName: 'Captain Sato (Yokohama)',
      rankTitle: 'Stevedore',
      linesCleared: 54,
      tonnageThisWeek: 9200,
    },
    {
      captainName: 'Captain Reyes (Santos)',
      rankTitle: 'Deckhand',
      linesCleared: 28,
      tonnageThisWeek: 4600,
    },
  ];

  const playerTonnage =
    state.weeklyTonnage > 0 ? state.weeklyTonnage : state.weeklyLinesCleared * 240;

  const combined = [
    ...rivals.map((r) => ({ ...r, isPlayer: false })),
    {
      captainName: 'Captain Solanki (You)',
      rankTitle: playerRankTitle,
      linesCleared: state.weeklyLinesCleared,
      tonnageThisWeek: playerTonnage,
      isPlayer: true,
    },
  ].sort((a, b) => b.tonnageThisWeek - a.tonnageThisWeek);

  return combined.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}

export async function scheduleSundayRankReminder(): Promise<boolean> {
  const state = getWeeklyLeaderboardState();
  if (state.notificationScheduledForWeek) return true;

  const now = new Date();
  const day = now.getDay();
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
            title: 'Cargo Gridlock — Harbor League',
            body: "You're in the Top 3 this week — defend your Captain's Rank!",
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
