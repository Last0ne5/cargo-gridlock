// Part 3 — Difficulty Curve, Remote Config Override, Sawtooth Breathing Room & Endless Self-Calibration

export interface LevelDifficultyConfig {
  levelRange: [number, number]; // inclusive [min, max]
  squeezeThreshold: number; // board occupancy % that triggers Squeeze phase (0.0–1.0)
  nearMissGapSize: number; // how many sockets short the near-miss piece is (1–3)
  postAdEuphoriaTrayCount: number; // how many trays of "easy" pieces after ad watch
  pieceWeightDistribution: {
    light: number; // probability weight (sums to 1.0)
    medium: number;
    heavy: number;
  };
}

export const LEVEL_SCORE_TIERS: Array<{
  levelRange: [number, number];
  label: string;
  targetScore: number;
}> = [
  { levelRange: [1, 20], label: 'Levels 1 – 20', targetScore: 5000 },
  { levelRange: [21, 50], label: 'Levels 21 – 50', targetScore: 10000 },
  { levelRange: [51, 80], label: 'Levels 51 – 80', targetScore: 15000 },
  { levelRange: [81, 100], label: 'Levels 81 – 100', targetScore: 20000 },
];

export function getTargetScoreForLevel(levelNumber: number): number {
  if (levelNumber <= 20) return 5000;
  if (levelNumber <= 50) return 10000;
  if (levelNumber <= 80) return 15000;
  return 20000;
}

export const DEFAULT_DIFFICULTY_CURVE: LevelDifficultyConfig[] = [
  {
    levelRange: [1, 20],
    squeezeThreshold: 0.90,
    nearMissGapSize: 3,
    postAdEuphoriaTrayCount: 4,
    pieceWeightDistribution: { light: 0.70, medium: 0.25, heavy: 0.05 },
  },
  {
    levelRange: [21, 50],
    squeezeThreshold: 0.80,
    nearMissGapSize: 2,
    postAdEuphoriaTrayCount: 3,
    pieceWeightDistribution: { light: 0.50, medium: 0.35, heavy: 0.15 },
  },
  {
    levelRange: [51, 80],
    squeezeThreshold: 0.70,
    nearMissGapSize: 2,
    postAdEuphoriaTrayCount: 3,
    pieceWeightDistribution: { light: 0.35, medium: 0.40, heavy: 0.25 },
  },
  {
    levelRange: [81, 100],
    squeezeThreshold: 0.60,
    nearMissGapSize: 1,
    postAdEuphoriaTrayCount: 2,
    pieceWeightDistribution: { light: 0.20, medium: 0.40, heavy: 0.40 },
  },
  {
    levelRange: [101, 9999],
    squeezeThreshold: 0.52,
    nearMissGapSize: 1,
    postAdEuphoriaTrayCount: 2,
    pieceWeightDistribution: { light: 0.10, medium: 0.35, heavy: 0.55 },
  },
];

const REMOTE_CONFIG_URL = 'https://your-cdn.com/cargo-config/difficulty.json';
const REMOTE_CACHE_KEY = 'cargo_difficulty_curve_cache';
const BREATHING_ROOM_KEY = 'cargo_breathing_room_levels';
const ENDLESS_HISTORY_KEY = 'cargo_endless_occupancy_history';

let activeDifficultyCurve: LevelDifficultyConfig[] = [...DEFAULT_DIFFICULTY_CURVE];

// Load cached remote config immediately on module init
try {
  const cached = localStorage.getItem(REMOTE_CACHE_KEY);
  if (cached) {
    const parsed = JSON.parse(cached);
    if (Array.isArray(parsed) && parsed.length > 0) {
      activeDifficultyCurve = parsed;
    }
  }
} catch {
  // Fallback to hardcoded defaults
}

/**
 * Part 3A — Remote override with 2-second timeout & localStorage offline cache.
 */
export async function initRemoteDifficultyConfig(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const response = await fetch(REMOTE_CONFIG_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const remoteCurve = await response.json();
      if (Array.isArray(remoteCurve) && remoteCurve.length > 0) {
        activeDifficultyCurve = remoteCurve;
        localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(remoteCurve));
      }
    }
  } catch {
    // Silently use cached or hardcoded defaults on timeout/failure
  } finally {
    clearTimeout(timeout);
  }
}

export function getConfigForLevel(levelNumber: number): LevelDifficultyConfig {
  const clamped = Math.max(1, levelNumber);
  for (const band of activeDifficultyCurve) {
    if (clamped >= band.levelRange[0] && clamped <= band.levelRange[1]) {
      return band;
    }
  }
  return activeDifficultyCurve[activeDifficultyCurve.length - 1];
}

/**
 * Part 3B — Sawtooth Pattern (Breathe After Spikes)
 * After any level where the player used a booster or watched a revival ad,
 * the next 3 levels use a difficulty band one step easier.
 */
export function getBreathingRoomRemaining(): number {
  try {
    return Math.max(0, Number(localStorage.getItem(BREATHING_ROOM_KEY) || '0'));
  } catch {
    return 0;
  }
}

export function activateSawtoothBreathingRoom(levelsCount: number = 3): void {
  try {
    localStorage.setItem(BREATHING_ROOM_KEY, String(levelsCount));
  } catch {
    // Ignore storage errors
  }
}

export function consumeEffectiveLevelConfig(currentLevel: number): LevelDifficultyConfig {
  const remaining = getBreathingRoomRemaining();
  if (remaining > 0) {
    try {
      localStorage.setItem(BREATHING_ROOM_KEY, String(remaining - 1));
    } catch {
      // Ignore
    }
    return getConfigForLevel(Math.max(1, currentLevel - 25)); // One band easier
  }
  return getConfigForLevel(currentLevel);
}

export function peekEffectiveLevelConfig(currentLevel: number): LevelDifficultyConfig {
  const remaining = getBreathingRoomRemaining();
  if (remaining > 0) {
    return getConfigForLevel(Math.max(1, currentLevel - 25));
  }
  return getConfigForLevel(currentLevel);
}

/**
 * Part 3C — Classic Endless Mode Self-Calibrating Difficulty
 * Tracks rolling 5-game average of peak board occupancy % reached before game-over:
 * - < 60%: Band 1 config
 * - 60–75%: Band 2 config
 * - 75–85%: Band 3 config
 * - > 85%: Band 4 config
 */
export function recordEndlessPeakOccupancy(peakOccupancyPercent: number): void {
  try {
    const raw = localStorage.getItem(ENDLESS_HISTORY_KEY);
    const history: number[] = raw ? JSON.parse(raw) : [];
    history.push(Math.max(0, Math.min(100, peakOccupancyPercent)));
    while (history.length > 5) {
      history.shift();
    }
    localStorage.setItem(ENDLESS_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore
  }
}

export function getEndlessCalibratedConfig(): LevelDifficultyConfig {
  try {
    const raw = localStorage.getItem(ENDLESS_HISTORY_KEY);
    const history: number[] = raw ? JSON.parse(raw) : [];
    if (history.length === 0) {
      return activeDifficultyCurve[0]; // Band 1 for brand-new players
    }
    const avg = history.reduce((sum, v) => sum + v, 0) / history.length;
    if (avg < 60) return activeDifficultyCurve[0]; // Band 1
    if (avg <= 75) return activeDifficultyCurve[1] || activeDifficultyCurve[0]; // Band 2
    if (avg <= 85) return activeDifficultyCurve[2] || activeDifficultyCurve[0]; // Band 3
    return activeDifficultyCurve[3] || activeDifficultyCurve[0]; // Band 4
  } catch {
    return activeDifficultyCurve[0];
  }
}
