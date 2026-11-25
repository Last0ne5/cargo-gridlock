import {
  CargoPiece,
  CargoPieceTemplate,
  DirectorMode,
  DirectorPhase,
  GridCell,
  ManifestLevel,
  NearMissAnalysis,
} from '../types/game';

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

  // HEAVY MODULES (Used for big clears & Near-Miss squeezes)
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

export const MANIFEST_LEVELS: ManifestLevel[] = [
  {
    levelNumber: 1,
    portName: 'SECTOR 01 // ROTTERDAM AUTOMATED BAY',
    subtitle: 'Clear 8 Full Freight Lines or Reach 1,800 PTS',
    targetLines: 8,
    targetScore: 1800,
    anchorCratesCount: 4,
    preboltedPattern: [
      { row: 3, col: 3, colorId: 'AMBER', isAnchor: true },
      { row: 3, col: 4, colorId: 'AMBER', isAnchor: true },
      { row: 4, col: 3, colorId: 'AMBER', isAnchor: true },
      { row: 4, col: 4, colorId: 'AMBER', isAnchor: true },
    ],
  },
  {
    levelNumber: 2,
    portName: 'SECTOR 02 // SINGAPORE DEEPWATER DECK',
    subtitle: 'Clear 12 Full Freight Lines or Reach 3,200 PTS',
    targetLines: 12,
    targetScore: 3200,
    anchorCratesCount: 6,
    preboltedPattern: [
      { row: 2, col: 2, colorId: 'CYAN', isAnchor: true },
      { row: 2, col: 5, colorId: 'CYAN', isAnchor: true },
      { row: 3, col: 3, colorId: 'RUST', isAnchor: true },
      { row: 4, col: 4, colorId: 'RUST', isAnchor: true },
      { row: 5, col: 2, colorId: 'CYAN', isAnchor: true },
      { row: 5, col: 5, colorId: 'CYAN', isAnchor: true },
    ],
  },
  {
    levelNumber: 3,
    portName: 'SECTOR 03 // HAMBURG HEAVY GANTRY',
    subtitle: 'Clear 15 Full Freight Lines or Reach 4,800 PTS',
    targetLines: 15,
    targetScore: 4800,
    anchorCratesCount: 8,
    preboltedPattern: [
      { row: 1, col: 1, colorId: 'VIOLET', isAnchor: true },
      { row: 1, col: 6, colorId: 'VIOLET', isAnchor: true },
      { row: 2, col: 3, colorId: 'AMBER', isAnchor: true },
      { row: 2, col: 4, colorId: 'AMBER', isAnchor: true },
      { row: 5, col: 3, colorId: 'AMBER', isAnchor: true },
      { row: 5, col: 4, colorId: 'AMBER', isAnchor: true },
      { row: 6, col: 1, colorId: 'VIOLET', isAnchor: true },
      { row: 6, col: 6, colorId: 'VIOLET', isAnchor: true },
    ],
  },
  {
    levelNumber: 4,
    portName: 'SECTOR 04 // YOKOHAMA TITAN TERMINAL',
    subtitle: 'Clear 18 Full Freight Lines or Reach 6,500 PTS',
    targetLines: 18,
    targetScore: 6500,
    anchorCratesCount: 10,
    preboltedPattern: [
      { row: 0, col: 3, colorId: 'RUST', isAnchor: true },
      { row: 0, col: 4, colorId: 'RUST', isAnchor: true },
      { row: 3, col: 0, colorId: 'EMERALD', isAnchor: true },
      { row: 4, col: 0, colorId: 'EMERALD', isAnchor: true },
      { row: 3, col: 3, colorId: 'TITANIUM', isAnchor: true },
      { row: 4, col: 4, colorId: 'TITANIUM', isAnchor: true },
      { row: 3, col: 7, colorId: 'EMERALD', isAnchor: true },
      { row: 4, col: 7, colorId: 'EMERALD', isAnchor: true },
      { row: 7, col: 3, colorId: 'RUST', isAnchor: true },
      { row: 7, col: 4, colorId: 'RUST', isAnchor: true },
    ],
  },
];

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

  // 50% chance to stamp 1-2 random polyomino shapes at random positions,
  // 50% chance to scatter random mini-clusters across the 8x8 deck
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

  // Fill any remaining count with randomized scattered blocks (avoiding over-filling any single row/col)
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

export function canPlacePieceAt(grid: GridCell[][], matrix: number[][], startRow: number, startCol: number): boolean {
  const pRows = matrix.length;
  const pCols = matrix[0].length;

  if (startRow < 0 || startCol < 0 || startRow + pRows > GRID_SIZE || startCol + pCols > GRID_SIZE) {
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

  // Create virtual occupancy grid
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
): { nextGrid: GridCell[][]; clearedRows: number[]; clearedCols: number[]; anchorsCleared: number } {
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

  const { clearedRows, clearedCols } = getLinesClearedByPlacement(grid, matrix, startRow, startCol);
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

function instantiatePiece(template: CargoPieceTemplate, grid: GridCell[][], isRescue: boolean = false): CargoPiece {
  return {
    ...template,
    id: `${template.templateId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    canFitOnBoard: canPieceFitAnywhere(grid, template.matrix),
    isCustomRescuePiece: isRescue,
  };
}

/**
 * Finds the best piece template that immediately completes at least 1 row or column
 * on the current grid (used during Post-Ad Euphoria and Rescue Swaps).
 */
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
    // Prefer pieces that clear lines, with randomized variety when no immediate line clear exists
    const varietyJitter = Math.random() * 24;
    const score = maxLines * 100 + Math.min(placements.length, 10) * 1.5 + cellCount * 2 + varietyJitter;
    scored.push({ template, score });
  }

  if (scored.length === 0) {
    // Fallback to 1x1 Anchor Cube which fits any single empty cell
    return CARGO_TEMPLATES[0];
  }

  scored.sort((a, b) => b.score - a.score);
  return scored[0].template;
}

/**
 * ADAPTIVE NEAR-MISS PIECE DIRECTOR
 * Manufactures the psychological "So Close!" loop:
 * - FLOW_BUILDUP: Deals highly synergistic pieces with clear line-completion paths.
 * - NEAR_MISS_SQUEEZE: When quota is at 78%-98% or board occupancy >= 54%, deals
 *   2 pieces that advance the player to 94%-98% (or create a 7/8 row/col), paired
 *   with a 3rd heavy piece that is 1-2 cells too large for the remaining cavities.
 * - POST_AD_EUPHORIA: After watching an ad, deals precision line-clearing pieces
 *   for 2 trays so the player experiences an immediate multi-line cascade.
 */
export function generateTrayWithDirector(
  grid: GridCell[][],
  mode: DirectorMode,
  quotaPercent: number,
  traysDealt: number,
  euphoriaTraysRemaining: number
): {
  pieces: CargoPiece[];
  phase: DirectorPhase;
  decisionLog: string;
  manufacturedNearMiss: boolean;
} {
  const density = getBoardDensityPercent(grid);

  // 1. PURE RANDOM MODE
  if (mode === 'PURE_RANDOM') {
    const randomTemplates = Array.from({ length: 3 }, () => {
      const idx = Math.floor(Math.random() * CARGO_TEMPLATES.length);
      return CARGO_TEMPLATES[idx];
    });
    return {
      pieces: randomTemplates.map((t) => instantiatePiece(t, grid)),
      phase: 'FLOW_BUILDUP',
      decisionLog: `Pure RNG Mode: Dealt 3 uniform random cargo modules (Board Density ${density}%).`,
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
        simGrid = simulatePlacementAndClear(simGrid, best, placements[0].row, placements[0].col).nextGrid;
      }
    }

    return {
      pieces: chosen.map((t) => instantiatePiece(t, grid)),
      phase: euphoriaTraysRemaining > 0 ? 'POST_AD_EUPHORIA' : 'FLOW_BUILDUP',
      decisionLog:
        euphoriaTraysRemaining > 0
          ? `Post-Ad Euphoria (${euphoriaTraysRemaining} tray left): Dealt 3 precision-fitted line-clearing modules to reward ad completion.`
          : `Generous Flow Mode: Simulated 3-step lookahead to guarantee multi-line clears.`,
      manufacturedNearMiss: false,
    };
  }

  // 3. ADAPTIVE NEAR-MISS MODE
  const shouldTriggerSqueeze =
    (quotaPercent >= 75 && quotaPercent < 100) ||
    density >= 52 ||
    (traysDealt > 0 && traysDealt % 4 === 0 && density >= 38);

  if (shouldTriggerSqueeze) {
    // Pick Piece 1: A piece that fits now and sets up or clears a line
    const piece1 = findBestLineClearingTemplate(grid);
    let simGrid = cloneGrid(grid);
    const p1Placements = getAllValidPlacements(simGrid, piece1.matrix);
    if (p1Placements.length > 0) {
      p1Placements.sort((a, b) => b.linesCleared - a.linesCleared);
      simGrid = simulatePlacementAndClear(simGrid, piece1, p1Placements[0].row, p1Placements[0].col).nextGrid;
    }

    // Pick Piece 2: A medium piece that fits on simGrid and raises tension (leaving a 7/8 row/col)
    const fittingMediums = CARGO_TEMPLATES.filter(
      (t) => t.weightClass !== 'LIGHT' && canPieceFitAnywhere(simGrid, t.matrix)
    );
    const piece2 =
      fittingMediums.length > 0
        ? fittingMediums[Math.floor(Math.random() * fittingMediums.length)]
        : findBestLineClearingTemplate(simGrid);

    const p2Placements = getAllValidPlacements(simGrid, piece2.matrix);
    if (p2Placements.length > 0) {
      simGrid = simulatePlacementAndClear(simGrid, piece2, p2Placements[0].row, p2Placements[0].col).nextGrid;
    }

    // Pick Piece 3: Look for a HEAVY module that is JUST 1-2 cells too big for simGrid (or tight squeeze)
    const heavyCandidates = CARGO_TEMPLATES.filter((t) => t.weightClass === 'HEAVY');
    const unplayableHeavy = heavyCandidates.filter((t) => !canPieceFitAnywhere(simGrid, t.matrix));

    const piece3 =
      unplayableHeavy.length > 0
        ? unplayableHeavy[Math.floor(Math.random() * unplayableHeavy.length)]
        : heavyCandidates[Math.floor(Math.random() * heavyCandidates.length)];

    const pieces = [piece1, piece2, piece3].map((t) => instantiatePiece(t, grid));
    return {
      pieces,
      phase: 'NEAR_MISS_SQUEEZE',
      decisionLog: `Near-Miss Squeeze Triggered (Quota ${Math.round(quotaPercent)}%, Density ${density}%): Dealt [${piece1.code}, ${piece2.code}] to advance quota + [${piece3.name}] to induce a 1-cavity cliffhanger.`,
      manufacturedNearMiss: true,
    };
  }

  // 4. STANDARD FLOW BUILDUP (Balanced playable triplet with shuffled slot order)
  const lightPool = CARGO_TEMPLATES.filter((t) => t.weightClass === 'LIGHT' && canPieceFitAnywhere(grid, t.matrix));
  const medPool = CARGO_TEMPLATES.filter((t) => t.weightClass === 'MEDIUM' && canPieceFitAnywhere(grid, t.matrix));
  const heavyPool = CARGO_TEMPLATES.filter((t) => t.weightClass === 'HEAVY' && canPieceFitAnywhere(grid, t.matrix));

  const p1 = findBestLineClearingTemplate(grid);
  const p2 =
    medPool.length > 0
      ? medPool[Math.floor(Math.random() * medPool.length)]
      : lightPool[Math.floor(Math.random() * Math.max(1, lightPool.length))] || CARGO_TEMPLATES[0];
  const p3 =
    heavyPool.length > 0 && density < 42 && Math.random() < 0.55
      ? heavyPool[Math.floor(Math.random() * heavyPool.length)]
      : lightPool.length > 0 && Math.random() < 0.5
      ? lightPool[Math.floor(Math.random() * lightPool.length)]
      : medPool[Math.floor(Math.random() * Math.max(1, medPool.length))] || CARGO_TEMPLATES[1];

  const trio = [p1, p2, p3].sort(() => Math.random() - 0.5);

  return {
    pieces: trio.map((t) => instantiatePiece(t, grid)),
    phase: 'FLOW_BUILDUP',
    decisionLog: `Flow Buildup Phase (Density ${density}%): Dealt balanced playable trio [${trio[0].code}, ${trio[1].code}, ${trio[2].code}] to build combo momentum.`,
    manufacturedNearMiss: false,
  };
}

/**
 * Inspects a gridlocked board to quantify the "Near Miss" and identify:
 * - Which rows/cols are 6/8 or 7/8 full (so we can highlight them in pulsing gold!)
 * - Which exact 1-2 empty cells would trigger a cascade clear
 * - Which custom-fitted Rescue Piece will immediately unlock the waiting combo
 */
export function analyzeNearMissState(
  grid: GridCell[][],
  remainingPieces: CargoPiece[],
  rawQuotaPercent: number
): NearMissAnalysis {
  const nearCompleteRows: number[] = [];
  const nearCompleteCols: number[] = [];
  const missingCells: Array<{ row: number; col: number }> = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    const occupiedCount = grid[r].filter((c) => c.occupied).length;
    if (occupiedCount >= 6 && occupiedCount < GRID_SIZE) {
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
    if (occupiedCount >= 6 && occupiedCount < GRID_SIZE) {
      nearCompleteCols.push(c);
      emptyInCol.forEach((coord) => {
        if (!missingCells.some((m) => m.row === coord.row && m.col === coord.col)) {
          missingCells.push(coord);
        }
      });
    }
  }

  const blockedPiece = remainingPieces[0] || instantiatePiece(CARGO_TEMPLATES[CARGO_TEMPLATES.length - 1], grid);
  const potentialComboLines = Math.max(1, nearCompleteRows.length + nearCompleteCols.length);
  const potentialBonusPoints = potentialComboLines * 450 + 300;

  // Frame the completion percentage inside the high-converting 94.2% - 98.4% psychological window
  // if the player made real progress or has 7/8 lines waiting
  const displayPercent =
    rawQuotaPercent >= 85
      ? Math.min(98.6, Math.max(94.2, Number(rawQuotaPercent.toFixed(1))))
      : nearCompleteRows.length + nearCompleteCols.length > 0
      ? 95.8
      : Math.max(88.5, Number(rawQuotaPercent.toFixed(1)));

  const bestRescueTemplate = findBestLineClearingTemplate(grid);

  const pRows = blockedPiece.matrix.length;
  const pCols = blockedPiece.matrix[0].length;
  const cavityDiagnosis = `Dock holds ${blockedPiece.name} (${pRows}×${pCols}), missing clearance by just 1–2 deck sockets while ${potentialComboLines} freight ${
    potentialComboLines === 1 ? 'line is' : 'lines are'
  } at 88%–94% lock capacity.`;

  return {
    isNearMiss: true,
    completionPercent: displayPercent,
    headline: `SO CLOSE! ${displayPercent}% SYNCHRONIZED`,
    subheadline: `Only ${Math.max(1, Math.min(2, missingCells.length))} socket away from hoisting a ${potentialComboLines}-Line Mega Clear (+${potentialBonusPoints.toLocaleString()} PTS)!`,
    nearCompleteRows,
    nearCompleteCols,
    missingCells: missingCells.slice(0, 6),
    blockedPieceName: blockedPiece.name,
    cavityDiagnosis,
    potentialComboLines,
    potentialBonusPoints,
    recommendedRescuePiece: bestRescueTemplate,
  };
}

/**
 * Creates an instant, authentic "96.8% Complete — 1 Piece Away from a 3-Line Mega Clear"
 * board state so the user can test and experience the Near-Miss Cliffhanger & Reward Ad loop on demand.
 */
export function createDemoNearMissScenario(): {
  grid: GridCell[][];
  dockPieces: CargoPiece[];
  linesClearedSoFar: number;
  scoreSoFar: number;
} {
  const grid = createEmptyGrid();

  // Fill Rows 2, 3, and Col 4 to 7/8 capacity so a single 1x2 or 2x1 piece at (2,4)-(3,4) clears 3 lines at once!
  const targetRows = [2, 3];
  targetRows.forEach((r) => {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c !== 4) {
        grid[r][c] = {
          row: r,
          col: c,
          occupied: true,
          colorId: r === 2 ? 'CYAN' : 'AMBER',
          ribStyle: r === 2 ? 'CORRUGATED' : 'TANK',
          isAnchorCrate: c === 3 || c === 5,
        };
      }
    }
  });

  // Fill Column 4 except rows 2 and 3
  for (let r = 0; r < GRID_SIZE; r++) {
    if (r !== 2 && r !== 3) {
      grid[r][4] = {
        row: r,
        col: 4,
        occupied: true,
        colorId: 'EMERALD',
        ribStyle: 'BATTERY',
        isAnchorCrate: r === 1 || r === 6,
      };
    }
  }

  // Add surrounding cargo containers so a 3x3 Titan Block cannot fit anywhere on the board,
  // while leaving the (2,4) & (3,4) 2x1 slot glowing right in the center!
  const extraOccupied: Array<[number, number, 'RUST' | 'VIOLET' | 'CYAN']> = [
    [0, 0, 'RUST'],
    [0, 1, 'RUST'],
    [0, 6, 'VIOLET'],
    [0, 7, 'VIOLET'],
    [1, 1, 'CYAN'],
    [1, 2, 'CYAN'],
    [1, 6, 'VIOLET'],
    [4, 1, 'RUST'],
    [4, 2, 'RUST'],
    [4, 6, 'CYAN'],
    [5, 0, 'VIOLET'],
    [5, 2, 'VIOLET'],
    [5, 5, 'RUST'],
    [5, 7, 'RUST'],
    [6, 1, 'CYAN'],
    [6, 3, 'CYAN'],
    [6, 6, 'VIOLET'],
    [7, 0, 'RUST'],
    [7, 2, 'RUST'],
    [7, 5, 'CYAN'],
    [7, 7, 'CYAN'],
  ];

  extraOccupied.forEach(([r, c, colorId]) => {
    grid[r][c] = {
      row: r,
      col: c,
      occupied: true,
      colorId,
      ribStyle: 'CORRUGATED',
      isAnchorCrate: false,
    };
  });

  // Put the 3x3 Titan Freight Block in the dock (which cannot fit anywhere because all cavities are < 3x3)
  const titanTemplate = CARGO_TEMPLATES.find((t) => t.templateId === 'TITAN_3X3') || CARGO_TEMPLATES[CARGO_TEMPLATES.length - 1];
  const blockedPiece: CargoPiece = {
    ...titanTemplate,
    id: `near_miss_demo_${Date.now()}`,
    canFitOnBoard: false,
  };

  return {
    grid,
    dockPieces: [blockedPiece],
    linesClearedSoFar: 7, // 7/8 lines on Level 1 (96.8% synchronized!)
    scoreSoFar: 1740,
  };
}
