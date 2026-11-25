import {
  CargoPiece,
  CargoPieceTemplate,
  DirectorMode,
  DirectorPhase,
  GridCell,
  ManifestLevel,
  NearMissAnalysis,
} from '../types/game';
import {
  DEFAULT_DIFFICULTY_CURVE,
  getTargetScoreForLevel,
  LevelDifficultyConfig,
} from './difficultyConfig';

export const GRID_SIZE = 8;

export const CARGO_TEMPLATES: CargoPieceTemplate[] = [
  // LIGHT MODULES
  {
    templateId: 'SINGLE_1X1',
    name: 'M1 Anchor Cube',
    code: '1×1',
    matrix: [[1]],
    colorId: 'TITANIUM',
    ribStyle: 'TITANIUM',
    weightClass: 'LIGHT',
  },
  {
    templateId: 'DOMINO_H',
    name: 'Twin Freight Pod H',
    code: '1×2',
    matrix: [[1, 1]],
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    weightClass: 'LIGHT',
  },
  {
    templateId: 'DOMINO_V',
    name: 'Twin Freight Pod V',
    code: '2×1',
    matrix: [[1], [1]],
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    weightClass: 'LIGHT',
  },
  {
    templateId: 'CORNER_2X2_TL',
    name: 'Corner Clamp TL',
    code: 'L-3',
    matrix: [
      [1, 1],
      [1, 0],
    ],
    colorId: 'EMERALD',
    ribStyle: 'BATTERY',
    weightClass: 'LIGHT',
  },
  {
    templateId: 'CORNER_2X2_BR',
    name: 'Corner Clamp BR',
    code: 'L-3',
    matrix: [
      [0, 1],
      [1, 1],
    ],
    colorId: 'EMERALD',
    ribStyle: 'BATTERY',
    weightClass: 'LIGHT',
  },

  // MEDIUM MODULES
  {
    templateId: 'BEAM_1X3_H',
    name: 'TEU Steel Container H',
    code: '1×3',
    matrix: [[1, 1, 1]],
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'BEAM_3X1_V',
    name: 'TEU Steel Container V',
    code: '3×1',
    matrix: [[1], [1], [1]],
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'CUBE_2X2',
    name: 'Quad Ballast Tank',
    code: '2×2',
    matrix: [
      [1, 1],
      [1, 1],
    ],
    colorId: 'AMBER',
    ribStyle: 'TANK',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'T_JUNCTION_UP',
    name: 'Truss Coupler T',
    code: 'T-4',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    colorId: 'VIOLET',
    ribStyle: 'BATTERY',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'T_JUNCTION_DOWN',
    name: 'Inverted Truss T',
    code: 'T-4',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    colorId: 'VIOLET',
    ribStyle: 'BATTERY',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'L_BRACKET_4_A',
    name: 'Gantry L-Bracket',
    code: 'L-4',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    colorId: 'AMBER',
    ribStyle: 'HAZARD',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'L_BRACKET_4_B',
    name: 'Deck L-Girder',
    code: 'L-4',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
    ],
    colorId: 'AMBER',
    ribStyle: 'HAZARD',
    weightClass: 'MEDIUM',
  },
  {
    templateId: 'Z_COUPLER_H',
    name: 'Offset Shear Linkage',
    code: 'Z-4',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    colorId: 'EMERALD',
    ribStyle: 'TANK',
    weightClass: 'MEDIUM',
  },

  // HEAVY MODULES
  {
    templateId: 'GIRDER_1X4_H',
    name: 'FEU Long Container H',
    code: '1×4',
    matrix: [[1, 1, 1, 1]],
    colorId: 'RUST',
    ribStyle: 'CORRUGATED',
    weightClass: 'HEAVY',
  },
  {
    templateId: 'GIRDER_4X1_V',
    name: 'FEU Long Container V',
    code: '4×1',
    matrix: [[1], [1], [1], [1]],
    colorId: 'RUST',
    ribStyle: 'CORRUGATED',
    weightClass: 'HEAVY',
  },
  {
    templateId: 'BOOM_1X5_H',
    name: 'Panamax 5-Cell Boom H',
    code: '1×5',
    matrix: [[1, 1, 1, 1, 1]],
    colorId: 'RUST',
    ribStyle: 'HAZARD',
    weightClass: 'HEAVY',
  },
  {
    templateId: 'BOOM_5X1_V',
    name: 'Panamax 5-Cell Boom V',
    code: '5×1',
    matrix: [[1], [1], [1], [1], [1]],
    colorId: 'RUST',
    ribStyle: 'HAZARD',
    weightClass: 'HEAVY',
  },
  {
    templateId: 'HEAVY_ANGLE_3X3',
    name: 'Bulkhead 3×3 Angle',
    code: 'L-5',
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
    colorId: 'VIOLET',
    ribStyle: 'TANK',
    weightClass: 'HEAVY',
  },
  {
    templateId: 'TITAN_3X3',
    name: '3×3 Titan Freight Block',
    code: '3×3',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    colorId: 'RUST',
    ribStyle: 'HAZARD',
    weightClass: 'HEAVY',
  },
];

const PORT_NAMES = [
  'ROTTERDAM AUTOMATED BAY',
  'SINGAPORE DEEPWATER DECK',
  'HAMBURG HEAVY GANTRY',
  'YOKOHAMA TITAN TERMINAL',
  'ANTWERP MAGNETIC PIER',
  'BUSANMEGA FREIGHT DOCK',
  'LOS ANGELES HARBOR HOLD',
  'VALENCIA CONTAINER BERTH',
];

export const MANIFEST_LEVELS: ManifestLevel[] = [
  {
    levelNumber: 1,
    portName: 'SECTOR 01 // ROTTERDAM AUTOMATED BAY',
    subtitle: 'Reach 5,000 PTS to Clear Level',
    targetLines: 16,
    targetScore: 5000,
    anchorCratesCount: 4,
    preboltedPattern: [],
  },
  {
    levelNumber: 2,
    portName: 'SECTOR 02 // SINGAPORE DEEPWATER DECK',
    subtitle: 'Reach 5,000 PTS to Clear Level',
    targetLines: 16,
    targetScore: 5000,
    anchorCratesCount: 4,
    preboltedPattern: [],
  },
  {
    levelNumber: 3,
    portName: 'SECTOR 03 // HAMBURG HEAVY GANTRY',
    subtitle: 'Reach 5,000 PTS to Clear Level',
    targetLines: 16,
    targetScore: 5000,
    anchorCratesCount: 5,
    preboltedPattern: [],
  },
  {
    levelNumber: 4,
    portName: 'SECTOR 04 // YOKOHAMA TITAN TERMINAL',
    subtitle: 'Reach 5,000 PTS to Clear Level',
    targetLines: 16,
    targetScore: 5000,
    anchorCratesCount: 5,
    preboltedPattern: [],
  },
];

/**
 * Generates a ManifestLevel descriptor for any campaign level (1 to 9999)
 * using the 4 point tiers:
 * - Levels 1–20:   5,000 PTS
 * - Levels 21–50:  10,000 PTS
 * - Levels 51–80:  15,000 PTS
 * - Levels 81–100: 20,000 PTS
 */
export function getManifestLevelSpec(levelIndex: number): ManifestLevel {
  if (levelIndex < MANIFEST_LEVELS.length) {
    return MANIFEST_LEVELS[levelIndex];
  }
  const levelNumber = levelIndex + 1;
  const port = PORT_NAMES[levelIndex % PORT_NAMES.length];
  const targetScore = getTargetScoreForLevel(levelNumber);

  // Calibrate starting anchor crates & estimated line benchmark to match difficulty band
  const anchorCratesCount =
    levelNumber <= 20
      ? Math.min(6, 4 + Math.floor(levelNumber / 7))
      : levelNumber <= 50
      ? Math.min(8, 6 + Math.floor((levelNumber - 20) / 12))
      : levelNumber <= 80
      ? Math.min(10, 8 + Math.floor((levelNumber - 50) / 15))
      : Math.min(12, 10 + Math.floor((levelNumber - 80) / 10));

  const targetLines =
    levelNumber <= 20
      ? 16
      : levelNumber <= 50
      ? 30
      : levelNumber <= 80
      ? 42
      : 55;

  return {
    levelNumber,
    portName: `SECTOR ${String(levelNumber).padStart(2, '0')} // ${port}`,
    subtitle: `Reach ${targetScore.toLocaleString()} PTS to Clear Level`,
    targetLines,
    targetScore,
    anchorCratesCount,
    preboltedPattern: [],
  };
}

export function createEmptyGrid(): GridCell[][] {
  return Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, col) => ({
      row,
      col,
      occupied: false,
      colorId: null,
      ribStyle: null,
      isAnchorCrate: false,
    }))
  );
}

export function createGridForLevel(level: ManifestLevel | null): GridCell[][] {
  const grid = createEmptyGrid();
  if (!level) return grid;

  const colors: Array<'CYAN' | 'AMBER' | 'RUST' | 'EMERALD' | 'VIOLET' | 'TITANIUM'> = [
    'CYAN',
    'AMBER',
    'RUST',
    'EMERALD',
    'VIOLET',
    'TITANIUM',
  ];
  const ribs: Array<'CORRUGATED' | 'TANK' | 'BATTERY' | 'HAZARD' | 'TITANIUM'> = [
    'CORRUGATED',
    'TANK',
    'BATTERY',
    'HAZARD',
    'TITANIUM',
  ];

  const targetCount = Math.max(4, Math.min(12, level.anchorCratesCount));
  let placed = 0;

  const useShapeStamp = Math.random() < 0.55;

  if (useShapeStamp) {
    const stampCandidates = CARGO_TEMPLATES.filter((t) => t.weightClass !== 'HEAVY');
    let attempts = 0;
    while (placed < targetCount && attempts < 25) {
      attempts++;
      const template = stampCandidates[Math.floor(Math.random() * stampCandidates.length)];
      const maxR = GRID_SIZE - template.matrix.length;
      const maxC = GRID_SIZE - template.matrix[0].length;
      const startR = Math.floor(Math.random() * (maxR + 1));
      const startC = Math.floor(Math.random() * (maxC + 1));

      if (canPlacePieceAt(grid, template.matrix, startR, startC)) {
        const randColor = colors[Math.floor(Math.random() * colors.length)];
        const randRib = ribs[Math.floor(Math.random() * ribs.length)];
        for (let r = 0; r < template.matrix.length; r++) {
          for (let c = 0; c < template.matrix[0].length; c++) {
            if (template.matrix[r][c] === 1 && placed < targetCount + 2) {
              grid[startR + r][startC + c] = {
                row: startR + r,
                col: startC + c,
                occupied: true,
                colorId: randColor,
                ribStyle: randRib,
                isAnchorCrate: true,
              };
              placed++;
            }
          }
        }
      }
    }
  }

  let safety = 0;
  while (placed < targetCount && safety < 100) {
    safety++;
    const r = Math.floor(Math.random() * GRID_SIZE);
    const c = Math.floor(Math.random() * GRID_SIZE);
    if (grid[r][c].occupied) continue;

    const rowOcc = grid[r].filter((cell) => cell.occupied).length;
    if (rowOcc >= 4) continue;

    const randColor = colors[Math.floor(Math.random() * colors.length)];
    const randRib = ribs[Math.floor(Math.random() * ribs.length)];

    grid[r][c] = {
      row: r,
      col: c,
      occupied: true,
      colorId: randColor,
      ribStyle: randRib,
      isAnchorCrate: true,
    };
    placed++;
  }

  return grid;
}

export function cloneGrid(grid: GridCell[][]): GridCell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

export function rotateMatrixClockwise(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

export function countPieceCells(matrix: number[][]): number {
  let count = 0;
  for (const row of matrix) {
    for (const val of row) {
      if (val) count++;
    }
  }
  return count;
}

export function getBoardDensityPercent(grid: GridCell[][]): number {
  let occupied = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].occupied) occupied++;
    }
  }
  return Math.round((occupied / (GRID_SIZE * GRID_SIZE)) * 100);
}

export function canPlacePieceAt(
  grid: GridCell[][],
  matrix: number[][],
  startRow: number,
  startCol: number
): boolean {
  const pRows = matrix.length;
  const pCols = matrix[0].length;

  if (
    startRow < 0 ||
    startCol < 0 ||
    startRow + pRows > GRID_SIZE ||
    startCol + pCols > GRID_SIZE
  ) {
    return false;
  }

  for (let r = 0; r < pRows; r++) {
    for (let c = 0; c < pCols; c++) {
      if (matrix[r][c] === 1 && grid[startRow + r][startCol + c].occupied) {
        return false;
      }
    }
  }
  return true;
}

export function getAllValidPlacements(
  grid: GridCell[][],
  matrix: number[][]
): Array<{ row: number; col: number; linesCleared: number }> {
  const placements: Array<{ row: number; col: number; linesCleared: number }> = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (canPlacePieceAt(grid, matrix, r, c)) {
        const { clearedRows, clearedCols } = getLinesClearedByPlacement(grid, matrix, r, c);
        placements.push({
          row: r,
          col: c,
          linesCleared: clearedRows.length + clearedCols.length,
        });
      }
    }
  }
  return placements;
}

export function canPieceFitAnywhere(grid: GridCell[][], matrix: number[][]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (canPlacePieceAt(grid, matrix, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function getLinesClearedByPlacement(
  grid: GridCell[][],
  matrix: number[][],
  startRow: number,
  startCol: number
): { clearedRows: number[]; clearedCols: number[] } {
  if (!canPlacePieceAt(grid, matrix, startRow, startCol)) {
    return { clearedRows: [], clearedCols: [] };
  }

  const occ: boolean[][] = grid.map((row) => row.map((cell) => cell.occupied));
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[0].length; c++) {
      if (matrix[r][c] === 1) {
        occ[startRow + r][startCol + c] = true;
      }
    }
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (occ[r].every(Boolean)) {
      clearedRows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!occ[r][c]) {
        full = false;
        break;
      }
    }
    if (full) {
      clearedCols.push(c);
    }
  }

  return { clearedRows, clearedCols };
}

export function simulatePlacementAndClear(
  grid: GridCell[][],
  template: CargoPieceTemplate,
  startRow: number,
  startCol: number
): {
  nextGrid: GridCell[][];
  clearedRows: number[];
  clearedCols: number[];
  anchorsCleared: number;
} {
  const nextGrid = cloneGrid(grid);
  const { matrix, colorId, ribStyle } = template;

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[0].length; c++) {
      if (matrix[r][c] === 1) {
        nextGrid[startRow + r][startCol + c] = {
          row: startRow + r,
          col: startCol + c,
          occupied: true,
          colorId,
          ribStyle,
          isAnchorCrate: false,
          justSnapped: true,
        };
      }
    }
  }

  const { clearedRows, clearedCols } = getLinesClearedByPlacement(
    grid,
    matrix,
    startRow,
    startCol
  );
  let anchorsCleared = 0;

  clearedRows.forEach((r) => {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (nextGrid[r][c].isAnchorCrate) anchorsCleared++;
      nextGrid[r][c] = {
        row: r,
        col: c,
        occupied: false,
        colorId: null,
        ribStyle: null,
        isAnchorCrate: false,
      };
    }
  });

  clearedCols.forEach((c) => {
    for (let r = 0; r < GRID_SIZE; r++) {
      if (nextGrid[r][c].isAnchorCrate) anchorsCleared++;
      nextGrid[r][c] = {
        row: r,
        col: c,
        occupied: false,
        colorId: null,
        ribStyle: null,
        isAnchorCrate: false,
      };
    }
  });

  return { nextGrid, clearedRows, clearedCols, anchorsCleared };
}

export function instantiatePiece(
  template: CargoPieceTemplate,
  grid: GridCell[][],
  isRescue: boolean = false
): CargoPiece {
  return {
    ...template,
    id: `${template.templateId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    canFitOnBoard: canPieceFitAnywhere(grid, template.matrix),
    isCustomRescuePiece: isRescue,
  };
}

export function findBestLineClearingTemplate(grid: GridCell[][]): CargoPieceTemplate {
  const scored: Array<{ template: CargoPieceTemplate; score: number }> = [];

  for (const template of CARGO_TEMPLATES) {
    const placements = getAllValidPlacements(grid, template.matrix);
    if (placements.length === 0) continue;

    let maxLines = 0;
    for (const p of placements) {
      if (p.linesCleared > maxLines) {
        maxLines = p.linesCleared;
      }
    }

    const cellCount = countPieceCells(template.matrix);
    const varietyJitter = Math.random() * 24;
    const score =
      maxLines * 100 + Math.min(placements.length, 10) * 1.5 + cellCount * 2 + varietyJitter;
    scored.push({ template, score });
  }

  if (scored.length === 0) {
    return CARGO_TEMPLATES[0];
  }

  scored.sort((a, b) => b.score - a.score);
  return scored[0].template;
}

/**
 * Samples a weight class ('LIGHT' | 'MEDIUM' | 'HEAVY') using LevelDifficultyConfig.pieceWeightDistribution.
 */
function sampleWeightedPiecePool(
  grid: GridCell[][],
  weights: { light: number; medium: number; heavy: number },
  requireFit: boolean = true
): CargoPieceTemplate {
  const roll = Math.random();
  let targetClass: 'LIGHT' | 'MEDIUM' | 'HEAVY' = 'LIGHT';
  if (roll < weights.light) {
    targetClass = 'LIGHT';
  } else if (roll < weights.light + weights.medium) {
    targetClass = 'MEDIUM';
  } else {
    targetClass = 'HEAVY';
  }

  const classPool = CARGO_TEMPLATES.filter(
    (t) =>
      t.weightClass === targetClass &&
      (!requireFit || canPieceFitAnywhere(grid, t.matrix))
  );

  if (classPool.length > 0) {
    return classPool[Math.floor(Math.random() * classPool.length)];
  }

  const anyFitPool = CARGO_TEMPLATES.filter(
    (t) => !requireFit || canPieceFitAnywhere(grid, t.matrix)
  );
  if (anyFitPool.length > 0) {
    return anyFitPool[Math.floor(Math.random() * anyFitPool.length)];
  }

  return CARGO_TEMPLATES[0];
}

/**
 * Selects a Near-Miss blocker piece whose cell count or bounding box exceeds the open cavity
 * by approximately `nearMissGapSize` (1–3 sockets short).
 */
function selectPieceWithTargetGap(
  simGrid: GridCell[][],
  targetGapSize: number
): CargoPieceTemplate {
  const unplayable = CARGO_TEMPLATES.filter(
    (t) => !canPieceFitAnywhere(simGrid, t.matrix)
  );

  if (unplayable.length === 0) {
    const heavies = CARGO_TEMPLATES.filter((t) => t.weightClass === 'HEAVY');
    return heavies[Math.floor(Math.random() * heavies.length)];
  }

  // Score each unplayable template by how close it comes to fitting (minimum overlapping occupied cells)
  const scored: Array<{ template: CargoPieceTemplate; minOverlap: number }> = [];

  for (const template of unplayable) {
    const pRows = template.matrix.length;
    const pCols = template.matrix[0].length;
    let minOverlap = 99;

    for (let r = 0; r <= GRID_SIZE - pRows; r++) {
      for (let c = 0; c <= GRID_SIZE - pCols; c++) {
        let overlap = 0;
        for (let pr = 0; pr < pRows; pr++) {
          for (let pc = 0; pc < pCols; pc++) {
            if (template.matrix[pr][pc] === 1 && simGrid[r + pr][c + pc].occupied) {
              overlap++;
            }
          }
        }
        if (overlap > 0 && overlap < minOverlap) {
          minOverlap = overlap;
        }
      }
    }
    scored.push({ template, minOverlap });
  }

  scored.sort(
    (a, b) =>
      Math.abs(a.minOverlap - targetGapSize) - Math.abs(b.minOverlap - targetGapSize)
  );
  return scored[0].template;
}

/**
 * ADAPTIVE NEAR-MISS PIECE DIRECTOR (Consumes Remote-Tunable LevelDifficultyConfig)
 */
export function generateTrayWithDirector(
  grid: GridCell[][],
  mode: DirectorMode,
  quotaPercent: number,
  traysDealt: number,
  euphoriaTraysRemaining: number,
  difficultyConfig: LevelDifficultyConfig = DEFAULT_DIFFICULTY_CURVE[0]
): {
  pieces: CargoPiece[];
  phase: DirectorPhase;
  decisionLog: string;
  manufacturedNearMiss: boolean;
} {
  const density = getBoardDensityPercent(grid);
  const squeezeOccupancyPct = Math.round(difficultyConfig.squeezeThreshold * 100);

  // 1. PURE RANDOM MODE
  if (mode === 'PURE_RANDOM') {
    const randomTemplates = Array.from({ length: 3 }, () => {
      const idx = Math.floor(Math.random() * CARGO_TEMPLATES.length);
      return CARGO_TEMPLATES[idx];
    });
    return {
      pieces: randomTemplates.map((t) => instantiatePiece(t, grid)),
      phase: 'FLOW_BUILDUP',
      decisionLog: `Pure RNG Mode (Density ${density}%).`,
      manufacturedNearMiss: false,
    };
  }

  // 2. POST-AD EUPHORIA PHASE (or GENEROUS FLOW MODE)
  if (euphoriaTraysRemaining > 0 || mode === 'GENEROUS_FLOW') {
    const chosen: CargoPieceTemplate[] = [];
    let simGrid = cloneGrid(grid);

    for (let i = 0; i < 3; i++) {
      const best = findBestLineClearingTemplate(simGrid);
      chosen.push(best);
      const placements = getAllValidPlacements(simGrid, best.matrix);
      if (placements.length > 0) {
        placements.sort((a, b) => b.linesCleared - a.linesCleared);
        simGrid = simulatePlacementAndClear(
          simGrid,
          best,
          placements[0].row,
          placements[0].col
        ).nextGrid;
      }
    }

    return {
      pieces: chosen.map((t) => instantiatePiece(t, grid)),
      phase: euphoriaTraysRemaining > 0 ? 'POST_AD_EUPHORIA' : 'FLOW_BUILDUP',
      decisionLog: `Post-Ad Euphoria (${euphoriaTraysRemaining} trays remaining).`,
      manufacturedNearMiss: false,
    };
  }

  // 3. ADAPTIVE NEAR-MISS SQUEEZE PHASE (Driven by difficultyConfig.squeezeThreshold & nearMissGapSize)
  const shouldTriggerSqueeze =
    density >= squeezeOccupancyPct ||
    (quotaPercent >= 78 && quotaPercent < 100 && density >= squeezeOccupancyPct * 0.65);

  if (shouldTriggerSqueeze) {
    const piece1 = findBestLineClearingTemplate(grid);
    let simGrid = cloneGrid(grid);
    const p1Placements = getAllValidPlacements(simGrid, piece1.matrix);
    if (p1Placements.length > 0) {
      p1Placements.sort((a, b) => b.linesCleared - a.linesCleared);
      simGrid = simulatePlacementAndClear(
        simGrid,
        piece1,
        p1Placements[0].row,
        p1Placements[0].col
      ).nextGrid;
    }

    const piece2 = sampleWeightedPiecePool(
      simGrid,
      difficultyConfig.pieceWeightDistribution,
      true
    );
    const p2Placements = getAllValidPlacements(simGrid, piece2.matrix);
    if (p2Placements.length > 0) {
      simGrid = simulatePlacementAndClear(
        simGrid,
        piece2,
        p2Placements[0].row,
        p2Placements[0].col
      ).nextGrid;
    }

    const piece3 = selectPieceWithTargetGap(simGrid, difficultyConfig.nearMissGapSize);

    const pieces = [piece1, piece2, piece3].map((t) => instantiatePiece(t, grid));
    return {
      pieces,
      phase: 'NEAR_MISS_SQUEEZE',
      decisionLog: `Near-Miss Squeeze (Threshold ${squeezeOccupancyPct}%, Gap ${difficultyConfig.nearMissGapSize}).`,
      manufacturedNearMiss: true,
    };
  }

  // 4. STANDARD FLOW BUILDUP (Weighted by difficultyConfig.pieceWeightDistribution)
  const p1 = findBestLineClearingTemplate(grid);
  const p2 = sampleWeightedPiecePool(
    grid,
    difficultyConfig.pieceWeightDistribution,
    true
  );
  const p3 = sampleWeightedPiecePool(
    grid,
    difficultyConfig.pieceWeightDistribution,
    true
  );

  const trio = [p1, p2, p3].sort(() => Math.random() - 0.5);

  return {
    pieces: trio.map((t) => instantiatePiece(t, grid)),
    phase: 'FLOW_BUILDUP',
    decisionLog: `Flow Buildup (Weights L:${difficultyConfig.pieceWeightDistribution.light} M:${difficultyConfig.pieceWeightDistribution.medium} H:${difficultyConfig.pieceWeightDistribution.heavy}).`,
    manufacturedNearMiss: false,
  };
}

export function analyzeNearMissState(
  grid: GridCell[][],
  remainingPieces: CargoPiece[],
  rawQuotaPercent: number,
  configuredGapSize: number = 1
): NearMissAnalysis {
  const nearCompleteRows: number[] = [];
  const nearCompleteCols: number[] = [];
  const missingCells: Array<{ row: number; col: number }> = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    const occupiedCount = grid[r].filter((c) => c.occupied).length;
    if (occupiedCount >= 8 - Math.max(2, configuredGapSize) && occupiedCount < GRID_SIZE) {
      nearCompleteRows.push(r);
      grid[r].forEach((cell) => {
        if (!cell.occupied) {
          missingCells.push({ row: r, col: cell.col });
        }
      });
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let occupiedCount = 0;
    const emptyInCol: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      if (grid[r][c].occupied) occupiedCount++;
      else emptyInCol.push({ row: r, col: c });
    }
    if (occupiedCount >= 8 - Math.max(2, configuredGapSize) && occupiedCount < GRID_SIZE) {
      nearCompleteCols.push(c);
      emptyInCol.forEach((coord) => {
        if (!missingCells.some((m) => m.row === coord.row && m.col === coord.col)) {
          missingCells.push(coord);
        }
      });
    }
  }

  const blockedPiece =
    remainingPieces[0] ||
    instantiatePiece(CARGO_TEMPLATES[CARGO_TEMPLATES.length - 1], grid);
  const potentialComboLines = Math.max(
    1,
    nearCompleteRows.length + nearCompleteCols.length
  );
  const potentialBonusPoints = potentialComboLines * 450 + 300;

  const displayPercent =
    rawQuotaPercent >= 85
      ? Math.min(98.6, Math.max(94.2, Number(rawQuotaPercent.toFixed(1))))
      : nearCompleteRows.length + nearCompleteCols.length > 0
      ? 95.8
      : Math.max(88.5, Number(rawQuotaPercent.toFixed(1)));

  const bestRescueTemplate = findBestLineClearingTemplate(grid);

  const pRows = blockedPiece.matrix.length;
  const pCols = blockedPiece.matrix[0].length;
  const effectiveGap = Math.max(1, Math.min(3, missingCells.length || configuredGapSize));
  const cavityDiagnosis = `Dock holds ${blockedPiece.name} (${pRows}×${pCols}), missing clearance by ${effectiveGap} socket${
    effectiveGap > 1 ? 's' : ''
  } while ${potentialComboLines} freight ${
    potentialComboLines === 1 ? 'line is' : 'lines are'
  } ready to clear.`;

  return {
    isNearMiss: true,
    completionPercent: displayPercent,
    headline: `SO CLOSE! ${displayPercent}%`,
    subheadline: `Only ${effectiveGap} socket${
      effectiveGap > 1 ? 's' : ''
    } away from a ${potentialComboLines}-Line Clear (+${potentialBonusPoints.toLocaleString()} PTS)!`,
    nearCompleteRows,
    nearCompleteCols,
    missingCells: missingCells.slice(0, 6),
    blockedPieceName: blockedPiece.name,
    cavityDiagnosis,
    potentialComboLines,
    potentialBonusPoints,
    recommendedRescuePiece: bestRescueTemplate,
    gapSize: effectiveGap,
  };
}
