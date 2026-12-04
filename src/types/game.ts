export type GameState =
  | 'TITLE_MENU'
  | 'PORT_MAP'
  | 'DAILY_MANIFEST_SCREEN'
  | 'PLAYING'
  | 'PAUSED'
  | 'NEAR_MISS_REVIVAL'
  | 'REWARD_AD_PLAYER'
  | 'INTERSTITIAL_AD_PLAYER'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type GameMode = 'MANIFEST_CAMPAIGN' | 'ENDLESS_SURGE' | 'DAILY_CHALLENGE';

export type DirectorMode = 'ADAPTIVE_NEAR_MISS' | 'GENEROUS_FLOW' | 'PURE_RANDOM';

export type DirectorPhase = 'FLOW_BUILDUP' | 'NEAR_MISS_SQUEEZE' | 'POST_AD_EUPHORIA';

export type CargoColorId = 'CYAN' | 'AMBER' | 'RUST' | 'EMERALD' | 'VIOLET' | 'TITANIUM';

export type RibStyle = 'CORRUGATED' | 'TANK' | 'BATTERY' | 'HAZARD' | 'TITANIUM';

export type ContainerSkinId =
  | 'skin_default'
  | 'skin_rust'
  | 'skin_arctic'
  | 'skin_hazmat'
  | 'skin_gold'
  | 'skin_titanium';

export interface GridCell {
  row: number;
  col: number;
  occupied: boolean;
  colorId: CargoColorId | null;
  ribStyle: RibStyle | null;
  isAnchorCrate?: boolean;
  justSnapped?: boolean;
  isClearing?: boolean;
}

export interface CargoPieceTemplate {
  templateId: string;
  name: string;
  code: string;
  matrix: number[][];
  colorId: CargoColorId;
  ribStyle: RibStyle;
  weightClass: 'LIGHT' | 'MEDIUM' | 'HEAVY';
}

export interface CargoPiece extends CargoPieceTemplate {
  id: string;
  canFitOnBoard: boolean;
  isCustomRescuePiece?: boolean;
}

export interface ManifestLevel {
  levelNumber: number;
  portName: string;
  subtitle: string;
  targetLines: number;
  targetScore: number;
  anchorCratesCount: number;
  preboltedPattern: Array<{ row: number; col: number; colorId: CargoColorId; isAnchor?: boolean }>;
}

export interface NearMissAnalysis {
  isNearMiss: boolean;
  completionPercent: number;
  headline: string;
  subheadline: string;
  nearCompleteRows: number[];
  nearCompleteCols: number[];
  missingCells: Array<{ row: number; col: number }>;
  blockedPieceName: string;
  cavityDiagnosis: string;
  potentialComboLines: number;
  potentialBonusPoints: number;
  recommendedRescuePiece: CargoPieceTemplate;
  gapSize: number;
}

export interface DirectorTelemetry {
  mode: DirectorMode;
  phase: DirectorPhase;
  boardDensityPercent: number;
  manifestCompletionPercent: number;
  nearMissThresholdTriggered: boolean;
  traysDealt: number;
  nearMissesManufactured: number;
  adsWatchedTotal: number;
  euphoriaTraysRemaining: number;
  lastDecisionLog: string;
}

export type AdRewardType =
  | 'PRECISION_FIT_SWAP'
  | 'CRANE_3X3_AIRLIFT'
  | 'BONUS_ROTATE_PACK'
  | 'FREE_10_CREDITS';

export interface FloatingCallout {
  id: string;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  createdAt: number;
}

export interface PortRunStats {
  lightContainersLoaded: number;
  mediumContainersLoaded: number;
  heavyContainersLoaded: number;
  goldAnchorCratesCleared: number;
  hadAllClear: boolean;
  harborCreditsEarned: number;
  newlyUnlockedSkins: ContainerSkinId[];
}
