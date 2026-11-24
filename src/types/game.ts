export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'NEAR_MISS_REVIVAL'
  | 'REWARD_AD_PLAYER'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type GameMode = 'MANIFEST_CAMPAIGN' | 'ENDLESS_SURGE';

export type DirectorMode = 'ADAPTIVE_NEAR_MISS' | 'GENEROUS_FLOW' | 'PURE_RANDOM';

export type DirectorPhase = 'FLOW_BUILDUP' | 'NEAR_MISS_SQUEEZE' | 'POST_AD_EUPHORIA';

export type CargoColorId = 'CYAN' | 'AMBER' | 'RUST' | 'EMERALD' | 'VIOLET' | 'TITANIUM';

export type RibStyle = 'CORRUGATED' | 'TANK' | 'BATTERY' | 'HAZARD' | 'TITANIUM';

export interface GridCell {
  row: number;
  col: number;
  occupied: boolean;
  colorId: CargoColorId | null;
  ribStyle: RibStyle | null;
  isAnchorCrate?: boolean; // High-value pre-bolted manifest target crate
  justSnapped?: boolean;
  isClearing?: boolean;
}

export interface CargoPieceTemplate {
  templateId: string;
  name: string;
  code: string;
  matrix: number[][]; // 1 for occupied cell, 0 for empty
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
  completionPercent: number; // e.g., 96.4%
  headline: string;
  subheadline: string;
  nearCompleteRows: number[]; // Rows with 6 or 7 occupied cells
  nearCompleteCols: number[]; // Cols with 6 or 7 occupied cells
  missingCells: Array<{ row: number; col: number }>; // The exact 1-2 cells needed to complete a row/col
  blockedPieceName: string;
  cavityDiagnosis: string;
  potentialComboLines: number;
  potentialBonusPoints: number;
  recommendedRescuePiece: CargoPieceTemplate;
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

export type AdRewardType = 'PRECISION_FIT_SWAP' | 'CRANE_3X3_AIRLIFT' | 'BONUS_ROTATE_PACK';

export interface FloatingCallout {
  id: string;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  createdAt: number;
}
