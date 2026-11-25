// Part 6 — Meta-Progression (Cargo Manifest Collection, Captain Ranks & Skins)
import { ContainerSkinId } from '../types/game';

export interface PlayerProgression {
  captainRank: number; // 1–50
  totalLinesCleared: number;
  totalGamesPlayed: number;
  unlockedSkins: ContainerSkinId[];
  activeSkin: ContainerSkinId;
  cargoManifest: string[]; // IDs of unique cargo types (all 19 shapes) ever placed
  shapePlacementCounts: Record<string, number>;
  badges: string[];
  completedLevels: number[];
}

export interface CaptainRankTier {
  minLines: number;
  maxLines: number;
  title: string;
  badgeColor: string;
}

export const CAPTAIN_RANK_TIERS: CaptainRankTier[] = [
  { minLines: 0, maxLines: 99, title: 'Deckhand', badgeColor: '#94A3B8' },
  { minLines: 100, maxLines: 499, title: 'Stevedore', badgeColor: '#38BDF8' },
  { minLines: 500, maxLines: 1499, title: 'Freight Chief', badgeColor: '#34D399' },
  { minLines: 1500, maxLines: 4999, title: 'Port Captain', badgeColor: '#A78BFA' },
  { minLines: 5000, maxLines: 14999, title: 'Harbor Master', badgeColor: '#F59E0B' },
  { minLines: 15000, maxLines: 999999999, title: 'Admiral of the Fleet', badgeColor: '#FACC15' },
];

export interface SkinMetadata {
  id: ContainerSkinId;
  name: string;
  unlockRequirement: string;
  description: string;
}

export const CONTAINER_SKINS: SkinMetadata[] = [
  {
    id: 'STANDARD_FLEET',
    name: 'Standard Fleet',
    unlockRequirement: 'Default Issue',
    description: 'High-contrast maritime ISO steel containers.',
  },
  {
    id: 'RUST_BUCKET',
    name: 'Rust Bucket',
    unlockRequirement: '7-Day Login Streak',
    description: 'Weathered deep-sea freight patina with oxidized copper ribs.',
  },
  {
    id: 'ARCTIC_FREEZE',
    name: 'Arctic Freeze',
    unlockRequirement: '14-Day Login Streak',
    description: 'Cryo-insulated polar deck finish with frost-cyan lock castings.',
  },
  {
    id: 'GOLD_MANIFEST',
    name: 'Gold Manifest',
    unlockRequirement: '30-Day Streak or Harbor Master Pass',
    description: '24K gilded bullion containers with brushed titanium locks.',
  },
];

const PROGRESSION_STORAGE_KEY = 'cargo_progression';

const DEFAULT_PROGRESSION: PlayerProgression = {
  captainRank: 1,
  totalLinesCleared: 0,
  totalGamesPlayed: 0,
  unlockedSkins: ['STANDARD_FLEET'],
  activeSkin: 'STANDARD_FLEET',
  cargoManifest: [],
  shapePlacementCounts: {},
  badges: [],
  completedLevels: [],
};

export function getCaptainRankTier(totalLinesCleared: number): CaptainRankTier {
  const lines = Math.max(0, totalLinesCleared);
  for (const tier of CAPTAIN_RANK_TIERS) {
    if (lines >= tier.minLines && lines <= tier.maxLines) {
      return tier;
    }
  }
  return CAPTAIN_RANK_TIERS[CAPTAIN_RANK_TIERS.length - 1];
}

export function computeNumericCaptainRank(totalLinesCleared: number): number {
  return Math.min(50, Math.max(1, Math.floor(totalLinesCleared / 50) + 1));
}

export function getProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(DEFAULT_PROGRESSION));
      return { ...DEFAULT_PROGRESSION };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESSION,
      ...parsed,
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? parsed.unlockedSkins
        : ['STANDARD_FLEET'],
      cargoManifest: Array.isArray(parsed.cargoManifest) ? parsed.cargoManifest : [],
      shapePlacementCounts: parsed.shapePlacementCounts || {},
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESSION };
  }
}

export function saveProgression(prog: PlayerProgression): void {
  try {
    localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore
  }
}

/**
 * Records a shape placement and any lines cleared, detecting if the player
 * crossed a Captain Rank title threshold.
 */
export function recordPlacementAndLines(
  templateId: string,
  linesClearedDelta: number
): {
  progression: PlayerProgression;
  rankUpNewTitle: string | null;
  newlyMasteredShape: boolean;
} {
  const prev = getProgression();
  const prevTier = getCaptainRankTier(prev.totalLinesCleared);

  const nextLines = prev.totalLinesCleared + Math.max(0, linesClearedDelta);
  const nextTier = getCaptainRankTier(nextLines);
  const rankUpNewTitle = nextTier.title !== prevTier.title ? nextTier.title : null;

  const newlyMasteredShape = !prev.cargoManifest.includes(templateId);
  const nextManifest = newlyMasteredShape
    ? [...prev.cargoManifest, templateId]
    : prev.cargoManifest;

  const nextCounts = {
    ...prev.shapePlacementCounts,
    [templateId]: (prev.shapePlacementCounts[templateId] || 0) + 1,
  };

  const updated: PlayerProgression = {
    ...prev,
    totalLinesCleared: nextLines,
    captainRank: computeNumericCaptainRank(nextLines),
    cargoManifest: nextManifest,
    shapePlacementCounts: nextCounts,
  };

  saveProgression(updated);
  return {
    progression: updated,
    rankUpNewTitle,
    newlyMasteredShape,
  };
}

export function recordGamePlayed(): PlayerProgression {
  const prev = getProgression();
  const updated: PlayerProgression = {
    ...prev,
    totalGamesPlayed: prev.totalGamesPlayed + 1,
  };
  saveProgression(updated);
  return updated;
}

export function recordLevelCompleted(levelNumber: number): {
  isFirstTimeClear: boolean;
  progression: PlayerProgression;
} {
  const prev = getProgression();
  const isFirstTimeClear = !prev.completedLevels.includes(levelNumber);
  const updated: PlayerProgression = {
    ...prev,
    completedLevels: isFirstTimeClear
      ? [...prev.completedLevels, levelNumber]
      : prev.completedLevels,
  };
  saveProgression(updated);
  return { isFirstTimeClear, progression: updated };
}

export function unlockContainerSkin(skinId: ContainerSkinId): PlayerProgression {
  const prev = getProgression();
  if (prev.unlockedSkins.includes(skinId)) return prev;
  const updated: PlayerProgression = {
    ...prev,
    unlockedSkins: [...prev.unlockedSkins, skinId],
  };
  saveProgression(updated);
  return updated;
}

export function setActiveContainerSkin(skinId: ContainerSkinId): PlayerProgression {
  const prev = getProgression();
  if (!prev.unlockedSkins.includes(skinId)) return prev;
  const updated: PlayerProgression = {
    ...prev,
    activeSkin: skinId,
  };
  saveProgression(updated);
  return updated;
}

export function addPlayerBadge(badge: string): PlayerProgression {
  const prev = getProgression();
  if (prev.badges.includes(badge)) return prev;
  const updated: PlayerProgression = {
    ...prev,
    badges: [...prev.badges, badge],
  };
  saveProgression(updated);
  return updated;
}
