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
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallUI';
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
  // Core Game Shell State
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('MANIFEST_CAMPAIGN');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  // Board & Dock State
  const [grid, setGrid] = useState<GridCell[][]>(() =>
    createGridForLevel(MANIFEST_LEVELS[0])
  );
  const [dockPieces, setDockPieces] = useState<Array<CargoPiece | null>>([]);
  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);

  // Drag & Magnetic Snap Preview State
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragPointerPos, setDragPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverPlacement, setHoverPlacement] = useState<{
    row: number;
    col: number;
    isValid: boolean;
    clearedRows: number[];
    clearedCols: number[];
  } | null>(null);

  // Score, Progression & Tactile Juice State
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(4850);
  const [linesClearedInLevel, setLinesClearedInLevel] = useState<number>(0);
  const [totalLinesCleared, setTotalLinesCleared] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [rotateCharges, setRotateCharges] = useState<number>(3);
  const [boardShake, setBoardShake] = useState<'NONE' | 'SNAP' | 'HOIST' | 'JAM'>('NONE');
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);

  // Silent Adaptive Near-Miss Pacing & Reward Ad Loop State (Always uses ADAPTIVE_NEAR_MISS)
  const [traysDealt, setTraysDealt] = useState<number>(1);
  const [adsWatchedCount, setAdsWatchedCount] = useState<number>(0);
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

  // Calculate Manifest Quota Completion Percentage (0 - 100%)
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
        ...prev.slice(-3),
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
      }, 1350);
    },
    []
  );

  // Initialize or Reset a Level / Run (Always uses ADAPTIVE_NEAR_MISS invisibly)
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
          ? 'FULL DECK SWEEP!'
          : linesCount >= 3
          ? `MEGA HOIST ×${linesCount}!`
          : linesCount === 2
          ? 'DOUBLE LINE HOIST!'
          : nextStreak > 1
          ? `STREAK ×${nextStreak} LOCK!`
          : 'FREIGHT LINE HOISTED!';
        spawnFloatingCallout(
          label,
          `+${gainedPoints.toLocaleString()} PTS`,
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
    setAdsWatchedCount((c) => c + 1);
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
      spawnFloatingCallout(
        'CUSTOM-FIT RESCUE UNLOCKED!',
        'Drop glowing module to hoist waiting lines',
        '#34D399'
      );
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
      spawnFloatingCallout('3×3 CRANE AIRLIFT COMPLETE!', 'Central cargo bay cleared', '#38BDF8');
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
  // 1. TITLE SCREEN (Full-Viewport Mobile-Ready Game Shell)
  // ============================================================================
  if (gameState === 'TITLE_MENU') {
    return (
      <main className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex items-center justify-center select-none">
        <OfflineIndicator />

        {!heroImgFailed ? (
          <img
            src="/src/assets/images/cargo_port_hero_backdrop_1795029092961.jpg"
            alt="Automated maritime cargo port deck at twilight"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center scale-105 transition-transform duration-1000"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/50" />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Bespoke SVG Title Lockup, Mode Selection & Primary Start CTA */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-400 tracking-wider">
                <span>AUTOMATED FREIGHT PUZZLE</span>
                <span aria-hidden="true">·</span>
                <span>ZERO-TIMER 8×8 DECK</span>
              </div>

              <svg
                viewBox="0 0 540 86"
                className="w-full max-w-lg h-auto block"
                aria-label="Cargo Gridlock"
              >
                <path
                  d="M4 22 L4 6 L22 6 M536 22 L536 6 L518 6 M4 64 L4 80 L22 80 M536 64 L536 80 L518 80"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3"
                />
                <g transform="translate(18, 16)">
                  <rect
                    x="0"
                    y="0"
                    width="24"
                    height="24"
                    rx="3"
                    fill="#0284C7"
                    stroke="#38BDF8"
                    strokeWidth="2"
                  />
                  <rect
                    x="28"
                    y="0"
                    width="24"
                    height="24"
                    rx="3"
                    fill="#D97706"
                    stroke="#FBBF24"
                    strokeWidth="2"
                  />
                  <rect
                    x="0"
                    y="28"
                    width="24"
                    height="24"
                    rx="3"
                    fill="#059669"
                    stroke="#34D399"
                    strokeWidth="2"
                  />
                  <rect
                    x="28"
                    y="28"
                    width="24"
                    height="24"
                    rx="3"
                    fill="none"
                    stroke="#FACC15"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                </g>
                <text
                  x="86"
                  y="46"
                  fill="#F8FAFC"
                  fontFamily="Oswald, sans-serif"
                  fontWeight="700"
                  fontSize="44"
                  letterSpacing="2"
                >
                  CARGO GRIDLOCK
                </text>
                <text
                  x="88"
                  y="70"
                  fill="#94A3B8"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fontSize="13"
                  letterSpacing="1.5"
                >
                  TACTILE MAGNETIC SNAP &amp; FREIGHT DECK PUZZLE
                </text>
              </svg>

              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                Drag and snap heavy magnetized shipping containers into the 8×8 steel hold. Lock
                corner pins with realistic mechanical haptics and hoist full horizontal or vertical
                freight lines to clear the port manifest.
              </p>
            </div>

            {/* Game Mode Selector */}
            <div className="space-y-2 max-w-xl">
              <div className="text-xs font-semibold text-slate-400">
                Select Freight Operation Mode
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => setGameMode('MANIFEST_CAMPAIGN')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    gameMode === 'MANIFEST_CAMPAIGN'
                      ? 'bg-slate-900/95 border-amber-400 text-white shadow-lg'
                      : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-display text-base font-bold tracking-wide text-amber-400">
                    01. MANIFEST CAMPAIGN
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Clear progressive port line quotas &amp; bolted anchor crates across 4 global
                    terminals.
                  </div>
                </button>

                <button
                  onClick={() => setGameMode('ENDLESS_SURGE')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    gameMode === 'ENDLESS_SURGE'
                      ? 'bg-slate-900/95 border-cyan-400 text-white shadow-lg'
                      : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-display text-base font-bold tracking-wide text-cyan-400">
                    02. ENDLESS FREIGHT SURGE
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Pure timer-free 8×8 survival. Chain multi-line hoists and full-deck sweeps.
                  </div>
                </button>
              </div>
            </div>

            {/* Primary Start CTA & Mobile PWA Install Button */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => startNewSession(gameMode, 0)}
                className="px-7 py-3.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display text-lg font-bold tracking-wide rounded-xl shadow-xl transition-all flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START LOADING</span>
              </button>

              <PWAInstallButton />
            </div>

            {/* Single Flat Control-Hint Line */}
            <div className="pt-1 text-xs text-slate-400 font-mono-tabular">
              Drag or Tap Cargo Module to Grid · Clear Full Rows &amp; Columns · R Rotate Module ·
              Esc Pause
            </div>
          </div>

          {/* Right Column: Live Tactile Hardware & Freight Deck Mechanics Breakdown Card */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-display text-sm tracking-wider text-slate-200 font-semibold">
                  MAGNETIC DECK ARCHITECTURE
                </span>
                <span className="font-mono-tabular text-xs text-emerald-400">
                  60FPS HAPTIC SNAP
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5 p-3.5 bg-slate-950/90 border border-slate-800/80 rounded-xl">
                <div className="aspect-square">
                  <CargoTileSVG colorId="CYAN" ribStyle="CORRUGATED" />
                </div>
                <div className="aspect-square">
                  <CargoTileSVG colorId="AMBER" ribStyle="TANK" isAnchorCrate={true} />
                </div>
                <div className="aspect-square">
                  <CargoTileSVG colorId="RUST" ribStyle="HAZARD" />
                </div>
                <div className="aspect-square">
                  <CargoTileSVG
                    colorId="EMERALD"
                    ribStyle="BATTERY"
                    isTelegraphClear={true}
                  />
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-300">
                <div className="flex items-start gap-3">
                  <span className="font-mono-tabular text-amber-400 font-bold">01.</span>
                  <div>
                    <span className="font-semibold text-white">Magnetic Socket Telegraphing:</span>{' '}
                    Hovering a placement that completes a row or column locks all 8 containers in
                    glowing emerald before release.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono-tabular text-amber-400 font-bold">02.</span>
                  <div>
                    <span className="font-semibold text-white">Multi-Axis Pneumatic Hoists:</span>{' '}
                    Clear intersecting rows and columns simultaneously to trigger high-voltage
                    streak multipliers.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono-tabular text-amber-400 font-bold">03.</span>
                  <div>
                    <span className="font-semibold text-white">Emergency Port Dispatch:</span>{' '}
                    Use Rotate Boosters, 3×3 Crane Airlifts, or Custom-Fit Module Swaps when the
                    cargo hold reaches critical capacity.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ============================================================================
  // 2. ACTIVE GAMEPLAY & OVERLAYS (Low-Occlusion Perimeter HUD + 8x8 Deck)
  // ============================================================================
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex flex-col justify-between select-none">
      <OfflineIndicator />
      <ParticleCanvas ref={particleRef} />

      {/* PERIMETER TOP TELEMETRY & HUD BAR */}
      <header className="relative z-30 w-full max-w-4xl mx-auto px-4 pt-3 pb-1 flex flex-wrap items-center justify-between gap-3">
        {/* Left Cluster: Brand Title + Active Sector / Manifest Progress */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setGameState('TITLE_MENU')}
            className="font-display text-lg font-bold tracking-wider text-white hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            CARGO GRIDLOCK
          </button>
          <span className="text-slate-600" aria-hidden="true">
            /
          </span>
          <div className="text-xs text-slate-300 font-mono-tabular truncate max-w-[230px] sm:max-w-xs">
            {currentLevel
              ? `LVL 0${currentLevel.levelNumber} · ${linesClearedInLevel}/${currentLevel.targetLines} LINES (${quotaCompletionPercent}%)`
              : `ENDLESS SURGE · ${totalLinesCleared} LINES`}
          </div>
        </div>

        {/* Center Cluster: Tabular Score & Streak Readout */}
        <div className="flex items-center gap-4 bg-slate-900/90 border border-slate-800 px-3.5 py-1.5 rounded-lg font-mono-tabular">
          <div>
            <span className="text-[11px] text-slate-400 mr-1.5">SCORE</span>
            <span className="text-sm font-bold text-white">{score.toLocaleString()}</span>
          </div>
          <span className="text-slate-700" aria-hidden="true">
            ·
          </span>
          <div>
            <span className="text-[11px] text-slate-400 mr-1.5">BEST</span>
            <span className="text-sm font-semibold text-slate-300">
              {highScore.toLocaleString()}
            </span>
          </div>
          {comboStreak > 0 && (
            <>
              <span className="text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-bold text-amber-400">
                STREAK ×{comboStreak}
              </span>
            </>
          )}
        </div>

        {/* Right Cluster: Mobile PWA Install Button, Audio Mute & Pause */}
        <div className="flex items-center gap-1.5">
          <PWAInstallButton compact />

          <button
            onClick={handleToggleMute}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 hover:text-white cursor-pointer"
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 hover:text-white cursor-pointer"
            aria-label="Pause Game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Manifest Quota Progress Strip */}
      <div className="w-full max-w-md mx-auto px-4">
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular mb-1">
          <span>
            {currentLevel ? currentLevel.portName : 'ENDLESS FREIGHT DECK'}
          </span>
          <span className={quotaCompletionPercent >= 85 ? 'text-amber-400 font-semibold' : 'text-slate-300'}>
            QUOTA SYNC · {quotaCompletionPercent}%
          </span>
        </div>
        <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              quotaCompletionPercent >= 85
                ? 'bg-gradient-to-r from-emerald-500 via-amber-400 to-amber-300'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(100, quotaCompletionPercent)}%` }}
          />
        </div>
      </div>

      {/* CENTER PLAYFIELD: 8×8 MAGNETIZED STEEL CARGO GRID */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-2">
        <div
          ref={boardRef}
          className={`relative w-full max-w-[416px] sm:max-w-[448px] aspect-square bg-[#161F30] p-2.5 rounded-2xl border-2 shadow-2xl transition-transform duration-100 ${
            boardShake === 'HOIST'
              ? 'scale-[1.02] border-emerald-400/70'
              : boardShake === 'SNAP'
              ? 'scale-[0.992] border-slate-700'
              : boardShake === 'JAM'
              ? 'translate-x-1 border-amber-500'
              : 'border-slate-700/90'
          }`}
        >
          {/* Floating Combo & Rescue Callouts */}
          <div className="absolute inset-0 pointer-events-none z-30 flex flex-col items-center justify-center">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="px-4 py-2 rounded-xl bg-slate-950/90 border border-slate-700 shadow-2xl text-center animate-bounce"
              >
                <div
                  className="font-display text-lg sm:text-xl font-bold tracking-wide"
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

          {/* 8×8 Recessed Steel Socket Grid */}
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
                    aria-label={`Deck socket row ${rIdx + 1} column ${cIdx + 1}`}
                  >
                    {!cell.occupied && !isGhostCell && (
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${
                          isNearMissSocket ? 'bg-amber-400 scale-150' : 'bg-slate-800'
                        }`}
                      />
                    )}

                    {cell.occupied && cell.colorId && cell.ribStyle && (
                      <div className={cell.justSnapped ? 'w-full h-full animate-bolt-snap' : 'w-full h-full'}>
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

      {/* BOTTOM PERIMETER DOCK: 3-SLOT CARGO LOADING BAY & BOOSTERS */}
      <footer className="relative z-30 w-full max-w-xl mx-auto px-4 pb-3 pt-1 space-y-2">
        <div className="grid grid-cols-12 gap-2.5 items-stretch">
          {/* 3-Slot Polyomino Cargo Bay */}
          <div className="col-span-9 grid grid-cols-3 gap-2 bg-[#161F30] border border-slate-800 p-2 rounded-xl">
            {dockPieces.map((piece, idx) => {
              if (!piece) {
                return (
                  <div
                    key={`empty_${idx}`}
                    className="h-24 sm:h-28 rounded-lg bg-slate-950/40 border border-slate-800/50 flex items-center justify-center text-[11px] font-mono-tabular text-slate-600"
                  >
                    LOCKED
                  </div>
                );
              }

              const isSelected = activePieceIndex === idx;
              const isBeingDragged = draggingIndex === idx;
              const pRows = piece.matrix.length;
              const pCols = piece.matrix[0].length;
              const tilePx = Math.max(15, Math.min(22, Math.floor(66 / Math.max(pRows, pCols))));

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
                  className={`relative h-24 sm:h-28 rounded-lg border p-1.5 flex flex-col items-center justify-between transition-all cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'bg-slate-800/95 border-amber-400 shadow-lg scale-[1.02]'
                      : piece.isCustomRescuePiece
                      ? 'bg-emerald-950/40 border-emerald-400/70'
                      : piece.canFitOnBoard
                      ? 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                      : 'bg-rose-950/30 border-rose-500/40 opacity-65'
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-1 text-[10px] font-mono-tabular">
                    <span className="text-slate-400 truncate">{piece.code}</span>
                    {piece.isCustomRescuePiece ? (
                      <span className="text-emerald-400 font-bold">CUSTOM FIT</span>
                    ) : !piece.canFitOnBoard ? (
                      <span className="text-rose-400 font-bold">NO CAVITY</span>
                    ) : (
                      <span className="text-slate-500">READY</span>
                    )}
                  </div>

                  <div
                    className={`my-auto transition-opacity ${
                      isBeingDragged ? 'opacity-30' : 'opacity-100'
                    }`}
                  >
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

                  <div className="w-full text-center text-[10px] text-slate-400 truncate px-1">
                    {piece.name}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Booster Column: Rotate Module & Sponsored Rescue Crane */}
          <div className="col-span-3 flex flex-col gap-2">
            <button
              onClick={handleRotateBooster}
              className="flex-1 bg-[#161F30] hover:bg-slate-800 border border-slate-700 rounded-xl p-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Rotate Cargo Module 90° (Shortcut: R)"
            >
              <div className="flex items-center gap-1 text-amber-400">
                <RotateCw className="w-4 h-4" />
                <span className="font-mono-tabular text-xs font-bold">
                  {rotateCharges > 0 ? `×${rotateCharges}` : 'AD'}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-200 whitespace-nowrap">
                Rotate (R)
              </span>
            </button>

            <button
              onClick={() => {
                setPendingAdReward('CRANE_3X3_AIRLIFT');
                setGameState('REWARD_AD_PLAYER');
              }}
              className="flex-1 bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 rounded-xl p-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Watch 5s Sponsor Spot to airlift 3×3 center cargo bay"
            >
              <div className="flex items-center gap-1 text-cyan-400">
                <Tv className="w-4 h-4" />
                <span className="font-mono-tabular text-[10px] font-bold">5s AD</span>
              </div>
              <span className="text-[11px] font-semibold text-cyan-300 whitespace-nowrap">
                3×3 Crane
              </span>
            </button>
          </div>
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
          <div className="w-full max-w-sm bg-[#141C2B] border border-slate-700 rounded-xl p-6 space-y-5 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white tracking-wide">
              FREIGHT SHIFT PAUSED
            </h2>
            <p className="text-xs text-slate-400">
              Take your time—Cargo Gridlock has zero timers.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={() => setGameState('PLAYING')}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg text-sm cursor-pointer"
              >
                Resume Shift
              </button>
              <button
                onClick={() => startNewSession(gameMode, levelIndex)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg text-xs cursor-pointer"
              >
                Restart Current Deck
              </button>
              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2.5 text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                Return to Title Screen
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

      {/* MANIFEST COMPLETE / ROUND SUMMARY MODAL */}
      {gameState === 'ROUND_SUMMARY' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="w-full max-w-md bg-[#141C2B] border border-emerald-500/50 rounded-xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-amber-400" />
                <h2 className="font-display text-2xl font-bold text-white">
                  MANIFEST QUOTA LOCKED!
                </h2>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                100% SYNC
              </span>
            </div>

            <p className="text-xs text-slate-300">
              {currentLevel?.portName} cleared with precision pneumatic efficiency.
            </p>

            <div className="grid grid-cols-3 gap-2.5 font-mono-tabular text-center">
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Shift Score</div>
                <div className="text-base font-bold text-white mt-1">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Lines Hoisted</div>
                <div className="text-base font-bold text-emerald-400 mt-1">
                  {linesClearedInLevel}
                </div>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Best Streak</div>
                <div className="text-base font-bold text-amber-400 mt-1">
                  ×{Math.max(1, bestCombo)}
                </div>
              </div>
            </div>

            <button
              onClick={() => startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1)}
              className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Advance to Next Port Terminal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="w-full max-w-md bg-[#141C2B] border border-slate-700 rounded-xl p-6 space-y-5 shadow-2xl">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">
                CARGO HOLD AT CAPACITY
              </h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                SHIFT SUMMARY
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono-tabular">
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-xs text-slate-400">Final Freight Score</div>
                <div className="text-lg font-bold text-white mt-1">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-xs text-slate-400">All-Time Record</div>
                <div className="text-lg font-bold text-amber-400 mt-1">
                  {highScore.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-xs text-slate-400">Lines Hoisted</div>
                <div className="text-base font-bold text-emerald-400 mt-1">
                  {linesClearedInLevel}
                </div>
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="text-xs text-slate-400">Ad Rescues Claimed</div>
                <div className="text-base font-bold text-cyan-400 mt-1">
                  {adsWatchedCount}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => startNewSession(gameMode, levelIndex)}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg text-sm cursor-pointer"
              >
                Title Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
