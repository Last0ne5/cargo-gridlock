import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdRewardType,
  CargoPiece,
  FloatingCallout,
  GameMode,
  GameState,
  GridCell,
  NearMissAnalysis,
} from './types/game';
import {
  analyzeNearMissState,
  canPieceFitAnywhere,
  canPlacePieceAt,
  countPieceCells,
  createGridForLevel,
  findBestLineClearingTemplate,
  generateTrayWithDirector,
  getLinesClearedByPlacement,
  GRID_SIZE,
  MANIFEST_LEVELS,
  rotateMatrixClockwise,
  simulatePlacementAndClear,
} from './utils/nearMissDirector';
import { soundEngine } from './utils/audioHaptics';
import { CargoTileSVG } from './components/CargoTileSVG';
import { ParticleCanvas, ParticleCanvasHandle } from './components/ParticleCanvas';
import {
  NearMissRevivalModal,
  SimulatedRewardAdModal,
} from './components/NearMissModals';
import { OfflineIndicator } from './components/PWAInstallUI';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCw,
  Tv,
  Trophy,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('MANIFEST_CAMPAIGN');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  const [grid, setGrid] = useState<GridCell[][]>(() =>
    createGridForLevel(MANIFEST_LEVELS[0])
  );
  const [dockPieces, setDockPieces] = useState<Array<CargoPiece | null>>([]);
  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);

  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragPointerPos, setDragPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverPlacement, setHoverPlacement] = useState<{
    row: number;
    col: number;
    isValid: boolean;
    clearedRows: number[];
    clearedCols: number[];
  } | null>(null);

  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(4850);
  const [linesClearedInLevel, setLinesClearedInLevel] = useState<number>(0);
  const [totalLinesCleared, setTotalLinesCleared] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [rotateCharges, setRotateCharges] = useState<number>(3);
  const [boardShake, setBoardShake] = useState<'NONE' | 'SNAP' | 'HOIST' | 'JAM'>('NONE');
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);

  const [traysDealt, setTraysDealt] = useState<number>(1);
  const [euphoriaTraysLeft, setEuphoriaTraysLeft] = useState<number>(0);
  const [nearMissAnalysis, setNearMissAnalysis] = useState<NearMissAnalysis | null>(null);
  const [pendingAdReward, setPendingAdReward] = useState<AdRewardType>('PRECISION_FIT_SWAP');

  const boardRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const lastHoverCoordRef = useRef<string>('');

  const currentLevel = useMemo(
    () =>
      gameMode === 'MANIFEST_CAMPAIGN'
        ? MANIFEST_LEVELS[levelIndex % MANIFEST_LEVELS.length]
        : null,
    [gameMode, levelIndex]
  );

  const quotaCompletionPercent = useMemo(() => {
    if (!currentLevel) {
      const modLines = linesClearedInLevel % 15;
      return Math.min(99, Math.round((modLines / 15) * 100));
    }
    const lineProgress = (linesClearedInLevel / currentLevel.targetLines) * 100;
    const scoreProgress = (score / currentLevel.targetScore) * 100;
    return Math.min(100, Number(Math.max(lineProgress, scoreProgress).toFixed(1)));
  }, [currentLevel, linesClearedInLevel, score]);

  const spawnFloatingCallout = useCallback(
    (text: string, subtext: string | undefined, color: string) => {
      const id = `callout_${Date.now()}_${Math.random()}`;
      setCallouts((prev) => [
        ...prev.slice(-2),
        {
          id,
          x: 50,
          y: 44,
          text,
          subtext,
          color,
          createdAt: Date.now(),
        },
      ]);
      setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 1250);
    },
    []
  );

  const startNewSession = useCallback(
    (targetMode: GameMode, targetLevelIdx: number = 0) => {
      const lvl =
        targetMode === 'MANIFEST_CAMPAIGN'
          ? MANIFEST_LEVELS[targetLevelIdx % MANIFEST_LEVELS.length]
          : null;
      const initialGrid = createGridForLevel(lvl);
      const dealt = generateTrayWithDirector(initialGrid, 'ADAPTIVE_NEAR_MISS', 0, 1, 0);

      setGameMode(targetMode);
      setLevelIndex(targetLevelIdx);
      setGrid(initialGrid);
      setDockPieces(dealt.pieces);
      setSelectedPieceIndex(null);
      setDraggingIndex(null);
      setHoverPlacement(null);
      setScore(0);
      setLinesClearedInLevel(0);
      setComboStreak(0);
      setRotateCharges(3);
      setTraysDealt(1);
      setEuphoriaTraysLeft(0);
      setNearMissAnalysis(null);
      setGameState('PLAYING');
      soundEngine.playSnapLock(2);
    },
    []
  );

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const activePieceIndex = draggingIndex !== null ? draggingIndex : selectedPieceIndex;
  const activePiece =
    activePieceIndex !== null && dockPieces[activePieceIndex]
      ? dockPieces[activePieceIndex]
      : null;

  const handleRotateBooster = useCallback(() => {
    if (gameState !== 'PLAYING') return;
    if (rotateCharges <= 0) {
      setPendingAdReward('BONUS_ROTATE_PACK');
      setGameState('REWARD_AD_PLAYER');
      return;
    }

    const hasPieces = dockPieces.some(Boolean);
    if (!hasPieces) return;

    soundEngine.playPickup();
    setRotateCharges((c) => Math.max(0, c - 1));
    setDockPieces((prev) =>
      prev.map((piece, idx) => {
        if (!piece) return null;
        if (activePieceIndex !== null && activePieceIndex !== idx) return piece;
        const rotatedMatrix = rotateMatrixClockwise(piece.matrix);
        return {
          ...piece,
          matrix: rotatedMatrix,
          canFitOnBoard: canPieceFitAnywhere(grid, rotatedMatrix),
        };
      })
    );
  }, [activePieceIndex, dockPieces, gameState, grid, rotateCharges]);

  const commitPiecePlacement = useCallback(
    (pieceIdx: number, startRow: number, startCol: number) => {
      const piece = dockPieces[pieceIdx];
      if (!piece) return;
      if (!canPlacePieceAt(grid, piece.matrix, startRow, startCol)) {
        soundEngine.playInvalidDrop();
        return;
      }

      const { nextGrid, clearedRows, clearedCols, anchorsCleared } =
        simulatePlacementAndClear(grid, piece, startRow, startCol);
      const linesCount = clearedRows.length + clearedCols.length;
      const cellCount = countPieceCells(piece.matrix);

      soundEngine.playSnapLock(cellCount);

      if (boardRef.current && particleRef.current) {
        const rect = boardRef.current.getBoundingClientRect();
        const cellW = rect.width / GRID_SIZE;
        const cellH = rect.height / GRID_SIZE;
        const centerX = rect.left + (startCol + piece.matrix[0].length / 2) * cellW;
        const centerY = rect.top + (startRow + piece.matrix.length / 2) * cellH;
        particleRef.current.spawnSnapSparks(centerX, centerY);

        clearedRows.forEach((r) => {
          particleRef.current?.spawnLineHoistBurst(
            rect.left,
            rect.top + r * cellH,
            rect.width,
            cellH
          );
        });
        clearedCols.forEach((c) => {
          particleRef.current?.spawnLineHoistBurst(
            rect.left + c * cellW,
            rect.top,
            cellW,
            rect.height
          );
        });
      }

      const nextStreak = linesCount > 0 ? comboStreak + 1 : 0;
      const isAllClear = nextGrid.every((r) => r.every((c) => !c.occupied));
      const basePlacementPts = cellCount * 15;
      const lineClearPts =
        linesCount > 0
          ? linesCount * 220 * Math.max(1, linesCount) +
            nextStreak * 120 +
            anchorsCleared * 180 +
            (isAllClear ? 1000 : 0)
          : 0;
      const gainedPoints = basePlacementPts + lineClearPts;
      const updatedScore = score + gainedPoints;
      const updatedLevelLines = linesClearedInLevel + linesCount;

      if (linesCount > 0) {
        soundEngine.playLineHoist(linesCount, nextStreak, isAllClear);
        setBoardShake('HOIST');
        const label = isAllClear
          ? 'ALL CLEAR!'
          : linesCount >= 3
          ? `MEGA ×${linesCount}!`
          : linesCount === 2
          ? 'DOUBLE CLEAR!'
          : nextStreak > 1
          ? `COMBO ×${nextStreak}!`
          : 'LINE CLEARED!';
        spawnFloatingCallout(
          label,
          `+${gainedPoints.toLocaleString()}`,
          isAllClear || linesCount >= 2 ? '#FACC15' : '#34D399'
        );
      } else {
        setBoardShake('SNAP');
      }
      setTimeout(() => setBoardShake('NONE'), 180);

      setGrid(nextGrid);
      setScore(updatedScore);
      setHighScore((prev) => Math.max(prev, updatedScore));
      setLinesClearedInLevel(updatedLevelLines);
      setTotalLinesCleared((prev) => prev + linesCount);
      setComboStreak(nextStreak);
      setBestCombo((prev) => Math.max(prev, nextStreak));
      setSelectedPieceIndex(null);
      setDraggingIndex(null);
      setHoverPlacement(null);

      if (
        currentLevel &&
        (updatedLevelLines >= currentLevel.targetLines ||
          updatedScore >= currentLevel.targetScore)
      ) {
        setTimeout(() => {
          soundEngine.playAdRewardUnlock();
          setGameState('ROUND_SUMMARY');
        }, 420);
        return;
      }

      const updatedDock = dockPieces.map((p, idx) =>
        idx === pieceIdx
          ? null
          : p
          ? { ...p, canFitOnBoard: canPieceFitAnywhere(nextGrid, p.matrix) }
          : null
      );

      const remainingValidPieces = updatedDock.filter((p): p is CargoPiece => p !== null);

      if (remainingValidPieces.length === 0) {
        const nextTraysDealt = traysDealt + 1;
        const nextEuphoria = Math.max(0, euphoriaTraysLeft - 1);
        const newQuotaPct = currentLevel
          ? Math.max(
              (updatedLevelLines / currentLevel.targetLines) * 100,
              (updatedScore / currentLevel.targetScore) * 100
            )
          : (updatedLevelLines % 15) * 6.6;

        const dealt = generateTrayWithDirector(
          nextGrid,
          'ADAPTIVE_NEAR_MISS',
          newQuotaPct,
          nextTraysDealt,
          nextEuphoria
        );

        setDockPieces(dealt.pieces);
        setTraysDealt(nextTraysDealt);
        setEuphoriaTraysLeft(nextEuphoria);

        if (dealt.pieces.every((p) => !p.canFitOnBoard)) {
          const analysis = analyzeNearMissState(nextGrid, dealt.pieces, newQuotaPct);
          setNearMissAnalysis(analysis);
          setBoardShake('JAM');
          soundEngine.playNearMissJam();
          setTimeout(() => {
            setBoardShake('NONE');
            setGameState('NEAR_MISS_REVIVAL');
          }, 550);
        }
      } else {
        setDockPieces(updatedDock);

        const anyCanFit = remainingValidPieces.some((p) => p.canFitOnBoard);
        if (!anyCanFit) {
          const newQuotaPct = currentLevel
            ? Math.max(
                (updatedLevelLines / currentLevel.targetLines) * 100,
                (updatedScore / currentLevel.targetScore) * 100
              )
            : 94.8;
          const analysis = analyzeNearMissState(
            nextGrid,
            remainingValidPieces,
            newQuotaPct
          );
          setNearMissAnalysis(analysis);
          setBoardShake('JAM');
          soundEngine.playNearMissJam();
          setTimeout(() => {
            setBoardShake('NONE');
            setGameState('NEAR_MISS_REVIVAL');
          }, 550);
        }
      }
    },
    [
      comboStreak,
      currentLevel,
      dockPieces,
      euphoriaTraysLeft,
      grid,
      linesClearedInLevel,
      score,
      spawnFloatingCallout,
      traysDealt,
    ]
  );

  const resolveBoardPlacementFromPoint = useCallback(
    (clientX: number, clientY: number, piece: CargoPiece) => {
      if (!boardRef.current) return null;
      const rect = boardRef.current.getBoundingClientRect();
      const cellW = rect.width / GRID_SIZE;
      const cellH = rect.height / GRID_SIZE;

      const adjustedY = clientY - cellH * 0.65;

      const pRows = piece.matrix.length;
      const pCols = piece.matrix[0].length;

      const rawCol = Math.round((clientX - rect.left) / cellW - pCols / 2);
      const rawRow = Math.round((adjustedY - rect.top) / cellH - pRows / 2);

      if (canPlacePieceAt(grid, piece.matrix, rawRow, rawCol)) {
        const { clearedRows, clearedCols } = getLinesClearedByPlacement(
          grid,
          piece.matrix,
          rawRow,
          rawCol
        );
        return {
          row: rawRow,
          col: rawCol,
          isValid: true,
          clearedRows,
          clearedCols,
        };
      }

      const isInsideBoard =
        clientX >= rect.left - cellW * 0.6 &&
        clientX <= rect.right + cellW * 0.6 &&
        adjustedY >= rect.top - cellH * 0.6 &&
        adjustedY <= rect.bottom + cellH * 0.6;

      if (!isInsideBoard) return null;

      let bestCandidate: { row: number; col: number; dist: number } | null = null;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const tr = rawRow + dr;
          const tc = rawCol + dc;
          if (canPlacePieceAt(grid, piece.matrix, tr, tc)) {
            const dist = Math.hypot(dr, dc);
            if (!bestCandidate || dist < bestCandidate.dist) {
              bestCandidate = { row: tr, col: tc, dist };
            }
          }
        }
      }

      if (bestCandidate) {
        const { clearedRows, clearedCols } = getLinesClearedByPlacement(
          grid,
          piece.matrix,
          bestCandidate.row,
          bestCandidate.col
        );
        return {
          row: bestCandidate.row,
          col: bestCandidate.col,
          isValid: true,
          clearedRows,
          clearedCols,
        };
      }

      const clampedRow = Math.max(0, Math.min(GRID_SIZE - pRows, rawRow));
      const clampedCol = Math.max(0, Math.min(GRID_SIZE - pCols, rawCol));
      return {
        row: clampedRow,
        col: clampedCol,
        isValid: false,
        clearedRows: [],
        clearedCols: [],
      };
    },
    [grid]
  );

  useEffect(() => {
    if (draggingIndex === null) return;
    const piece = dockPieces[draggingIndex];
    if (!piece) return;

    const handlePointerMove = (e: PointerEvent) => {
      setDragPointerPos({ x: e.clientX, y: e.clientY });
      const resolved = resolveBoardPlacementFromPoint(e.clientX, e.clientY, piece);
      setHoverPlacement(resolved);

      if (resolved && resolved.isValid) {
        const coordKey = `${resolved.row},${resolved.col}`;
        if (coordKey !== lastHoverCoordRef.current) {
          lastHoverCoordRef.current = coordKey;
          const totalCleared = resolved.clearedRows.length + resolved.clearedCols.length;
          if (totalCleared > 0) {
            soundEngine.playLineTelegraph(totalCleared);
          } else {
            soundEngine.playHoverTick();
          }
        }
      } else {
        lastHoverCoordRef.current = '';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const resolved = resolveBoardPlacementFromPoint(e.clientX, e.clientY, piece);
      if (resolved && resolved.isValid) {
        commitPiecePlacement(draggingIndex, resolved.row, resolved.col);
      } else {
        setSelectedPieceIndex(draggingIndex);
        setDraggingIndex(null);
        setDragPointerPos(null);
        setHoverPlacement(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [commitPiecePlacement, dockPieces, draggingIndex, resolveBoardPlacementFromPoint]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewSession(gameMode, 0);
      } else if (gameState === 'PLAYING') {
        if (e.key === 'Escape') {
          setGameState('PAUSED');
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRotateBooster();
        }
      } else if (gameState === 'PAUSED' && e.key === 'Escape') {
        setGameState('PLAYING');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameMode, gameState, handleRotateBooster, startNewSession]);

  const handleCompleteRewardAd = useCallback(() => {
    setEuphoriaTraysLeft(2);

    if (pendingAdReward === 'BONUS_ROTATE_PACK') {
      setRotateCharges((c) => c + 2);
      setGameState('PLAYING');
      return;
    }

    if (pendingAdReward === 'PRECISION_FIT_SWAP') {
      const rescueTemplate =
        nearMissAnalysis?.recommendedRescuePiece || findBestLineClearingTemplate(grid);
      const rescuePiece: CargoPiece = {
        ...rescueTemplate,
        id: `rescue_${Date.now()}`,
        canFitOnBoard: true,
        isCustomRescuePiece: true,
      };

      let replaced = false;
      const nextDock = dockPieces.map((p) => {
        if (p && !p.canFitOnBoard && !replaced) {
          replaced = true;
          return rescuePiece;
        }
        return p;
      });
      if (!replaced) {
        nextDock[0] = rescuePiece;
      }

      setDockPieces(nextDock);
      setNearMissAnalysis(null);
      spawnFloatingCallout('PERFECT PIECE READY!', undefined, '#34D399');
      setGameState('PLAYING');
      return;
    }

    if (pendingAdReward === 'CRANE_3X3_AIRLIFT') {
      const nextGrid = grid.map((row) =>
        row.map((cell) => {
          if (cell.row >= 2 && cell.row <= 4 && cell.col >= 2 && cell.col <= 4) {
            return {
              ...cell,
              occupied: false,
              colorId: null,
              ribStyle: null,
              isAnchorCrate: false,
            };
          }
          return cell;
        })
      );

      if (boardRef.current && particleRef.current) {
        const rect = boardRef.current.getBoundingClientRect();
        particleRef.current.spawnLineHoistBurst(
          rect.left + rect.width * 0.25,
          rect.top + rect.height * 0.25,
          rect.width * 0.5,
          rect.height * 0.5
        );
      }

      const updatedDock = dockPieces.map((p) =>
        p ? { ...p, canFitOnBoard: canPieceFitAnywhere(nextGrid, p.matrix) } : null
      );

      setGrid(nextGrid);
      setDockPieces(updatedDock);
      setNearMissAnalysis(null);
      spawnFloatingCallout('3×3 CLEARED!', undefined, '#38BDF8');
      setGameState('PLAYING');
    }
  }, [dockPieces, grid, nearMissAnalysis, pendingAdReward, spawnFloatingCallout]);

  const ghostCoveredCoords = useMemo(() => {
    const map = new Set<string>();
    if (!hoverPlacement || !activePiece) return map;
    for (let r = 0; r < activePiece.matrix.length; r++) {
      for (let c = 0; c < activePiece.matrix[0].length; c++) {
        if (activePiece.matrix[r][c] === 1) {
          map.add(`${hoverPlacement.row + r},${hoverPlacement.col + c}`);
        }
      }
    }
    return map;
  }, [activePiece, hoverPlacement]);

  const telegraphedRows = useMemo(
    () => new Set(hoverPlacement?.isValid ? hoverPlacement.clearedRows : []),
    [hoverPlacement]
  );
  const telegraphedCols = useMemo(
    () => new Set(hoverPlacement?.isValid ? hoverPlacement.clearedCols : []),
    [hoverPlacement]
  );

  const nearMissMissingSet = useMemo(() => {
    const set = new Set<string>();
    if (nearMissAnalysis) {
      nearMissAnalysis.missingCells.forEach((m) => set.add(`${m.row},${m.col}`));
    }
    return set;
  }, [nearMissAnalysis]);

  // ============================================================================
  // 1. SIMPLE, ATTRACTIVE MOBILE TITLE SCREEN
  // ============================================================================
  if (gameState === 'TITLE_MENU') {
    return (
      <main className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex flex-col items-center justify-center px-6 select-none">
        <OfflineIndicator />

        {/* Atmospheric Twilight Port Backdrop */}
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/cargo_port_hero_backdrop_1795029092961.jpg"
            alt="Cargo Port Backdrop"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A]" />
        )}

        {/* Measured Contrast Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/55" />

        {/* Clean Centered Hero Column */}
        <div className="relative z-10 w-full max-w-sm flex flex-col items-center text-center space-y-7">
          {/* Tactile 2×2 Cargo Block Emblem + Title Lockup */}
          <div className="flex flex-col items-center space-y-4">
            <div className="grid grid-cols-2 gap-2 p-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-2xl">
              <div className="w-12 h-12">
                <CargoTileSVG colorId="CYAN" ribStyle="CORRUGATED" />
              </div>
              <div className="w-12 h-12">
                <CargoTileSVG colorId="AMBER" ribStyle="TANK" isAnchorCrate={true} />
              </div>
              <div className="w-12 h-12">
                <CargoTileSVG colorId="EMERALD" ribStyle="BATTERY" isTelegraphClear={true} />
              </div>
              <div className="w-12 h-12">
                <CargoTileSVG colorId="RUST" ribStyle="HAZARD" />
              </div>
            </div>

            <svg
              viewBox="0 0 360 54"
              className="w-72 sm:w-80 h-auto block"
              aria-label="Cargo Gridlock"
            >
              <text
                x="180"
                y="42"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="Oswald, sans-serif"
                fontWeight="700"
                fontSize="44"
                letterSpacing="2.5"
              >
                CARGO GRIDLOCK
              </text>
            </svg>

            {/* Clean Unboxed High Score Readout */}
            <div className="flex items-center gap-2 text-sm text-amber-400 font-mono-tabular font-semibold">
              <Trophy className="w-4 h-4" />
              <span>BEST SCORE: {highScore.toLocaleString()}</span>
            </div>
          </div>

          {/* Simple 2-Button Mode Switcher */}
          <div className="w-full grid grid-cols-2 gap-2 p-1.5 bg-slate-900/90 border border-slate-800 rounded-xl">
            <button
              onClick={() => setGameMode('MANIFEST_CAMPAIGN')}
              className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                gameMode === 'MANIFEST_CAMPAIGN'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Level Campaign
            </button>
            <button
              onClick={() => setGameMode('ENDLESS_SURGE')}
              className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                gameMode === 'ENDLESS_SURGE'
                  ? 'bg-cyan-400 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Classic Endless
            </button>
          </div>

          {/* Big Primary Play Button */}
          <div className="w-full">
            <button
              onClick={() => startNewSession(gameMode, 0)}
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 active:scale-[0.98] text-slate-950 font-display text-2xl font-bold tracking-wider rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <Play className="w-6 h-6 fill-current" />
              <span>PLAY NOW</span>
            </button>
          </div>

          {/* Single Flat Control-Hint Line */}
          <div className="text-xs text-slate-400">
            Drag blocks to grid · Fill rows or columns to clear
          </div>
        </div>
      </main>
    );
  }

  // ============================================================================
  // 2. CLEAN, DISTRACTION-FREE GAMEPLAY VIEW
  // ============================================================================
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex flex-col justify-between select-none">
      <OfflineIndicator />
      <ParticleCanvas ref={particleRef} />

      {/* MINIMAL PERIMETER TOP BAR */}
      <header className="relative z-30 w-full max-w-md mx-auto px-4 pt-3 pb-1 flex items-center justify-between">
        {/* Best Score */}
        <div className="flex items-center gap-1.5 text-amber-400 font-mono-tabular">
          <Trophy className="w-4 h-4 shrink-0" />
          <span className="text-sm font-bold">{highScore.toLocaleString()}</span>
        </div>

        {/* Center Main Score */}
        <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {score.toLocaleString()}
        </div>

        {/* Audio & Pause Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleToggleMute}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer"
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer"
            aria-label="Pause Game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Clean Progress Bar (For Campaign Mode) */}
      {currentLevel && (
        <div className="w-full max-w-md mx-auto px-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular mb-1">
            <span>LEVEL {currentLevel.levelNumber}</span>
            <span className="text-emerald-400 font-semibold">
              {linesClearedInLevel} / {currentLevel.targetLines} LINES
            </span>
          </div>
          <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
              style={{ width: `${Math.min(100, quotaCompletionPercent)}%` }}
            />
          </div>
        </div>
      )}

      {/* CENTER PLAYFIELD: 8×8 CARGO GRID */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-1">
        <div
          ref={boardRef}
          className={`relative w-full max-w-[410px] sm:max-w-[440px] aspect-square bg-[#161F30] p-2.5 rounded-2xl border-2 shadow-2xl transition-transform duration-100 ${
            boardShake === 'HOIST'
              ? 'scale-[1.02] border-emerald-400/70'
              : boardShake === 'SNAP'
              ? 'scale-[0.992] border-slate-700'
              : boardShake === 'JAM'
              ? 'translate-x-1 border-amber-500'
              : 'border-slate-700/90'
          }`}
        >
          {/* Floating Combo Callouts */}
          <div className="absolute inset-0 pointer-events-none z-30 flex flex-col items-center justify-center">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="px-4 py-2 rounded-xl bg-slate-950/90 border border-slate-700 shadow-2xl text-center animate-bounce"
              >
                <div
                  className="font-display text-xl font-bold tracking-wide"
                  style={{ color: c.color }}
                >
                  {c.text}
                </div>
                {c.subtext && (
                  <div className="font-mono-tabular text-xs text-slate-200">
                    {c.subtext}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 8×8 Socket Grid */}
          <div className="w-full h-full grid grid-cols-8 grid-rows-8 gap-1.5">
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const coordKey = `${rIdx},${cIdx}`;
                const isGhostCell = ghostCoveredCoords.has(coordKey);
                const isTelegraphLine =
                  telegraphedRows.has(rIdx) || telegraphedCols.has(cIdx);
                const isNearMissSocket = nearMissMissingSet.has(coordKey);

                return (
                  <button
                    key={coordKey}
                    type="button"
                    onPointerEnter={() => {
                      if (draggingIndex === null && selectedPieceIndex !== null && activePiece) {
                        const valid = canPlacePieceAt(grid, activePiece.matrix, rIdx, cIdx);
                        const { clearedRows, clearedCols } = valid
                          ? getLinesClearedByPlacement(grid, activePiece.matrix, rIdx, cIdx)
                          : { clearedRows: [], clearedCols: [] };
                        setHoverPlacement({
                          row: rIdx,
                          col: cIdx,
                          isValid: valid,
                          clearedRows,
                          clearedCols,
                        });
                      }
                    }}
                    onClick={() => {
                      if (selectedPieceIndex !== null && activePiece) {
                        commitPiecePlacement(selectedPieceIndex, rIdx, cIdx);
                      }
                    }}
                    className={`relative w-full h-full rounded-md transition-colors duration-100 flex items-center justify-center ${
                      cell.occupied
                        ? 'bg-slate-900'
                        : isGhostCell && hoverPlacement?.isValid
                        ? 'bg-emerald-500/20 ring-2 ring-emerald-400'
                        : isGhostCell && !hoverPlacement?.isValid
                        ? 'bg-rose-500/25 ring-1 ring-rose-400'
                        : isNearMissSocket
                        ? 'bg-amber-500/25 ring-2 ring-amber-400 animate-pulse-fast'
                        : 'bg-[#0F172A]/90 hover:bg-slate-900 border border-slate-800/80'
                    }`}
                    aria-label={`Row ${rIdx + 1} Column ${cIdx + 1}`}
                  >
                    {cell.occupied && cell.colorId && cell.ribStyle && (
                      <div
                        className={
                          cell.justSnapped ? 'w-full h-full animate-bolt-snap' : 'w-full h-full'
                        }
                      >
                        <CargoTileSVG
                          colorId={cell.colorId}
                          ribStyle={cell.ribStyle}
                          isAnchorCrate={cell.isAnchorCrate}
                          isTelegraphClear={isTelegraphLine}
                        />
                      </div>
                    )}

                    {!cell.occupied && isGhostCell && activePiece && hoverPlacement?.isValid && (
                      <CargoTileSVG
                        colorId={activePiece.colorId}
                        ribStyle={activePiece.ribStyle}
                        isGhostPreview={true}
                        isTelegraphClear={isTelegraphLine}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* CLEAN BOTTOM DOCK: 3 BLOCK SLOTS + SIMPLE ROTATE/CRANE BUTTONS */}
      <footer className="relative z-30 w-full max-w-md mx-auto px-4 pb-4 pt-1 space-y-2.5">
        {/* 3 Clean Block Slots (No text clutter inside slots) */}
        <div className="grid grid-cols-3 gap-2.5 bg-[#161F30] border border-slate-800 p-2.5 rounded-2xl">
          {dockPieces.map((piece, idx) => {
            if (!piece) {
              return (
                <div
                  key={`empty_${idx}`}
                  className="h-24 rounded-xl bg-slate-950/30 border border-slate-800/40"
                />
              );
            }

            const isSelected = activePieceIndex === idx;
            const isBeingDragged = draggingIndex === idx;
            const pRows = piece.matrix.length;
            const pCols = piece.matrix[0].length;
            const tilePx = Math.max(16, Math.min(24, Math.floor(72 / Math.max(pRows, pCols))));

            return (
              <div
                key={piece.id}
                onPointerDown={(e) => {
                  e.preventDefault();
                  soundEngine.playPickup();
                  setSelectedPieceIndex(idx);
                  setDraggingIndex(idx);
                  setDragPointerPos({ x: e.clientX, y: e.clientY });
                }}
                onClick={() => {
                  soundEngine.playPickup();
                  setSelectedPieceIndex(selectedPieceIndex === idx ? null : idx);
                }}
                className={`relative h-24 rounded-xl border flex items-center justify-center transition-all cursor-grab active:cursor-grabbing ${
                  isSelected
                    ? 'bg-slate-800 border-amber-400 shadow-lg scale-[1.03]'
                    : piece.isCustomRescuePiece
                    ? 'bg-emerald-950/40 border-emerald-400'
                    : piece.canFitOnBoard
                    ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-900/40 border-slate-800/50 opacity-45'
                }`}
              >
                <div className={isBeingDragged ? 'opacity-25' : 'opacity-100'}>
                  <div
                    className="grid gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${pCols}, ${tilePx}px)`,
                    }}
                  >
                    {piece.matrix.map((row, r) =>
                      row.map((val, c) => (
                        <div
                          key={`${r}-${c}`}
                          style={{ width: `${tilePx}px`, height: `${tilePx}px` }}
                        >
                          {val === 1 ? (
                            <CargoTileSVG
                              colorId={piece.colorId}
                              ribStyle={piece.ribStyle}
                              isTelegraphClear={Boolean(piece.isCustomRescuePiece)}
                            />
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Compact Bottom Utility Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleRotateBooster}
            className="py-2.5 px-4 bg-[#161F30] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4 text-amber-400" />
            <span>Rotate</span>
            <span className="font-mono-tabular text-amber-400 font-bold">
              {rotateCharges > 0 ? `(${rotateCharges})` : '(Ad)'}
            </span>
          </button>

          <button
            onClick={() => {
              setPendingAdReward('CRANE_3X3_AIRLIFT');
              setGameState('REWARD_AD_PLAYER');
            }}
            className="py-2.5 px-4 bg-[#161F30] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
          >
            <Tv className="w-4 h-4 text-cyan-400" />
            <span>Clear 3×3 (Ad)</span>
          </button>
        </div>
      </footer>

      {/* FLOATING DRAG FOLLOWER */}
      {draggingIndex !== null && activePiece && dragPointerPos && (
        <div
          className="fixed pointer-events-none z-50"
          style={{
            left: dragPointerPos.x,
            top: dragPointerPos.y - 28,
            transform: 'translate(-50%, -50%) scale(1.06)',
          }}
        >
          <div
            className="grid gap-1 drop-shadow-2xl"
            style={{
              gridTemplateColumns: `repeat(${activePiece.matrix[0].length}, 42px)`,
            }}
          >
            {activePiece.matrix.map((row, r) =>
              row.map((val, c) => (
                <div key={`drag_${r}_${c}`} className="w-[42px] h-[42px]">
                  {val === 1 ? (
                    <CargoTileSVG
                      colorId={activePiece.colorId}
                      ribStyle={activePiece.ribStyle}
                    />
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {gameState === 'PAUSED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80">
          <div className="w-full max-w-xs bg-[#141C2B] border border-slate-700 rounded-2xl p-6 space-y-4 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white tracking-wide">
              PAUSED
            </h2>
            <div className="space-y-2.5">
              <button
                onClick={() => setGameState('PLAYING')}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm cursor-pointer"
              >
                Resume
              </button>
              <button
                onClick={() => startNewSession(gameMode, levelIndex)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Restart
              </button>
              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2 text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEAR-MISS CLIFFHANGER REVIVAL MODAL */}
      {gameState === 'NEAR_MISS_REVIVAL' && nearMissAnalysis && (
        <NearMissRevivalModal
          analysis={nearMissAnalysis}
          onStartRewardAd={(rewardType) => {
            setPendingAdReward(rewardType);
            setGameState('REWARD_AD_PLAYER');
          }}
          onDeclineAndEndShift={() => setGameState('GAME_OVER')}
        />
      )}

      {/* 5-SECOND INTERACTIVE SIMULATED REWARD AD OVERLAY */}
      {gameState === 'REWARD_AD_PLAYER' && (
        <SimulatedRewardAdModal
          rewardType={pendingAdReward}
          onCompleteAd={handleCompleteRewardAd}
          onCancelAd={() =>
            setGameState(nearMissAnalysis ? 'NEAR_MISS_REVIVAL' : 'PLAYING')
          }
        />
      )}

      {/* LEVEL COMPLETE MODAL */}
      {gameState === 'ROUND_SUMMARY' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="w-full max-w-sm bg-[#141C2B] border border-emerald-500/50 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-2">
              <Trophy className="w-10 h-10 text-amber-400" />
              <h2 className="font-display text-3xl font-bold text-white">
                LEVEL CLEARED!
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono-tabular">
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Score</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Best Combo</div>
                <div className="text-lg font-bold text-amber-400 mt-0.5">
                  ×{Math.max(1, bestCombo)}
                </div>
              </div>
            </div>

            <button
              onClick={() => startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1)}
              className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next Level</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="w-full max-w-sm bg-[#141C2B] border border-slate-700 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white">
              NO MORE MOVES
            </h2>

            <div className="grid grid-cols-2 gap-3 font-mono-tabular">
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Score</div>
                <div className="text-xl font-bold text-white mt-1">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Best</div>
                <div className="text-xl font-bold text-amber-400 mt-1">
                  {highScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => startNewSession(gameMode, levelIndex)}
                className="flex-1 py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="py-3.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-sm cursor-pointer"
              >
                Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
