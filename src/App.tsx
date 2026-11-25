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
  CARGO_TEMPLATES,
  countPieceCells,
  createGridForLevel,
  findBestLineClearingTemplate,
  generateTrayWithDirector,
  getBoardDensityPercent,
  getLinesClearedByPlacement,
  getManifestLevelSpec,
  GRID_SIZE,
  rotateMatrixClockwise,
  simulatePlacementAndClear,
} from './utils/nearMissDirector';
import {
  activateSawtoothBreathingRoom,
  consumeEffectiveLevelConfig,
  DEFAULT_DIFFICULTY_CURVE,
  getEndlessCalibratedConfig,
  initRemoteDifficultyConfig,
  LevelDifficultyConfig,
  recordEndlessPeakOccupancy,
} from './utils/difficultyConfig';
import {
  claimDailySubscriberAllowance,
  CREDIT_COSTS,
  CreditState,
  earnCredits,
  getCreditState,
  spendCredits,
} from './utils/creditManager';
import {
  checkAndAdvanceDailyStreak,
  getStreakState,
  StreakRewardSpec,
  StreakState,
} from './utils/streakManager';
import {
  addWeeklyLinesCleared,
  DAILY_CHALLENGE_CREDIT_REWARD,
  DAILY_CHALLENGE_TARGET_LINES,
  DailyChallengeRecord,
  generateDeterministicDailyBoard,
  generateDeterministicDailyTray,
  getTodayDailyChallengeStatus,
  saveTodayDailyChallengeStatus,
} from './utils/dailyChallenge';
import {
  addPlayerBadge,
  getCaptainRankTier,
  getProgression,
  PlayerProgression,
  recordGamePlayed,
  recordLevelCompleted,
  recordPlacementAndLines,
  unlockContainerSkin,
} from './utils/progressionManager';
import {
  recordInterstitialAdWatched,
  recordRewardedAdWatched,
  shouldShowInterstitialAd,
  tryShowNativeRewardedAd,
} from './utils/adConfig';
import { trackEvent } from './utils/analytics';
import { soundEngine } from './utils/audioHaptics';
import { CargoTileSVG } from './components/CargoTileSVG';
import { ParticleCanvas, ParticleCanvasHandle } from './components/ParticleCanvas';
import {
  NearMissRevivalModal,
  SimulatedRewardAdModal,
} from './components/NearMissModals';
import {
  createFTUEStep1State,
  createFTUEStep2State,
  FTUEStep,
  FTUETutorialOverlay,
  isFTUEComplete,
  markFTUEComplete,
} from './components/FTUETutorialOverlay';
import { DailyStreakModal } from './components/DailyStreakModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { StoreModal, SubscriptionUpsellModal } from './components/StoreModal';
import { ManifestScreen, RankUpCelebrationModal } from './components/ManifestScreen';
import { ScoringGuideModal } from './components/ScoringGuideModal';
import { OfflineIndicator } from './components/PWAInstallUI';
import {
  ArrowRight,
  Box,
  Calendar,
  Coins,
  FastForward,
  Flame,
  HelpCircle,
  Pause,
  Play,
  PlusSquare,
  RotateCcw,
  RotateCw,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('MANIFEST_CAMPAIGN');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  // Meta-Progression & Economy State
  const [creditState, setCreditState] = useState<CreditState>(() => getCreditState());
  const [progression, setProgression] = useState<PlayerProgression>(() => getProgression());
  const [streakState, setStreakState] = useState<StreakState>(() => getStreakState());
  const [pendingStreakReward, setPendingStreakReward] = useState<StreakRewardSpec | null>(null);
  const [showDailyStreakModal, setShowDailyStreakModal] = useState<boolean>(false);
  const [dailyStatus, setDailyStatus] = useState<DailyChallengeRecord>(() =>
    getTodayDailyChallengeStatus()
  );

  // Modals & Overlays
  const [showStoreModal, setShowStoreModal] = useState<boolean>(false);
  const [showUpsellModal, setShowUpsellModal] = useState<boolean>(false);
  const [showManifestModal, setShowManifestModal] = useState<boolean>(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState<boolean>(false);
  const [showScoringGuideModal, setShowScoringGuideModal] = useState<boolean>(false);
  const [rankUpCelebrationTitle, setRankUpCelebrationTitle] = useState<string | null>(null);

  // Part 1 — FTUE Tutorial State
  const [ftueStep, setFtueStep] = useState<FTUEStep>(() =>
    isFTUEComplete() ? 'DONE' : 1
  );

  // Core Gameplay State
  const [activeDifficultyConfig, setActiveDifficultyConfig] = useState<LevelDifficultyConfig>(
    DEFAULT_DIFFICULTY_CURVE[0]
  );
  const [grid, setGrid] = useState<GridCell[][]>(() =>
    createGridForLevel(getManifestLevelSpec(0))
  );
  const [dockPieces, setDockPieces] = useState<Array<CargoPiece | null>>([]);
  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);
  const [hasExtraTraySlot, setHasExtraTraySlot] = useState<boolean>(false);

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
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('cargo_high_score') || '4850');
    } catch {
      return 4850;
    }
  });
  const [linesClearedInLevel, setLinesClearedInLevel] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [rotateCharges, setRotateCharges] = useState<number>(3);
  const [boardShake, setBoardShake] = useState<'NONE' | 'SNAP' | 'HOIST' | 'JAM'>('NONE');
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);

  const [traysDealt, setTraysDealt] = useState<number>(1);
  const [euphoriaTraysLeft, setEuphoriaTraysLeft] = useState<number>(0);
  const [nearMissAnalysis, setNearMissAnalysis] = useState<NearMissAnalysis | null>(null);
  const [pendingAdReward, setPendingAdReward] = useState<AdRewardType>('PRECISION_FIT_SWAP');
  const [pendingAdContext, setPendingAdContext] = useState<
    'revival' | 'bonus_credits' | 'booster'
  >('revival');

  // Session & Analytics Counters
  const [levelsCompletedInSession, setLevelsCompletedInSession] = useState<number>(0);
  const [usedBoosterOrRevivalInLevel, setUsedBoosterOrRevivalInLevel] =
    useState<boolean>(false);
  const [boostersUsedCountInLevel, setBoostersUsedCountInLevel] = useState<number>(0);
  const [peakOccupancyInRun, setPeakOccupancyInRun] = useState<number>(0);
  const levelStartTimeRef = useRef<number>(Date.now());
  const levelAttemptsMapRef = useRef<Record<number, number>>({});

  const boardRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const lastHoverCoordRef = useRef<string>('');

  const currentLevel = useMemo(
    () =>
      gameMode === 'MANIFEST_CAMPAIGN' ? getManifestLevelSpec(levelIndex) : null,
    [gameMode, levelIndex]
  );

  const currentRankTier = useMemo(
    () => getCaptainRankTier(progression.totalLinesCleared),
    [progression.totalLinesCleared]
  );

  const quotaCompletionPercent = useMemo(() => {
    if (gameMode === 'DAILY_CHALLENGE') {
      return Math.min(
        100,
        Number(((linesClearedInLevel / DAILY_CHALLENGE_TARGET_LINES) * 100).toFixed(1))
      );
    }
    if (!currentLevel) {
      const modLines = linesClearedInLevel % 15;
      return Math.min(99, Math.round((modLines / 15) * 100));
    }
    const scoreProgress = (score / currentLevel.targetScore) * 100;
    return Math.min(100, Number(scoreProgress.toFixed(1)));
  }, [currentLevel, gameMode, linesClearedInLevel, score]);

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

  // Initialize Remote Difficulty Config, Daily Login Streak, Subscriber Allowance & FTUE on First Launch
  useEffect(() => {
    initRemoteDifficultyConfig();

    const subAllowance = claimDailySubscriberAllowance();
    if (subAllowance.claimed) {
      setCreditState(subAllowance.state);
    }

    const streakResult = checkAndAdvanceDailyStreak();
    setStreakState(streakResult.state);
    if (streakResult.isNewDayLogin) {
      setPendingStreakReward(streakResult.reward);
      // Show daily streak modal after FTUE is complete (or immediately for returning captains)
      if (isFTUEComplete()) {
        setShowDailyStreakModal(true);
      }
    }

    // Part 1 — Launch directly into the 3-step FTUE tutorial on very first app launch
    if (!isFTUEComplete()) {
      const step1 = createFTUEStep1State();
      setGrid(step1.grid);
      setDockPieces(step1.dockPieces);
      setFtueStep(1);
      setGameState('PLAYING');
    }
  }, []);

  const handleClaimDailyStreak = useCallback(() => {
    if (!pendingStreakReward) {
      setShowDailyStreakModal(false);
      return;
    }
    const updatedCredits = earnCredits(pendingStreakReward.credits);
    setCreditState(updatedCredits);

    if (pendingStreakReward.unlockedSkin) {
      const nextProg = unlockContainerSkin(pendingStreakReward.unlockedSkin);
      setProgression(nextProg);
    }
    if (pendingStreakReward.unlockedBadge) {
      const nextProg = addPlayerBadge(pendingStreakReward.unlockedBadge);
      setProgression(nextProg);
    }

    setPendingStreakReward(null);
    setShowDailyStreakModal(false);
  }, [pendingStreakReward]);

  const startNewSession = useCallback(
    (targetMode: GameMode, targetLevelIdx: number = 0) => {
      const nextProg = recordGamePlayed();
      setProgression(nextProg);

      // Daily Challenge Mode setup
      if (targetMode === 'DAILY_CHALLENGE') {
        const dailyBoard = generateDeterministicDailyBoard();
        saveTodayDailyChallengeStatus({ attempted: true });
        setDailyStatus(getTodayDailyChallengeStatus());

        setGameMode('DAILY_CHALLENGE');
        setLevelIndex(0);
        setActiveDifficultyConfig(DEFAULT_DIFFICULTY_CURVE[1]);
        setGrid(dailyBoard.grid);
        setDockPieces(dailyBoard.initialTray);
        setHasExtraTraySlot(false);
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
        setUsedBoosterOrRevivalInLevel(false);
        setBoostersUsedCountInLevel(0);
        setPeakOccupancyInRun(getBoardDensityPercent(dailyBoard.grid));
        levelStartTimeRef.current = Date.now();
        trackEvent('level_start', {
          level: 0,
          attempt_number: 1,
          mode: 'DAILY_CHALLENGE',
        });
        setGameState('PLAYING');
        soundEngine.playSnapLock(2);
        return;
      }

      const lvl =
        targetMode === 'MANIFEST_CAMPAIGN'
          ? getManifestLevelSpec(targetLevelIdx)
          : null;

      const diffConfig =
        targetMode === 'MANIFEST_CAMPAIGN' && lvl
          ? consumeEffectiveLevelConfig(lvl.levelNumber)
          : getEndlessCalibratedConfig();

      const initialGrid = createGridForLevel(lvl);
      const dealt = generateTrayWithDirector(
        initialGrid,
        'ADAPTIVE_NEAR_MISS',
        0,
        1,
        0,
        diffConfig
      );

      const lvlNum = lvl ? lvl.levelNumber : 0;
      const attemptNum = (levelAttemptsMapRef.current[lvlNum] || 0) + 1;
      levelAttemptsMapRef.current[lvlNum] = attemptNum;
      levelStartTimeRef.current = Date.now();

      trackEvent('level_start', {
        level: lvlNum,
        attempt_number: attemptNum,
        mode: targetMode,
      });

      setGameMode(targetMode);
      setLevelIndex(targetLevelIdx);
      setActiveDifficultyConfig(diffConfig);
      setGrid(initialGrid);
      setDockPieces(dealt.pieces);
      setHasExtraTraySlot(false);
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
      setUsedBoosterOrRevivalInLevel(false);
      setBoostersUsedCountInLevel(0);
      setPeakOccupancyInRun(getBoardDensityPercent(initialGrid));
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

  /**
   * Helper to spend credits for an in-game booster or revival, and trigger
   * the Subscription Upsell Modal if the balance hits 0 mid-game.
   */
  const trySpendCreditsWithUpsell = useCallback(
    (
      cost: number,
      boosterType:
        | 'perfect_fit'
        | 'clear_3x3'
        | 'extra_slot'
        | 'skip_level'
        | 'rotate_pack'
    ): boolean => {
      const result = spendCredits(cost);
      setCreditState(result.state);

      if (!result.success) {
        if (!creditState.isSubscriber) {
          setShowUpsellModal(true);
        } else {
          setShowStoreModal(true);
        }
        return false;
      }

      setUsedBoosterOrRevivalInLevel(true);
      setBoostersUsedCountInLevel((c) => c + 1);
      trackEvent('booster_used', {
        booster_type: boosterType,
        credit_cost: cost,
        level: currentLevel ? currentLevel.levelNumber : 0,
      });

      if (result.hitZero && !result.state.isSubscriber) {
        setShowUpsellModal(true);
      }
      return true;
    },
    [creditState.isSubscriber, currentLevel]
  );

  const applyPrecisionFitRescue = useCallback(() => {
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
    setEuphoriaTraysLeft(activeDifficultyConfig.postAdEuphoriaTrayCount);
    spawnFloatingCallout('PERFECT PIECE READY!', undefined, '#34D399');
    setGameState('PLAYING');
  }, [
    activeDifficultyConfig.postAdEuphoriaTrayCount,
    dockPieces,
    grid,
    nearMissAnalysis,
    spawnFloatingCallout,
  ]);

  const applyClear3x3Airlift = useCallback(() => {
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
    setEuphoriaTraysLeft(activeDifficultyConfig.postAdEuphoriaTrayCount);
    spawnFloatingCallout('3×3 CLEARED!', undefined, '#38BDF8');
    setGameState('PLAYING');
  }, [
    activeDifficultyConfig.postAdEuphoriaTrayCount,
    dockPieces,
    grid,
    spawnFloatingCallout,
  ]);

  const handleRotateBooster = useCallback(() => {
    if (gameState !== 'PLAYING') return;
    if (rotateCharges <= 0) {
      // Spend 10 credits for +2 Rotate Charges if available, otherwise offer Rewarded Ad
      if (creditState.balance >= CREDIT_COSTS.ROTATE_PACK) {
        if (trySpendCreditsWithUpsell(CREDIT_COSTS.ROTATE_PACK, 'rotate_pack')) {
          setRotateCharges((c) => c + 2);
          spawnFloatingCallout('+2 ROTATES!', '-10 CREDITS', '#FBBF24');
        }
        return;
      }
      setPendingAdReward('BONUS_ROTATE_PACK');
      setPendingAdContext('booster');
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
  }, [
    activePieceIndex,
    creditState.balance,
    dockPieces,
    gameState,
    grid,
    rotateCharges,
    spawnFloatingCallout,
    trySpendCreditsWithUpsell,
  ]);

  const handleExtraTraySlotBooster = useCallback(() => {
    if (gameState !== 'PLAYING' || hasExtraTraySlot) return;
    if (!trySpendCreditsWithUpsell(CREDIT_COSTS.EXTRA_TRAY_SLOT, 'extra_slot')) {
      return;
    }
    const rescueTemplate = findBestLineClearingTemplate(grid);
    const bonusPiece: CargoPiece = {
      ...rescueTemplate,
      id: `extra_slot_${Date.now()}`,
      canFitOnBoard: canPieceFitAnywhere(grid, rescueTemplate.matrix),
      isCustomRescuePiece: true,
    };
    setHasExtraTraySlot(true);
    setDockPieces((prev) => [...prev, bonusPiece]);
    soundEngine.playAdRewardUnlock();
    spawnFloatingCallout('4TH DOCK SLOT UNLOCKED!', '-15 CREDITS', '#34D399');
  }, [gameState, grid, hasExtraTraySlot, spawnFloatingCallout, trySpendCreditsWithUpsell]);

  const handleSkipLevelBooster = useCallback(() => {
    if (gameState !== 'PLAYING' || gameMode !== 'MANIFEST_CAMPAIGN') return;
    if (!trySpendCreditsWithUpsell(CREDIT_COSTS.SKIP_LEVEL, 'skip_level')) {
      return;
    }
    activateSawtoothBreathingRoom(3);
    soundEngine.playAdRewardUnlock();
    startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1);
  }, [gameMode, gameState, levelIndex, startNewSession, trySpendCreditsWithUpsell]);

  const handleCompleteLevel = useCallback(
    (finalLines: number, finalScore: number) => {
      if (usedBoosterOrRevivalInLevel) {
        activateSawtoothBreathingRoom(3);
      }

      if (gameMode === 'DAILY_CHALLENGE') {
        const rec = saveTodayDailyChallengeStatus({
          completed: true,
          linesCleared: finalLines,
          score: finalScore,
        });
        setDailyStatus(rec);
        const nextCredits = earnCredits(DAILY_CHALLENGE_CREDIT_REWARD);
        setCreditState(nextCredits);
        const nextProg = addPlayerBadge(`Daily Manifest ${rec.date}`);
        setProgression(nextProg);
        trackEvent('daily_challenge_complete', {
          date: rec.date,
          lines_cleared: finalLines,
        });
        setGameState('ROUND_SUMMARY');
        return;
      }

      const lvlNumber = currentLevel ? currentLevel.levelNumber : levelIndex + 1;
      const { isFirstTimeClear, progression: nextProg } = recordLevelCompleted(lvlNumber);
      setProgression(nextProg);

      const clearCreditReward = isFirstTimeClear ? 5 : 2;
      const nextCredits = earnCredits(clearCreditReward);
      setCreditState(nextCredits);

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - levelStartTimeRef.current) / 1000)
      );
      trackEvent('level_complete', {
        level: lvlNumber,
        lines_cleared: finalLines,
        boosters_used: boostersUsedCountInLevel,
        time_seconds: elapsedSeconds,
      });

      const nextSessionCleared = levelsCompletedInSession + 1;
      setLevelsCompletedInSession(nextSessionCleared);
      setGameState('ROUND_SUMMARY');
    },
    [
      boostersUsedCountInLevel,
      currentLevel,
      gameMode,
      levelIndex,
      levelsCompletedInSession,
      usedBoosterOrRevivalInLevel,
    ]
  );

  const commitPiecePlacement = useCallback(
    (pieceIdx: number, startRow: number, startCol: number) => {
      const piece = dockPieces[pieceIdx];
      if (!piece) return;
      if (!canPlacePieceAt(grid, piece.matrix, startRow, startCol)) {
        soundEngine.playInvalidDrop();
        return;
      }

      // In FTUE Step 2/3, only allow dropping on the completing row 4 cavity (row 4, col 3)
      if ((ftueStep === 2 || ftueStep === 3) && (startRow !== 4 || startCol !== 3)) {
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

      // Part 1 — FTUE Step Progression
      if (ftueStep === 1) {
        const step2 = createFTUEStep2State();
        setGrid(step2.grid);
        setDockPieces(step2.dockPieces);
        setSelectedPieceIndex(null);
        setDraggingIndex(null);
        setHoverPlacement(null);
        setFtueStep(2);
        return;
      }

      if (ftueStep === 2 || ftueStep === 3) {
        soundEngine.playLineHoist(1, 1, true);
        setGrid(nextGrid);
        setDockPieces([null, null, null]);
        setSelectedPieceIndex(null);
        setDraggingIndex(null);
        setHoverPlacement(null);
        setFtueStep('CELEBRATION');
        return;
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

      // Record shape in Cargo Manifest & check Captain Rank promotion
      const progUpdate = recordPlacementAndLines(piece.templateId, linesCount);
      setProgression(progUpdate.progression);
      if (progUpdate.rankUpNewTitle) {
        setRankUpCelebrationTitle(progUpdate.rankUpNewTitle);
      }

      if (linesCount > 0) {
        addWeeklyLinesCleared(linesCount, updatedScore);
        soundEngine.playLineHoist(linesCount, nextStreak, isAllClear);
        setBoardShake('HOIST');

        if (isAllClear) {
          const allClearCredits = earnCredits(15);
          setCreditState(allClearCredits);
        }

        const label = isAllClear
          ? 'ALL CLEAR! (+15 CR)'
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

      const nextDensity = getBoardDensityPercent(nextGrid);
      setPeakOccupancyInRun((prev) => Math.max(prev, nextDensity));

      setGrid(nextGrid);
      setScore(updatedScore);
      setHighScore((prev) => {
        const best = Math.max(prev, updatedScore);
        try {
          localStorage.setItem('cargo_high_score', String(best));
        } catch {
          // Ignore
        }
        return best;
      });
      setLinesClearedInLevel(updatedLevelLines);
      setComboStreak(nextStreak);
      setBestCombo((prev) => Math.max(prev, nextStreak));
      setSelectedPieceIndex(null);
      setDraggingIndex(null);
      setHoverPlacement(null);

      // Check Daily Challenge completion
      if (
        gameMode === 'DAILY_CHALLENGE' &&
        updatedLevelLines >= DAILY_CHALLENGE_TARGET_LINES
      ) {
        setTimeout(() => {
          soundEngine.playAdRewardUnlock();
          handleCompleteLevel(updatedLevelLines, updatedScore);
        }, 420);
        return;
      }

      // Check Campaign Level completion by Target Points (2,000 / 5,000 / 10,000 / 20,000 PTS)
      if (currentLevel && updatedScore >= currentLevel.targetScore) {
        setTimeout(() => {
          soundEngine.playAdRewardUnlock();
          handleCompleteLevel(updatedLevelLines, updatedScore);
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

        let nextPieces: CargoPiece[] = [];
        if (gameMode === 'DAILY_CHALLENGE') {
          nextPieces = generateDeterministicDailyTray(
            nextGrid,
            dailyStatus.date,
            nextTraysDealt
          );
        } else {
          const newQuotaPct = currentLevel
            ? (updatedScore / currentLevel.targetScore) * 100
            : (updatedLevelLines % 15) * 6.6;

          const dealt = generateTrayWithDirector(
            nextGrid,
            'ADAPTIVE_NEAR_MISS',
            newQuotaPct,
            nextTraysDealt,
            nextEuphoria,
            activeDifficultyConfig
          );
          nextPieces = dealt.pieces;

          if (hasExtraTraySlot) {
            const extraTemplate =
              CARGO_TEMPLATES[Math.floor(Math.random() * CARGO_TEMPLATES.length)];
            nextPieces.push({
              ...extraTemplate,
              id: `extra_${Date.now()}`,
              canFitOnBoard: canPieceFitAnywhere(nextGrid, extraTemplate.matrix),
            });
          }
        }

        setDockPieces(nextPieces);
        setTraysDealt(nextTraysDealt);
        setEuphoriaTraysLeft(nextEuphoria);

        if (nextPieces.every((p) => !p.canFitOnBoard)) {
          const newQuotaPct = currentLevel
            ? Math.max(
                (updatedLevelLines / currentLevel.targetLines) * 100,
                (updatedScore / currentLevel.targetScore) * 100
              )
            : 94.5;
          const analysis = analyzeNearMissState(
            nextGrid,
            nextPieces,
            newQuotaPct,
            activeDifficultyConfig.nearMissGapSize
          );
          setNearMissAnalysis(analysis);
          trackEvent('near_miss_shown', {
            level: currentLevel ? currentLevel.levelNumber : 0,
            occupancy_pct: nextDensity,
            gap_size: analysis.gapSize,
          });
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
            newQuotaPct,
            activeDifficultyConfig.nearMissGapSize
          );
          setNearMissAnalysis(analysis);
          trackEvent('near_miss_shown', {
            level: currentLevel ? currentLevel.levelNumber : 0,
            occupancy_pct: nextDensity,
            gap_size: analysis.gapSize,
          });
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
      activeDifficultyConfig,
      comboStreak,
      currentLevel,
      dailyStatus.date,
      dockPieces,
      euphoriaTraysLeft,
      ftueStep,
      gameMode,
      grid,
      handleCompleteLevel,
      hasExtraTraySlot,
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
        const totalCleared = resolved.clearedRows.length + resolved.clearedCols.length;
        // Part 1 FTUE Step 2 -> Step 3 transition when player hovers over the completing position
        if (ftueStep === 2 && totalCleared > 0) {
          setFtueStep(3);
        }

        const coordKey = `${resolved.row},${resolved.col}`;
        if (coordKey !== lastHoverCoordRef.current) {
          lastHoverCoordRef.current = coordKey;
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
  }, [
    commitPiecePlacement,
    dockPieces,
    draggingIndex,
    ftueStep,
    resolveBoardPlacementFromPoint,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewSession(gameMode, 0);
      } else if (gameState === 'PLAYING' && ftueStep === 'DONE') {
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
  }, [ftueStep, gameMode, gameState, handleRotateBooster, startNewSession]);

  const handleCompleteRewardAd = useCallback(() => {
    const adStats = recordRewardedAdWatched(pendingAdContext);
    setUsedBoosterOrRevivalInLevel(true);

    if (adStats.shouldTriggerUpsell && !creditState.isSubscriber) {
      setShowUpsellModal(true);
    }

    if (pendingAdReward === 'FREE_10_CREDITS') {
      const nextCredits = earnCredits(10);
      setCreditState(nextCredits);
      spawnFloatingCallout('+10 CREDITS!', undefined, '#FBBF24');
      setGameState('PLAYING');
      return;
    }

    if (pendingAdReward === 'BONUS_ROTATE_PACK') {
      setRotateCharges((c) => c + 2);
      setGameState('PLAYING');
      return;
    }

    if (pendingAdReward === 'PRECISION_FIT_SWAP') {
      applyPrecisionFitRescue();
      return;
    }

    if (pendingAdReward === 'CRANE_3X3_AIRLIFT') {
      applyClear3x3Airlift();
    }
  }, [
    applyClear3x3Airlift,
    applyPrecisionFitRescue,
    creditState.isSubscriber,
    pendingAdContext,
    pendingAdReward,
    spawnFloatingCallout,
  ]);

  const handleRequestRewardedAd = useCallback(
    async (
      rewardType: AdRewardType,
      context: 'revival' | 'bonus_credits' | 'booster'
    ) => {
      setPendingAdReward(rewardType);
      setPendingAdContext(context);
      const nativeHandled = await tryShowNativeRewardedAd();
      if (nativeHandled) {
        handleCompleteRewardAd();
      } else {
        setGameState('REWARD_AD_PLAYER');
      }
    },
    [handleCompleteRewardAd]
  );

  const handleDeclineRevivalAndEndGame = useCallback(() => {
    trackEvent('ad_declined', { context: 'revival' });
    const occupancy = getBoardDensityPercent(grid);
    if (gameMode === 'ENDLESS_SURGE') {
      recordEndlessPeakOccupancy(Math.max(peakOccupancyInRun, occupancy));
    }
    const lvlNum = currentLevel ? currentLevel.levelNumber : 0;
    trackEvent('level_fail', {
      level: lvlNum,
      board_occupancy_pct: occupancy,
      attempt_number: levelAttemptsMapRef.current[lvlNum] || 1,
    });
    setGameState('GAME_OVER');
  }, [currentLevel, gameMode, grid, peakOccupancyInRun]);

  const handleProceedToNextLevel = useCallback(() => {
    if (gameMode === 'DAILY_CHALLENGE') {
      setGameState('TITLE_MENU');
      return;
    }
    if (shouldShowInterstitialAd(levelsCompletedInSession, creditState.isSubscriber)) {
      setGameState('INTERSTITIAL_AD_PLAYER');
      return;
    }
    startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1);
  }, [
    creditState.isSubscriber,
    gameMode,
    levelIndex,
    levelsCompletedInSession,
    startNewSession,
  ]);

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

  const effectiveSkin =
    creditState.isSubscriber && progression.activeSkin === 'STANDARD_FLEET'
      ? 'GOLD_MANIFEST'
      : progression.activeSkin;

  // ============================================================================
  // 1. SIMPLE, ATTRACTIVE MOBILE TITLE SCREEN
  // ============================================================================
  if (gameState === 'TITLE_MENU') {
    const dailyNeedsAttention = !dailyStatus.completed;

    return (
      <main className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex flex-col items-center justify-between px-6 py-5 select-none">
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

        {/* Top Bar: Captain Rank Badge, Streak & Credit Store Button */}
        <div className="relative z-10 w-full max-w-sm flex items-center justify-between">
          <button
            onClick={() => setShowManifestModal(true)}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center gap-2 text-xs font-bold text-white cursor-pointer hover:border-amber-400/60"
          >
            <Shield className="w-4 h-4 text-amber-400" />
            <span>{currentRankTier.title}</span>
          </button>

          <div className="flex items-center gap-2">
            {streakState.currentStreak > 0 && (
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/40 flex items-center gap-1 text-xs font-mono-tabular font-bold text-amber-300">
                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>{streakState.currentStreak}d</span>
              </div>
            )}

            <button
              onClick={() => setShowStoreModal(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/50 flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-amber-300 cursor-pointer hover:bg-slate-800"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{creditState.balance}</span>
            </button>

            <button
              onClick={() => setShowScoringGuideModal(true)}
              className="p-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-amber-300 hover:border-amber-400/60 cursor-pointer"
              aria-label="Scoring & Level Targets Guide"
              title="Scoring & Level Targets"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Centered Hero Column */}
        <div className="relative z-10 w-full max-w-sm flex flex-col items-center text-center space-y-5">
          {/* Tactile 2×2 Cargo Block Emblem + Title Lockup */}
          <div className="flex flex-col items-center space-y-3">
            <div className="grid grid-cols-2 gap-2 p-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-2xl">
              <div className="w-11 h-11">
                <CargoTileSVG colorId="CYAN" ribStyle="CORRUGATED" skinId={effectiveSkin} />
              </div>
              <div className="w-11 h-11">
                <CargoTileSVG
                  colorId="AMBER"
                  ribStyle="TANK"
                  skinId={effectiveSkin}
                  isAnchorCrate={true}
                />
              </div>
              <div className="w-11 h-11">
                <CargoTileSVG
                  colorId="EMERALD"
                  ribStyle="BATTERY"
                  skinId={effectiveSkin}
                  isTelegraphClear={true}
                />
              </div>
              <div className="w-11 h-11">
                <CargoTileSVG colorId="RUST" ribStyle="HAZARD" skinId={effectiveSkin} />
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
          <div className="w-full space-y-2.5">
            <button
              onClick={() =>
                startNewSession(
                  gameMode === 'DAILY_CHALLENGE' ? 'MANIFEST_CAMPAIGN' : gameMode,
                  levelIndex
                )
              }
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 active:scale-[0.98] text-slate-950 font-display text-2xl font-bold tracking-wider rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <Play className="w-6 h-6 fill-current" />
              <span>PLAY NOW</span>
            </button>

            {/* Daily Challenge Button with Pulsing Indicator if not completed today */}
            <button
              onClick={() => {
                if (!dailyStatus.completed && !dailyStatus.attempted) {
                  startNewSession('DAILY_CHALLENGE', 0);
                }
              }}
              disabled={dailyStatus.completed || dailyStatus.attempted}
              className={`relative w-full py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-between transition-all ${
                dailyStatus.completed
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 cursor-default'
                  : dailyStatus.attempted
                  ? 'bg-slate-900/70 border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-emerald-400/60 text-white cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>
                  {dailyStatus.completed
                    ? "Today's Manifest Completed"
                    : dailyStatus.attempted
                    ? "Today's Manifest Attempted (Come Back Tomorrow)"
                    : "Daily Challenge — Today's Manifest: Clear 8 Lines"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-amber-400">+50 CR</span>
                {dailyNeedsAttention && !dailyStatus.attempted && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
            </button>
          </div>

          {/* Compact Meta-Progression Row: Cargo Manifest & Weekly League */}
          <div className="w-full grid grid-cols-2 gap-2">
            <button
              onClick={() => setShowManifestModal(true)}
              className="py-2.5 px-3 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Box className="w-4 h-4 text-amber-400" />
              <span>Manifest ({progression.cargoManifest.length}/19)</span>
            </button>

            <button
              onClick={() => setShowLeaderboardModal(true)}
              className="py-2.5 px-3 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-cyan-400" />
              <span>Weekly League</span>
            </button>
          </div>
        </div>

        {/* Single Flat Control-Hint Line */}
        <div className="relative z-10 text-xs text-slate-400">
          Drag blocks to grid · Fill rows or columns to clear
        </div>

        {/* Modals accessible from Title Screen */}
        {showDailyStreakModal && pendingStreakReward && (
          <DailyStreakModal
            streakState={streakState}
            todayReward={pendingStreakReward}
            onClaimReward={handleClaimDailyStreak}
          />
        )}

        {showStoreModal && (
          <StoreModal
            creditState={creditState}
            onUpdateCredits={setCreditState}
            onWatchAdForCredits={() => {
              setShowStoreModal(false);
              handleRequestRewardedAd('FREE_10_CREDITS', 'bonus_credits');
            }}
            onClose={() => setShowStoreModal(false)}
          />
        )}

        {showManifestModal && (
          <ManifestScreen
            progression={progression}
            isSubscriber={creditState.isSubscriber}
            onUpdateProgression={setProgression}
            onClose={() => setShowManifestModal(false)}
          />
        )}

        {showLeaderboardModal && (
          <LeaderboardModal
            playerRankTitle={currentRankTier.title}
            onClose={() => setShowLeaderboardModal(false)}
          />
        )}

        {showScoringGuideModal && (
          <ScoringGuideModal
            currentLevelNumber={currentLevel?.levelNumber}
            currentTargetScore={currentLevel?.targetScore}
            onClose={() => setShowScoringGuideModal(false)}
          />
        )}
      </main>
    );
  }

  // ============================================================================
  // 2. CLEAN, DISTRACTION-FREE GAMEPLAY VIEW
  // ============================================================================
  const isTutorialActive = ftueStep !== 'DONE';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0F172A] flex flex-col justify-between select-none">
      <OfflineIndicator />
      <ParticleCanvas ref={particleRef} />

      {/* Part 1 — FTUE Tutorial Overlay (Rendered above ParticleCanvas) */}
      {isTutorialActive && (
        <FTUETutorialOverlay
          step={ftueStep}
          onDismissCelebration={() => {
            markFTUEComplete();
            setFtueStep('DONE');
            if (pendingStreakReward) {
              setShowDailyStreakModal(true);
            }
            startNewSession('MANIFEST_CAMPAIGN', 0);
          }}
        />
      )}

      {/* MINIMAL PERIMETER TOP BAR */}
      <header className="relative z-30 w-full max-w-md mx-auto px-4 pt-3 pb-1 flex items-center justify-between">
        {/* Best Score & Credit Balance */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-amber-400 font-mono-tabular">
            <Trophy className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold">{highScore.toLocaleString()}</span>
          </div>

          <button
            onClick={() => !isTutorialActive && setShowStoreModal(true)}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-500/40 flex items-center gap-1 text-xs font-mono-tabular font-bold text-amber-300 cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{creditState.balance}</span>
          </button>
        </div>

        {/* Center Main Score */}
        <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {score.toLocaleString()}
        </div>

        {/* Help ('?'), Audio & Pause Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowScoringGuideModal(true)}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-amber-300 hover:text-amber-200 cursor-pointer"
            aria-label="Scoring & Level Targets"
            title="Scoring & Level Targets"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleMute}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer"
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {!isTutorialActive && (
            <button
              onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer"
              aria-label="Pause Game"
            >
              <Pause className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Clean Progress Bar (Campaign Target Points or Daily Challenge Lines) */}
      {(currentLevel || gameMode === 'DAILY_CHALLENGE') && (
        <div className="w-full max-w-md mx-auto px-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular mb-1">
            <span>
              {gameMode === 'DAILY_CHALLENGE'
                ? "TODAY'S MANIFEST: CLEAR 8 LINES"
                : `LEVEL ${currentLevel?.levelNumber} · ${currentRankTier.title.toUpperCase()}`}
            </span>
            <span className="text-emerald-400 font-semibold">
              {gameMode === 'DAILY_CHALLENGE'
                ? `${linesClearedInLevel} / ${DAILY_CHALLENGE_TARGET_LINES} LINES`
                : `${score.toLocaleString()} / ${currentLevel?.targetScore.toLocaleString()} PTS`}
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
              : creditState.isSubscriber
              ? 'border-amber-400/70'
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
                const isFTUETargetCell =
                  (ftueStep === 2 || ftueStep === 3) &&
                  rIdx === 4 &&
                  (cIdx === 3 || cIdx === 4 || cIdx === 5);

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
                        if (
                          ftueStep === 2 &&
                          valid &&
                          clearedRows.length + clearedCols.length > 0
                        ) {
                          setFtueStep(3);
                        }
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
                        : isFTUETargetCell
                        ? 'bg-emerald-500/20 ring-2 ring-emerald-400 animate-pulse'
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
                          skinId={effectiveSkin}
                          isAnchorCrate={cell.isAnchorCrate}
                          isTelegraphClear={isTelegraphLine}
                        />
                      </div>
                    )}

                    {!cell.occupied && isGhostCell && activePiece && hoverPlacement?.isValid && (
                      <CargoTileSVG
                        colorId={activePiece.colorId}
                        ribStyle={activePiece.ribStyle}
                        skinId={effectiveSkin}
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

      {/* CLEAN BOTTOM DOCK: 3 (OR 4) BLOCK SLOTS + COMPACT BOOSTERS */}
      <footer className="relative z-30 w-full max-w-md mx-auto px-4 pb-4 pt-1 space-y-2.5">
        <div
          className={`grid ${
            hasExtraTraySlot ? 'grid-cols-4' : 'grid-cols-3'
          } gap-2.5 bg-[#161F30] border border-slate-800 p-2.5 rounded-2xl`}
        >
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
            const isFTUEHighlightedPiece =
              (ftueStep === 1 || ftueStep === 2 || ftueStep === 3) && idx === 0;
            const pRows = piece.matrix.length;
            const pCols = piece.matrix[0].length;
            const tilePx = Math.max(15, Math.min(24, Math.floor(68 / Math.max(pRows, pCols))));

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
                  isFTUEHighlightedPiece
                    ? 'bg-slate-800 border-2 border-amber-400 ring-4 ring-amber-400/40 animate-pulse shadow-xl'
                    : isSelected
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
                              skinId={effectiveSkin}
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

        {/* Compact Bottom Utility Boosters (Hidden during 3-step FTUE so player focuses on dragging) */}
        {!isTutorialActive && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleRotateBooster}
              className="py-2.5 px-2.5 bg-[#161F30] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Rotate</span>
              <span className="font-mono-tabular text-amber-400 font-bold">
                {rotateCharges > 0 ? `(${rotateCharges})` : '(10 Cr)'}
              </span>
            </button>

            <button
              onClick={() => {
                if (creditState.balance >= CREDIT_COSTS.CLEAR_3X3_CENTER) {
                  if (
                    trySpendCreditsWithUpsell(
                      CREDIT_COSTS.CLEAR_3X3_CENTER,
                      'clear_3x3'
                    )
                  ) {
                    applyClear3x3Airlift();
                  }
                } else {
                  handleRequestRewardedAd('CRANE_3X3_AIRLIFT', 'booster');
                }
              }}
              className="py-2.5 px-2.5 bg-[#161F30] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>3×3 ({CREDIT_COSTS.CLEAR_3X3_CENTER} Cr)</span>
            </button>

            <button
              onClick={handleExtraTraySlotBooster}
              disabled={hasExtraTraySlot}
              className={`py-2.5 px-2.5 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                hasExtraTraySlot
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400 cursor-default'
                  : 'bg-[#161F30] hover:bg-slate-800 border-slate-700 text-emerald-300 cursor-pointer'
              }`}
            >
              <PlusSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{hasExtraTraySlot ? '4 Slots' : `+Slot (${CREDIT_COSTS.EXTRA_TRAY_SLOT} Cr)`}</span>
            </button>
          </div>
        )}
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
                      skinId={effectiveSkin}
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

              {gameMode === 'MANIFEST_CAMPAIGN' && (
                <button
                  onClick={handleSkipLevelBooster}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Skip Level ({CREDIT_COSTS.SKIP_LEVEL} Credits)</span>
                </button>
              )}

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
          creditBalance={creditState.balance}
          onStartRewardAd={(rewardType) => {
            handleRequestRewardedAd(rewardType, 'revival');
          }}
          onSpendCreditsForRevival={(rewardType) => {
            const cost =
              rewardType === 'PRECISION_FIT_SWAP'
                ? CREDIT_COSTS.PERFECT_FIT_PIECE
                : CREDIT_COSTS.CLEAR_3X3_CENTER;
            const boosterTag =
              rewardType === 'PRECISION_FIT_SWAP' ? 'perfect_fit' : 'clear_3x3';
            if (trySpendCreditsWithUpsell(cost, boosterTag)) {
              if (rewardType === 'PRECISION_FIT_SWAP') {
                applyPrecisionFitRescue();
              } else {
                applyClear3x3Airlift();
              }
            }
          }}
          onDeclineAndEndShift={handleDeclineRevivalAndEndGame}
        />
      )}

      {/* 5-SECOND INTERACTIVE SIMULATED REWARD AD OVERLAY */}
      {gameState === 'REWARD_AD_PLAYER' && (
        <SimulatedRewardAdModal
          rewardType={pendingAdReward}
          onCompleteAd={handleCompleteRewardAd}
          onCancelAd={() => {
            trackEvent('ad_declined', { context: pendingAdContext });
            setGameState(nearMissAnalysis ? 'NEAR_MISS_REVIVAL' : 'PLAYING');
          }}
        />
      )}

      {/* PART 5 — INTERSTITIAL AD OVERLAY (Every 3rd Level Completion Only) */}
      {gameState === 'INTERSTITIAL_AD_PLAYER' && (
        <SimulatedRewardAdModal
          rewardType="PRECISION_FIT_SWAP"
          isInterstitial={true}
          onCompleteAd={() => {
            recordInterstitialAdWatched();
            startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1);
          }}
          onCancelAd={() => {
            startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1);
          }}
        />
      )}

      {/* LEVEL COMPLETE / DAILY CHALLENGE COMPLETE MODAL */}
      {gameState === 'ROUND_SUMMARY' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="w-full max-w-sm bg-[#141C2B] border border-emerald-500/50 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-2">
              <Trophy className="w-10 h-10 text-amber-400" />
              <h2 className="font-display text-3xl font-bold text-white">
                {gameMode === 'DAILY_CHALLENGE'
                  ? 'DAILY MANIFEST CLEARED!'
                  : 'LEVEL CLEARED!'}
              </h2>
              <div className="text-xs font-mono-tabular text-emerald-400 font-bold">
                {gameMode === 'DAILY_CHALLENGE'
                  ? `+${DAILY_CHALLENGE_CREDIT_REWARD} CREDITS & DAILY BADGE EARNED`
                  : 'CREDITS DEPOSITED TO FLEET ACCOUNT'}
              </div>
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
              onClick={handleProceedToNextLevel}
              className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {gameMode === 'DAILY_CHALLENGE' ? 'Return to Harbor' : 'Next Level'}
              </span>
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
                <div className="text-xs text-slate-400">Best Score</div>
                <div className="text-xl font-bold text-amber-400 mt-1">
                  {highScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {gameMode !== 'DAILY_CHALLENGE' && (
                <button
                  onClick={() => startNewSession(gameMode, levelIndex)}
                  className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              )}

              {gameMode === 'MANIFEST_CAMPAIGN' && (
                <button
                  onClick={handleSkipLevelBooster}
                  className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Skip This Level ({CREDIT_COSTS.SKIP_LEVEL} Credits)</span>
                </button>
              )}

              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2.5 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Back to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STORE MODAL (In-Game Access) */}
      {showStoreModal && (
        <StoreModal
          creditState={creditState}
          onUpdateCredits={setCreditState}
          onWatchAdForCredits={() => {
            setShowStoreModal(false);
            handleRequestRewardedAd('FREE_10_CREDITS', 'bonus_credits');
          }}
          onClose={() => setShowStoreModal(false)}
        />
      )}

      {/* HARBOR MASTER PASS SUBSCRIPTION UPSELL MODAL */}
      {showUpsellModal && (
        <SubscriptionUpsellModal
          onUpdateCredits={setCreditState}
          onOpenFullStore={() => {
            setShowUpsellModal(false);
            setShowStoreModal(true);
          }}
          onDismiss={() => setShowUpsellModal(false)}
        />
      )}

      {/* CAPTAIN RANK-UP CELEBRATION MODAL */}
      {rankUpCelebrationTitle && (
        <RankUpCelebrationModal
          newTitle={rankUpCelebrationTitle}
          captainRank={progression.captainRank}
          onContinue={() => setRankUpCelebrationTitle(null)}
        />
      )}

      {/* '?' SCORING & LEVEL TARGETS GUIDE MODAL */}
      {showScoringGuideModal && (
        <ScoringGuideModal
          currentLevelNumber={currentLevel?.levelNumber}
          currentTargetScore={currentLevel?.targetScore}
          onClose={() => setShowScoringGuideModal(false)}
        />
      )}
    </div>
  );
}
