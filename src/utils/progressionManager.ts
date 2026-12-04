// Section 10, 11 & 17 — Captain's Rank System, Cargo Manifest Collection & 6 Container Skins
import { ContainerSkinId } from '../types/game';

export interface PlayerProgression {
  captainRank: number; // 1–50
  totalLinesCleared: number;
  totalGamesPlayed: number;
  unlockedSkins: ContainerSkinId[];
  activeSkin: ContainerSkinId;
  cargoManifest: string[]; // IDs of unique cargo types (all 19 shapes) ever loaded
  shapePlacementCounts: Record<string, number>;
  shapeFirstLoadedPort: Record<string, number>;
  portAnchors: Record<number, number>; // portNumber -> 1..3 anchor rating
  badges: string[];
  completedLevels: number[];
}

export interface CaptainRankTier {
  minLines: number;
  maxLines: number;
  title: string;
  anchorDisplay: string;
  anchorCount: 1 | 2 | 3;
  hasCrown?: boolean;
  badgeColor: string;
}

export const CAPTAIN_RANK_TIERS: CaptainRankTier[] = [
  {
    minLines: 0,
    maxLines: 99,
    title: 'Deckhand',
    anchorDisplay: '⚓',
    anchorCount: 1,
    badgeColor: '#94A3B8', // grey
  },
  {
    minLines: 100,
    maxLines: 499,
    title: 'Stevedore',
    anchorDisplay: '⚓',
    anchorCount: 1,
    badgeColor: '#D97706', // bronze
  },
  {
    minLines: 500,
    maxLines: 1499,
    title: 'Freight Chief',
    anchorDisplay: '⚓⚓',
    anchorCount: 2,
    badgeColor: '#E2E8F0', // silver
  },
  {
    minLines: 1500,
    maxLines: 4999,
    title: 'Port Captain',
    anchorDisplay: '⚓⚓',
    anchorCount: 2,
    badgeColor: '#FBBF24', // gold
  },
  {
    minLines: 5000,
    maxLines: 14999,
    title: 'Harbor Master',
    anchorDisplay: '⚓⚓⚓',
    anchorCount: 3,
    badgeColor: '#F59E0B', // deep gold
  },
  {
    minLines: 15000,
    maxLines: 999999999,
    title: 'Admiral of the Fleet',
    anchorDisplay: '⚓⚓⚓',
    anchorCount: 3,
    hasCrown: true,
    badgeColor: '#FACC15', // animated bright gold
  },
];

export interface SkinMetadata {
  id: ContainerSkinId;
  name: string;
  unlockRequirement: string;
  description: string;
}

export const CONTAINER_SKINS: SkinMetadata[] = [
  {
    id: 'skin_default',
    name: 'Corrugated Steel',
    unlockRequirement: 'Default',
    description: 'Standard ISO shipping container',
  },
  {
    id: 'skin_rust',
    name: 'Rust Bucket',
    unlockRequirement: 'Day 7 Voyage Streak',
    description: 'Weathered, salt-worn container from the North Atlantic',
  },
  {
    id: 'skin_arctic',
    name: 'Arctic Freight',
    unlockRequirement: 'Day 14 Voyage Streak',
    description: 'Ice-blue containers from polar shipping routes',
  },
  {
    id: 'skin_hazmat',
    name: 'Hazmat Class A',
    unlockRequirement: 'Port 50',
    description: 'Yellow hazard-stripe containers',
  },
  {
    id: 'skin_gold',
    name: 'Gold Manifest',
    unlockRequirement: 'Day 30 Voyage Streak',
    description: "Gleaming golden containers — Admiral's privilege",
  },
  {
    id: 'skin_titanium',
    name: 'Titanium Hex',
    unlockRequirement: 'Harbor Master Pass',
    description: 'Hexagonal titanium plating — rarest cargo',
  },
];

const PROGRESSION_STORAGE_KEY = 'cargo_progression';

const DEFAULT_PROGRESSION: PlayerProgression = {
  captainRank: 1,
  totalLinesCleared: 0,
  totalGamesPlayed: 0,
  unlockedSkins: ['skin_default'],
  activeSkin: 'skin_default',
  cargoManifest: [],
  shapePlacementCounts: {},
  shapeFirstLoadedPort: {},
  portAnchors: {},
  badges: [],
  completedLevels: [],
};

function normalizeSkinId(raw: string): ContainerSkinId {
  if (raw === 'STANDARD_FLEET' || raw === 'skin_default') return 'skin_default';
  if (raw === 'RUST_BUCKET' || raw === 'skin_rust') return 'skin_rust';
  if (raw === 'ARCTIC_FREEZE' || raw === 'skin_arctic') return 'skin_arctic';
  if (raw === 'GOLD_MANIFEST' || raw === 'skin_gold') return 'skin_gold';
  if (raw === 'skin_hazmat') return 'skin_hazmat';
  if (raw === 'skin_titanium') return 'skin_titanium';
  return 'skin_default';
}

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
    const rawUnlocked: string[] = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins
      : ['skin_default'];
    const normalizedUnlocked = Array.from(
      new Set<ContainerSkinId>(['skin_default', ...rawUnlocked.map(normalizeSkinId)])
    );

    return {
      ...DEFAULT_PROGRESSION,
      ...parsed,
      unlockedSkins: normalizedUnlocked,
      activeSkin: normalizeSkinId(parsed.activeSkin || 'skin_default'),
      cargoManifest: Array.isArray(parsed.cargoManifest) ? parsed.cargoManifest : [],
      shapePlacementCounts: parsed.shapePlacementCounts || {},
      shapeFirstLoadedPort: parsed.shapeFirstLoadedPort || {},
      portAnchors: parsed.portAnchors || {},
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
 * Records a container loading and any shipments dispatched, detecting if the player
 * crossed a Captain's Rank threshold.
 */
export function recordPlacementAndLines(
  templateId: string,
  linesClearedDelta: number,
  currentPortNumber: number = 1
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

  const nextFirstPort = {
    ...prev.shapeFirstLoadedPort,
  };
  if (!nextFirstPort[templateId]) {
    nextFirstPort[templateId] = Math.max(1, currentPortNumber);
  }

  const updated: PlayerProgression = {
    ...prev,
    totalLinesCleared: nextLines,
    captainRank: computeNumericCaptainRank(nextLines),
    cargoManifest: nextManifest,
    shapePlacementCounts: nextCounts,
    shapeFirstLoadedPort: nextFirstPort,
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

export function computePortAnchorRating(
  tonnageAchieved: number,
  targetTonnage: number,
  hadAllClear: boolean
): 1 | 2 | 3 {
  if (hadAllClear && tonnageAchieved >= targetTonnage * 2.0) {
    return 3;
  }
  if (tonnageAchieved >= targetTonnage * 1.5) {
    return 2;
  }
  return 1;
}

export function recordLevelCompleted(
  portNumber: number,
  anchorsEarned: 1 | 2 | 3 = 1
): {
  isFirstTimeClear: boolean;
  newlyUnlockedSkins: ContainerSkinId[];
  progression: PlayerProgression;
} {
  const prev = getProgression();
  const isFirstTimeClear = !prev.completedLevels.includes(portNumber);
  const prevBestAnchors = prev.portAnchors[portNumber] || 0;

  const newlyUnlockedSkins: ContainerSkinId[] = [];
  let nextSkins = [...prev.unlockedSkins];

  // Auto-unlock Hazmat Class A at Port 50
  if (portNumber >= 50 && !nextSkins.includes('skin_hazmat')) {
    nextSkins = [...nextSkins, 'skin_hazmat'];
    newlyUnlockedSkins.push('skin_hazmat');
  }

  const updated: PlayerProgression = {
    ...prev,
    completedLevels: isFirstTimeClear
      ? [...prev.completedLevels, portNumber]
      : prev.completedLevels,
    portAnchors: {
      ...prev.portAnchors,
      [portNumber]: Math.max(prevBestAnchors, anchorsEarned),
    },
    unlockedSkins: nextSkins,
  };
  saveProgression(updated);
  return { isFirstTimeClear, newlyUnlockedSkins, progression: updated };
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
