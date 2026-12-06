import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdRewardType,
  CargoPiece,
  ContainerSkinId,
  FloatingCallout,
  GameMode,
  GameState,
  GridCell,
  NearMissAnalysis,
  PortRunStats,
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
  computePortAnchorRating,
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
import { TitleScreen } from './components/TitleScreen';
import { PortMapScreen } from './components/PortMapScreen';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { SettingsModal } from './components/SettingsModal';
import { isLegalAccepted, LegalGateModal } from './components/LegalGateModal';
import {
  NotificationPermissionModal,
  shouldPromptForNotifications,
} from './components/NotificationPermissionModal';
import { OfflineIndicator } from './components/PWAInstallUI';
import {
  Compass,
  FastForward,
  HelpCircle,
  PlusSquare,
  RotateCcw,
  RotateCw,
  Ship,
  Wrench,
} from 'lucide-react';

const EMPTY_RUN_STATS: PortRunStats = {
  lightContainersLoaded: 0,
  mediumContainersLoaded: 0,
  heavyContainersLoaded: 0,
  goldAnchorCratesCleared: 0,
  hadAllClear: false,
  harborCreditsEarned: 0,
  newlyUnlockedSkins: [],
};

export default function App() {
  // Section 14 — First-Launch Legal Gate (blocks FTUE, AdMob, and analytics until accepted)
  const [legalAccepted, setLegalAccepted] = useState<boolean>(() => isLegalAccepted());

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('MANIFEST_CAMPAIGN');
  const [levelIndex, setLevelIndex] = useState<number>(0);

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
  const [showBridgeControls, setShowBridgeControls] = useState<boolean>(false);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState<boolean>(false);
  const [rankUpCelebrationTitle, setRankUpCelebrationTitle] = useState<string | null>(null);

  // Section 4 — First-drag tooltip in normal gameplay
  const [hasShownFirstDragTooltip, setHasShownFirstDragTooltip] = useState<boolean>(false);
  const [showDragTooltipBanner, setShowDragTooltipBanner] = useState<boolean>(false);

  // Captain's Briefing (3-Step FTUE Tutorial State)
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

  // Section 6 — Per-Port Run Stats & Anchor Rating
  const [portRunStats, setPortRunStats] = useState<PortRunStats>(EMPTY_RUN_STATS);
  const [lastClearedAnchors, setLastClearedAnchors] = useState<1 | 2 | 3>(1);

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
    (text: string, subtext: string | undefined, color: string, yOffset: number = 44) => {
      const id = `callout_${Date.now()}_${Math.random()}`;
      setCallouts((prev) => [
        ...prev.slice(-3),
        {
          id,
          x: 50,
          y: yOffset,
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

  // Initialize Remote Config, Voyage Streak, Subscriber Allowance & Captain's Briefing ONLY after Legal Gate is accepted
  useEffect(() => {
    if (!legalAccepted) return;

    initRemoteDifficultyConfig();

    const subAllowance = claimDailySubscriberAllowance();
    if (subAllowance.claimed) {
      setCreditState(subAllowance.state);
    }

    const streakResult = checkAndAdvanceDailyStreak();
    setStreakState(streakResult.state);
    if (streakResult.isNewDayLogin) {
      setPendingStreakReward(streakResult.reward);
      if (isFTUEComplete()) {
        setShowDailyStreakModal(true);
      }
    }

    // Launch Captain's Briefing (3-step FTUE tutorial) on very first voyage after Legal Gate
    if (!isFTUEComplete()) {
      const step1 = createFTUEStep1State();
      setGrid(step1.grid);
      setDockPieces(step1.dockPieces);
      setFtueStep(1);
      setGameState('PLAYING');
    }
  }, [legalAccepted]);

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
      soundEngine.startHarborAmbience();
      const nextProg = recordGamePlayed();
      setProgression(nextProg);
      setPortRunStats(EMPTY_RUN_STATS);

      // Daily Manifest Mode setup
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
        trackEvent('port_assignment_start', {
          port: 0,
          attempt_number: 1,
          mode: 'DAILY_MANIFEST',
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

      trackEvent('port_assignment_start', {
        port: lvlNum,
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

  const activePieceIndex = draggingIndex !== null ? draggingIndex : selectedPieceIndex;
  const activePiece =
    activePieceIndex !== null && dockPieces[activePieceIndex]
      ? dockPieces[activePieceIndex]
      : null;

  /**
   * Spend Harbor Credits (HC) for Dock Equipment or Emergency Unload, and trigger
   * the Harbor Master Pass Upsell Modal if the balance hits 0 mid-voyage.
   */
  const trySpendCreditsWithUpsell = useCallback(
    (
      cost: number,
      equipmentType:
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
      trackEvent('dock_equipment_used', {
        equipment_type: equipmentType,
        hc_cost: cost,
        port: currentLevel ? currentLevel.levelNumber : 0,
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
    spawnFloatingCallout('RESCUE SHIPMENT READY!', undefined, '#34D399');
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
    spawnFloatingCallout('DECK CRANE 3×3 CLEARED!', undefined, '#38BDF8');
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
      if (creditState.balance >= CREDIT_COSTS.ROTATE_PACK) {
        if (trySpendCreditsWithUpsell(CREDIT_COSTS.ROTATE_PACK, 'rotate_pack')) {
          setRotateCharges((c) => c + 2);
          spawnFloatingCallout('+2 CARGO ROTATORS!', '-10 HC ⚓', '#FBBF24');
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
    spawnFloatingCallout('EXTRA BERTH SLOT UNLOCKED!', '-15 HC ⚓', '#34D399');
  }, [gameState, grid, hasExtraTraySlot, spawnFloatingCallout, trySpendCreditsWithUpsell]);

  const handleSkipLevelBooster = useCallback(() => {
    if (gameMode !== 'MANIFEST_CAMPAIGN') return;
    if (!trySpendCreditsWithUpsell(CREDIT_COSTS.SKIP_LEVEL, 'skip_level')) {
      return;
    }
    activateSawtoothBreathingRoom(3);
    soundEngine.playAdRewardUnlock();
    startNewSession('MANIFEST_CAMPAIGN', levelIndex + 1);
  }, [gameMode, levelIndex, startNewSession, trySpendCreditsWithUpsell]);

  const handleCompleteLevel = useCallback(
    (finalLines: number, finalScore: number, hadAllClearInRun: boolean) => {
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
        setLastClearedAnchors(3);
        setPortRunStats((prev) => ({
          ...prev,
          harborCreditsEarned: prev.harborCreditsEarned + DAILY_CHALLENGE_CREDIT_REWARD,
        }));
        trackEvent('daily_manifest_complete', {
          date: rec.date,
          shipments_dispatched: finalLines,
        });
        setGameState('ROUND_SUMMARY');
        return;
      }

      const lvlNumber = currentLevel ? currentLevel.levelNumber : levelIndex + 1;
      const targetTons = currentLevel ? currentLevel.targetScore : 5000;
      const anchorsEarned = computePortAnchorRating(
        finalScore,
        targetTons,
        hadAllClearInRun
      );
      setLastClearedAnchors(anchorsEarned);

      const { isFirstTimeClear, newlyUnlockedSkins, progression: nextProg } =
        recordLevelCompleted(lvlNumber, anchorsEarned);
      setProgression(nextProg);

      const clearCreditReward = isFirstTimeClear ? 10 + anchorsEarned * 2 : 4;
      const nextCredits = earnCredits(clearCreditReward);
      setCreditState(nextCredits);

      setPortRunStats((prev) => ({
        ...prev,
        harborCreditsEarned: prev.harborCreditsEarned + clearCreditReward,
        newlyUnlockedSkins,
      }));

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - levelStartTimeRef.current) / 1000)
      );
      trackEvent('manifest_cleared', {
        port: lvlNumber,
        shipments_dispatched: finalLines,
        cargo_tonnage: finalScore,
        dock_equipment_used: boostersUsedCountInLevel,
        time_seconds: elapsedSeconds,
      });

      const nextSessionCleared = levelsCompletedInSession + 1;
      setLevelsCompletedInSession(nextSessionCleared);
      setGameState('ROUND_SUMMARY');

      // Section 15 — Prompt for Push Notification Permission after first Port completion
      if (shouldPromptForNotifications()) {
        setShowNotificationPrompt(true);
      }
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

      // In Captain's Briefing Step 2/3, only allow dropping on row 4, col 3
      if ((ftueStep === 2 || ftueStep === 3) && (startRow !== 4 || startCol !== 3)) {
        soundEngine.playInvalidDrop();
        return;
      }

      const { nextGrid, clearedRows, clearedCols, anchorsCleared } =
        simulatePlacementAndClear(grid, piece, startRow, startCol);
      const linesCount = clearedRows.length + clearedCols.length;
      const cellCount = countPieceCells(piece.matrix);

      // Section 5 — Place a container: magnetic latch clunk + haptic snap (no floating text)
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

      // Captain's Briefing Step 1 -> Step 2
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

      // Update Per-Port Shipping Manifest Stats
      const nextHadAllClear = portRunStats.hadAllClear || isAllClear;
      setPortRunStats((prev) => ({
        ...prev,
        lightContainersLoaded:
          prev.lightContainersLoaded + (piece.weightClass === 'LIGHT' ? 1 : 0),
        mediumContainersLoaded:
          prev.mediumContainersLoaded + (piece.weightClass === 'MEDIUM' ? 1 : 0),
        heavyContainersLoaded:
          prev.heavyContainersLoaded + (piece.weightClass === 'HEAVY' ? 1 : 0),
        goldAnchorCratesCleared: prev.goldAnchorCratesCleared + anchorsCleared,
        hadAllClear: prev.hadAllClear || isAllClear,
        harborCreditsEarned: prev.harborCreditsEarned + (isAllClear ? 15 : 0),
      }));

      // Record shape in Cargo Manifest & check Captain's Rank promotion
      const currentPortNum = currentLevel ? currentLevel.levelNumber : 1;
      const progUpdate = recordPlacementAndLines(
        piece.templateId,
        linesCount,
        currentPortNum
      );
      setProgression(progUpdate.progression);
      if (progUpdate.rankUpNewTitle) {
        setRankUpCelebrationTitle(progUpdate.rankUpNewTitle);
      }

      // Section 5 — Line Clear & Scoring Feedback (Exact Port/Shipping Language & Audio Cues)
      if (linesCount > 0) {
        addWeeklyLinesCleared(linesCount, updatedScore);
        soundEngine.playLineHoist(linesCount, nextStreak, isAllClear);
        setBoardShake('HOIST');

        if (isAllClear) {
          const allClearCredits = earnCredits(15);
          setCreditState(allClearCredits);
        }

        const primaryCallout = isAllClear
          ? 'DECK CLEARED — ADMIRAL MOVE!'
          : linesCount >= 4
          ? 'FULL CARGO HAUL!'
          : linesCount === 3
          ? 'TRIPLE FREIGHT!'
          : linesCount === 2
          ? 'DOUBLE DISPATCH!'
          : 'SHIPMENT DISPATCHED!';

        const comboSubtext =
          nextStreak >= 3
            ? `MEGA HAUL ×${nextStreak} · +${gainedPoints.toLocaleString()} TONS`
            : nextStreak === 2
            ? `COMBO LOAD ×2 · +${gainedPoints.toLocaleString()} TONS`
            : `+${gainedPoints.toLocaleString()} TONS`;

        spawnFloatingCallout(
          primaryCallout,
          comboSubtext,
          isAllClear || linesCount >= 2 ? '#FACC15' : '#34D399',
          42
        );

        // Gold Anchor Crates cleared feedback
        if (anchorsCleared > 0) {
          soundEngine.playGoldAnchorClank();
          spawnFloatingCallout(
            `+${anchorsCleared * 180} TONS ⚓`,
            'GOLD ANCHOR CRATE',
            '#FBBF24',
            58
          );
        }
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

      // Check Daily Manifest completion
      if (
        gameMode === 'DAILY_CHALLENGE' &&
        updatedLevelLines >= DAILY_CHALLENGE_TARGET_LINES
      ) {
        setTimeout(() => {
          soundEngine.playLineHoist(4, 3, true);
          handleCompleteLevel(updatedLevelLines, updatedScore, nextHadAllClear);
        }, 420);
        return;
      }

      // Check Port Assignment completion by Cargo Tonnage Target (5,000 / 10,000 / 15,000 / 20,000 TONS)
      if (currentLevel && updatedScore >= currentLevel.targetScore) {
        setTimeout(() => {
          soundEngine.playLineHoist(4, 3, true);
          handleCompleteLevel(updatedLevelLines, updatedScore, nextHadAllClear);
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
      portRunStats.hadAllClear,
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
      setShowDragTooltipBanner(false);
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
      if (!legalAccepted) return;
      if (gameState === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setGameState('PORT_MAP');
      } else if (gameState === 'PLAYING' && ftueStep === 'DONE') {
        if (e.key === 'Escape') {
          setShowBridgeControls((v) => !v);
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRotateBooster();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ftueStep, gameState, handleRotateBooster, legalAccepted]);

  const handleCompleteRewardAd = useCallback(() => {
    const adStats = recordRewardedAdWatched(pendingAdContext);
    setUsedBoosterOrRevivalInLevel(true);

    if (adStats.shouldTriggerUpsell && !creditState.isSubscriber) {
      setShowUpsellModal(true);
    }

    if (pendingAdReward === 'FREE_10_CREDITS') {
      const nextCredits = earnCredits(10);
      setCreditState(nextCredits);
      spawnFloatingCallout('+10 HC ⚓!', undefined, '#FBBF24');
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
    trackEvent('port_overloaded', {
      port: lvlNum,
      deck_occupancy_pct: occupancy,
      attempt_number: levelAttemptsMapRef.current[lvlNum] || 1,
    });
    setGameState('GAME_OVER');
  }, [currentLevel, gameMode, grid, peakOccupancyInRun]);

  const handleProceedToNextPort = useCallback(() => {
    if (gameMode === 'DAILY_CHALLENGE') {
      setGameState('DAILY_MANIFEST_SCREEN');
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

  const effectiveSkin: ContainerSkinId =
    creditState.isSubscriber && progression.activeSkin === 'skin_default'
      ? 'skin_titanium'
      : progression.activeSkin;

  const legalQueryParam = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('legal');
  }, []);

  if (legalQueryParam === 'terms' || legalQueryParam === 'privacy') {
    const isTerms = legalQueryParam === 'terms';
    return (
      <main className="min-h-screen w-full bg-[#0B1220] text-slate-200 px-5 py-10 overflow-y-auto">
        <div className="max-w-2xl mx-auto bg-[#141C2B] border border-slate-700 rounded-2xl p-7 space-y-5 shadow-2xl">
          <h1 className="font-display text-3xl font-bold text-amber-400 tracking-wider">
            {isTerms
              ? 'TERMS OF SERVICE — CARGO GRIDLOCK'
              : 'PRIVACY POLICY — CARGO GRIDLOCK'}
          </h1>
          <div className="text-xs text-slate-400">
            Effective Date: December 4, 2026 · Package ID: com.amitsolanki.cargogridlock
          </div>

          {isTerms ? (
            <div className="space-y-4 text-sm leading-relaxed text-slate-300">
              <p>
                Welcome to <strong>Cargo Gridlock</strong> (&ldquo;the Game&rdquo;). By
                downloading, installing, or playing the Game, you agree to these Terms of
                Service (&ldquo;Shipping Terms&rdquo;).
              </p>
              <h2 className="font-bold text-amber-300">1. License to Play</h2>
              <p>
                We grant you a personal, non-exclusive, non-transferable, revocable
                license to install and play Cargo Gridlock for personal, non-commercial
                entertainment.
              </p>
              <h2 className="font-bold text-amber-300">
                2. Virtual Items &amp; Harbor Credits (HC)
              </h2>
              <p>
                The Game includes virtual items such as Harbor Credits (HC), Dock
                Equipment boosters, and Container Skins. Virtual items have no real-world
                monetary value and cannot be exchanged for cash.
              </p>
              <h2 className="font-bold text-amber-300">
                3. Subscriptions &amp; In-App Purchases
              </h2>
              <p>
                Optional purchases and subscriptions (such as the Harbor Master Pass) are
                billed through Google Play and auto-renew unless cancelled in your Google
                Play account settings.
              </p>
              <h2 className="font-bold text-amber-300">4. Contact</h2>
              <p>
                Questions or support: <span className="text-emerald-400">hikersadda@gmail.com</span>
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm leading-relaxed text-slate-300">
              <p>
                <strong>Cargo Gridlock</strong> is a single-player maritime spatial
                block-puzzle game. We respect your privacy and protect your data.
              </p>
              <h2 className="font-bold text-amber-300">
                1. Data Stored Locally on Your Device
              </h2>
              <p>
                Your gameplay progress—including Port completions, Cargo Tonnage scores,
                Captain&apos;s Rank, Cargo Manifest collection, Voyage Streak, and Harbor
                Credits (HC)—is stored locally on your device. No user account or personal
                identity information is required to play.
              </p>
              <h2 className="font-bold text-amber-300">2. Advertising</h2>
              <p>
                The Game may display optional rewarded or interstitial advertisements
                (Google AdMob), which may use standard device advertising identifiers
                solely to serve and measure ads in compliance with Google Play policies.
              </p>
              <h2 className="font-bold text-amber-300">3. Data Deletion &amp; Contact</h2>
              <p>
                You can delete all local game data at any time by clearing the app&apos;s
                storage or uninstalling the app. Contact:{' '}
                <span className="text-emerald-400">hikersadda@gmail.com</span>
              </p>
            </div>
          )}
        </div>
      </main>
    );
  }

  // ============================================================================
  // SECTION 14 — FIRST-LAUNCH LEGAL GATE (MUST BLOCK EVERYTHING UNTIL ACCEPTED)
  // ============================================================================
  if (!legalAccepted) {
    return (
      <LegalGateModal
        onAcceptAndSetSail={() => {
          soundEngine.startHarborAmbience();
          setLegalAccepted(true);
        }}
      />
    );
  }

  // ============================================================================
  // SECTION 3 — VISUAL PORT MAP (Level Campaign Screen)
  // ============================================================================
  if (gameState === 'PORT_MAP') {
    return (
      <>
        <OfflineIndicator />
        <PortMapScreen
          progression={progression}
          harborCredits={creditState.balance}
          initialPortNumber={levelIndex + 1}
          onSelectAndLoadPort={(portIdx) => {
            startNewSession('MANIFEST_CAMPAIGN', portIdx);
          }}
          onBackToPortAuthority={() => setGameState('TITLE_MENU')}
        />
      </>
    );
  }

  // ============================================================================
  // SECTION 8 — DAILY MANIFEST & WEEKLY HARBOR LEAGUE SCREEN
  // ============================================================================
  if (gameState === 'DAILY_MANIFEST_SCREEN') {
    return (
      <>
        <OfflineIndicator />
        <DailyChallengeScreen
          dailyStatus={dailyStatus}
          playerRankTitle={currentRankTier.title}
          onStartDailyManifest={() => startNewSession('DAILY_CHALLENGE', 0)}
          onBackToPortAuthority={() => setGameState('TITLE_MENU')}
        />
      </>
    );
  }

  // ============================================================================
  // SECTION 2 — TITLE SCREEN (Dusk Port Scene, 60s Ship Crossing, 6 Maritime Buttons)
  // ============================================================================
  if (gameState === 'TITLE_MENU') {
    return (
      <>
        <OfflineIndicator />
        <TitleScreen
          rankTier={currentRankTier}
          harborCredits={creditState.balance}
          bestTonnage={highScore}
          dailyCompletedToday={dailyStatus.completed}
          masteredShapesCount={progression.cargoManifest.length}
          onSetSail={() => {
            soundEngine.startHarborAmbience();
            setGameState('PORT_MAP');
          }}
          onOpenWaters={() => {
            startNewSession('ENDLESS_SURGE', 0);
          }}
          onOpenDailyManifest={() => {
            soundEngine.startHarborAmbience();
            setGameState('DAILY_MANIFEST_SCREEN');
          }}
          onOpenCargoManifest={() => {
            soundEngine.startHarborAmbience();
            setShowManifestModal(true);
          }}
          onOpenSupplyDepot={() => {
            soundEngine.startHarborAmbience();
            setShowStoreModal(true);
          }}
          onOpenBridgeControls={() => {
            soundEngine.startHarborAmbience();
            setShowBridgeControls(true);
          }}
          onOpenScoringGuide={() => {
            soundEngine.startHarborAmbience();
            setShowScoringGuideModal(true);
          }}
        />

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

        {showBridgeControls && (
          <SettingsModal
            isInGameplay={false}
            onGoPortAuthority={() => setGameState('TITLE_MENU')}
            onClose={() => setShowBridgeControls(false)}
          />
        )}
      </>
    );
  }

  // ============================================================================
  // SECTION 4 — GAMEPLAY SCREEN (Magnetized Steel Deck, Rivets, Crane Dock Bays)
  // ============================================================================
  const isTutorialActive = ftueStep !== 'DONE';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B1220] flex flex-col justify-between select-none">
      <OfflineIndicator />
      <ParticleCanvas ref={particleRef} />

      {/* Captain's Briefing (3-Step FTUE Tutorial Overlay) */}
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

      {/* TOP HUD: Left ⚓ Cargo Tonnage | Center PORT X with ship icon | Right ⚓ HC balance + Bridge Controls */}
      <header className="relative z-30 w-full max-w-md mx-auto px-4 pt-3 pb-1 flex items-center justify-between">
        {/* Left: ⚓ Cargo Tonnage in large stencil font */}
        <div className="flex items-center gap-1.5">
          <span className="text-amber-400 text-lg">⚓</span>
          <div>
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400 leading-none">
              Cargo Tonnage
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wider leading-none mt-0.5">
              {score.toLocaleString()}{' '}
              <span className="text-sm text-amber-400">TONS</span>
            </div>
          </div>
        </div>

        {/* Center: Port Number — "PORT 14" with small ship icon */}
        <button
          type="button"
          onClick={() => {
            if (!isTutorialActive && gameMode === 'MANIFEST_CAMPAIGN') {
              setGameState('PORT_MAP');
            }
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-900/95 border border-slate-700/90 flex items-center gap-1.5 text-white shadow-md cursor-pointer hover:border-amber-400/60"
        >
          <Ship className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-display text-lg tracking-wider">
            {gameMode === 'DAILY_CHALLENGE'
              ? 'DAILY MANIFEST'
              : currentLevel
              ? `PORT ${currentLevel.levelNumber}`
              : 'OPEN WATERS'}
          </span>
        </button>

        {/* Right: ⚓ HC balance + '?' Guide + Bridge Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => !isTutorialActive && setShowStoreModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-500/40 flex items-center gap-1 text-xs font-mono-tabular font-bold text-amber-300 cursor-pointer"
          >
            <span>⚓</span>
            <span>{creditState.balance} HC</span>
          </button>

          <button
            type="button"
            onClick={() => setShowScoringGuideModal(true)}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-amber-300 hover:text-amber-200 cursor-pointer"
            aria-label="Cargo Tonnage & Port Targets"
            title="Cargo Tonnage & Port Targets"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {!isTutorialActive && (
            <button
              type="button"
              onClick={() => setShowBridgeControls(true)}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white cursor-pointer"
              aria-label="Bridge Controls"
              title="Bridge Controls"
            >
              <Compass className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* MANIFEST PROGRESS BAR (Animated Cargo Container Texture Sliding in from Left) */}
      {(currentLevel || gameMode === 'DAILY_CHALLENGE') && (
        <div className="w-full max-w-md mx-auto px-4">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular mb-1">
            <span className="font-display text-sm tracking-wider text-slate-300">
              MANIFEST PROGRESS
            </span>
            <span className="text-emerald-400 font-bold">
              {gameMode === 'DAILY_CHALLENGE'
                ? `TARGET: ${linesClearedInLevel} / ${DAILY_CHALLENGE_TARGET_LINES} SHIPMENT ROWS`
                : `TARGET: ${currentLevel?.targetScore.toLocaleString()} TONS`}
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-700/90 shadow-inner">
            <div
              className="h-full cargo-progress-texture transition-all duration-300"
              style={{ width: `${Math.min(100, quotaCompletionPercent)}%` }}
            />
          </div>
        </div>
      )}

      {/* First-Drag Tooltip Banner */}
      {showDragTooltipBanner && !isTutorialActive && (
        <div className="w-full max-w-md mx-auto px-4 pt-1">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-950/90 border border-emerald-400/60 text-center text-xs font-semibold text-emerald-200 shadow-lg">
            Drag containers onto the deck — green locks mean a row dispatches!
          </div>
        </div>
      )}

      {/* CENTER PLAYFIELD: 8×8 MAGNETIZED STEEL CARGO DECK WITH RIVETS & CORNER BOLTS */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-1">
        <div
          ref={boardRef}
          className={`relative w-full max-w-[410px] sm:max-w-[440px] aspect-square bg-[#151E2E] p-3 rounded-2xl border-4 shadow-2xl transition-transform duration-100 ${
            boardShake === 'HOIST'
              ? 'scale-[1.02] border-emerald-400'
              : boardShake === 'SNAP'
              ? 'scale-[0.992] border-slate-600'
              : boardShake === 'JAM'
              ? 'translate-x-1 border-rose-500'
              : creditState.isSubscriber
              ? 'border-amber-400/80'
              : 'border-[#334155]'
          }`}
        >
          {/* Subtle Riveted Steel Plating SVG Pattern */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none opacity-20 rounded-xl"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="steelDeckRivets"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="4" cy="4" r="1" fill="#94A3B8" />
                <circle cx="28" cy="4" r="1" fill="#94A3B8" />
                <circle cx="4" cy="28" r="1" fill="#94A3B8" />
                <circle cx="28" cy="28" r="1" fill="#94A3B8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#steelDeckRivets)" />
          </svg>

          {/* Heavy Industrial Corner Bolt Details */}
          <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-900 shadow-inner pointer-events-none" />
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-900 shadow-inner pointer-events-none" />
          <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-900 shadow-inner pointer-events-none" />
          <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-900 shadow-inner pointer-events-none" />

          {/* Section 5 — Floating Stencil Callouts */}
          <div className="absolute inset-0 pointer-events-none z-30 flex flex-col items-center justify-center gap-2">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="px-4 py-2 rounded-xl bg-slate-950/95 border-2 border-slate-600 shadow-2xl text-center animate-float-callout"
              >
                <div
                  className="font-display text-2xl font-bold tracking-wider"
                  style={{ color: c.color }}
                >
                  {c.text}
                </div>
                {c.subtext && (
                  <div className="font-mono-tabular text-xs font-bold text-slate-200">
                    {c.subtext}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 8×8 Recessed Cargo Socket Fittings Grid */}
          <div className="relative z-10 w-full h-full grid grid-cols-8 grid-rows-8 gap-1.5">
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
                      if (
                        draggingIndex === null &&
                        selectedPieceIndex !== null &&
                        activePiece
                      ) {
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
                    className={`relative w-full h-full rounded-md transition-colors duration-100 flex items-center justify-center shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)] ${
                      cell.occupied
                        ? 'bg-slate-900'
                        : isGhostCell && hoverPlacement?.isValid
                        ? 'bg-emerald-500/25 ring-2 ring-emerald-400'
                        : isGhostCell && !hoverPlacement?.isValid
                        ? 'bg-rose-500/25 ring-1 ring-rose-400'
                        : isFTUETargetCell
                        ? 'bg-emerald-500/20 ring-2 ring-emerald-400 animate-pulse'
                        : isNearMissSocket
                        ? 'bg-amber-500/25 ring-2 ring-amber-400 animate-pulse-fast'
                        : 'bg-[#0B111E]/95 hover:bg-slate-900 border border-slate-800/90'
                    }`}
                    aria-label={`Deck Socket Row ${rIdx + 1} Column ${cIdx + 1}`}
                  >
                    {/* Subtle Corner Socket Pins on Empty Cells */}
                    {!cell.occupied && !isGhostCell && (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-800/80 pointer-events-none" />
                    )}

                    {cell.occupied && cell.colorId && cell.ribStyle && (
                      <div
                        className={
                          cell.justSnapped
                            ? 'w-full h-full animate-bolt-snap'
                            : 'w-full h-full'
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

      {/* BOTTOM CONTAINER DOCK: "NEXT SHIPMENT" + 3 LOADING DOCK BAYS + DOCK EQUIPMENT */}
      <footer className="relative z-30 w-full max-w-md mx-auto px-4 pb-3 pt-1 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="font-display text-sm tracking-widest text-amber-300/90">
            NEXT SHIPMENT
          </span>
          <span className="text-[10px] font-mono-tabular text-slate-400">
            BERTH BAYS 1–{hasExtraTraySlot ? '4' : '3'}
          </span>
        </div>

        <div
          className={`grid ${
            hasExtraTraySlot ? 'grid-cols-4' : 'grid-cols-3'
          } gap-2.5 bg-[#151E2E] border-2 border-slate-700/90 p-2.5 rounded-2xl shadow-xl`}
        >
          {dockPieces.map((piece, idx) => {
            if (!piece) {
              // Empty loading dock bay with swinging crane hook animation
              return (
                <div
                  key={`empty_${idx}`}
                  className="relative h-24 rounded-xl bg-slate-950/60 border border-dashed border-slate-700/70 flex flex-col items-center justify-center overflow-hidden"
                >
                  <svg
                    viewBox="0 0 40 48"
                    className="w-7 h-9 text-slate-600 animate-crane-hook"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <line x1="20" y1="0" x2="20" y2="22" />
                    <rect x="15" y="22" width="10" height="6" rx="1" />
                    <path d="M20 28 L20 35 C20 40 27 40 27 35" />
                  </svg>
                  <span className="text-[9px] font-mono-tabular uppercase text-slate-600 mt-0.5">
                    BAY {idx + 1} LOADED
                  </span>
                </div>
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
                  soundEngine.startHarborAmbience();
                  soundEngine.playPickup();
                  if (!hasShownFirstDragTooltip && ftueStep === 'DONE') {
                    setHasShownFirstDragTooltip(true);
                    setShowDragTooltipBanner(true);
                  }
                  setSelectedPieceIndex(idx);
                  setDraggingIndex(idx);
                  setDragPointerPos({ x: e.clientX, y: e.clientY });
                }}
                onClick={() => {
                  soundEngine.startHarborAmbience();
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
                    ? 'bg-slate-900/85 border-slate-700/80 hover:border-amber-400/50'
                    : 'bg-slate-900/40 border-slate-800/50 opacity-45'
                }`}
              >
                <span className="absolute top-1 left-1.5 text-[9px] font-mono-tabular text-slate-500">
                  BAY {idx + 1}
                </span>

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

        {/* DOCK EQUIPMENT BAR (Hidden during Captain's Briefing) */}
        {!isTutorialActive && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleRotateBooster}
              className="py-2 px-2 bg-[#151E2E] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Rotator</span>
              <span className="font-mono-tabular text-amber-400 font-bold">
                {rotateCharges > 0 ? `(${rotateCharges})` : '(10 HC)'}
              </span>
            </button>

            <button
              type="button"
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
              className="py-2 px-2 bg-[#151E2E] hover:bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Deck Crane ({CREDIT_COSTS.CLEAR_3X3_CENTER} HC)</span>
            </button>

            <button
              type="button"
              onClick={handleExtraTraySlotBooster}
              disabled={hasExtraTraySlot}
              className={`py-2 px-2 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                hasExtraTraySlot
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400 cursor-default'
                  : 'bg-[#151E2E] hover:bg-slate-800 border-slate-700 text-emerald-300 cursor-pointer'
              }`}
            >
              <PlusSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {hasExtraTraySlot
                  ? '4 Berths'
                  : `+Berth (${CREDIT_COSTS.EXTRA_TRAY_SLOT} HC)`}
              </span>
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

      {/* SECTION 13 — BRIDGE CONTROLS (SettingsModal) */}
      {showBridgeControls && (
        <SettingsModal
          isInGameplay={true}
          onGoPortAuthority={() => setGameState('TITLE_MENU')}
          onReloadCargo={() => startNewSession(gameMode, levelIndex)}
          onClose={() => setShowBridgeControls(false)}
        />
      )}

      {/* SECTION 7 — PORT OVERLOADED NEAR-MISS REVIVAL MODAL */}
      {gameState === 'NEAR_MISS_REVIVAL' && nearMissAnalysis && (
        <NearMissRevivalModal
          analysis={nearMissAnalysis}
          grid={grid}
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

      {/* 5-SECOND TITAN ELECTRO-CLAMP PORT SPONSOR BROADCAST */}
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

      {/* INTERSTITIAL SPONSOR BROADCAST (Every 3rd Port Cleared Only) */}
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

      {/* SECTION 6 — LEVEL COMPLETE MODAL (MANIFEST CLEARED!) */}
      {gameState === 'ROUND_SUMMARY' && (
        <LevelCompleteModal
          portNumber={currentLevel ? currentLevel.levelNumber : levelIndex + 1}
          cargoTonnage={score}
          targetTonnage={currentLevel ? currentLevel.targetScore : 5000}
          anchorsEarned={lastClearedAnchors}
          runStats={portRunStats}
          consecutiveVoyages={Math.max(1, streakState.currentStreak)}
          isDailyManifest={gameMode === 'DAILY_CHALLENGE'}
          onNextPort={handleProceedToNextPort}
          onOpenPortMap={() => setGameState('PORT_MAP')}
        />
      )}

      {/* SECTION 7 — PORT OVERLOADED FINAL SUMMARY */}
      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
          <div className="w-full max-w-sm bg-[#141C2B] border-2 border-rose-500/70 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
              <h2 className="font-display text-3xl font-bold text-white tracking-wider">
                PORT OVERLOADED
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono-tabular">
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Cargo Tonnage</div>
                <div className="text-xl font-bold text-white mt-1">
                  {score.toLocaleString()} TONS
                </div>
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                <div className="text-xs text-slate-400">Peak Tonnage</div>
                <div className="text-xl font-bold text-amber-400 mt-1">
                  {highScore.toLocaleString()} TONS
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {gameMode !== 'DAILY_CHALLENGE' && (
                <button
                  type="button"
                  onClick={() => startNewSession(gameMode, levelIndex)}
                  className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-bold tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>RE-LOAD CARGO</span>
                </button>
              )}

              {gameMode === 'MANIFEST_CAMPAIGN' && (
                <button
                  type="button"
                  onClick={handleSkipLevelBooster}
                  className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>
                    Emergency Port Bypass ({CREDIT_COSTS.SKIP_LEVEL} HC ⚓)
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                ABANDON PORT · Return to Port Authority
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HARBOR SUPPLY DEPOT (In-Game Access) */}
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

      {/* SECTION 10 — CAPTAIN'S RANK PROMOTION OVERLAY */}
      {rankUpCelebrationTitle && (
        <RankUpCelebrationModal
          newTitle={rankUpCelebrationTitle}
          captainRank={progression.captainRank}
          onContinue={() => setRankUpCelebrationTitle(null)}
        />
      )}

      {/* '?' CARGO TONNAGE & PORT TARGETS GUIDE MODAL */}
      {showScoringGuideModal && (
        <ScoringGuideModal
          currentLevelNumber={currentLevel?.levelNumber}
          currentTargetScore={currentLevel?.targetScore}
          onClose={() => setShowScoringGuideModal(false)}
        />
      )}

      {/* SECTION 15 — PUSH NOTIFICATION PERMISSION MODAL (Earned After 1st Port Cleared) */}
      {showNotificationPrompt && (
        <NotificationPermissionModal
          currentStreak={streakState.currentStreak}
          onClose={() => setShowNotificationPrompt(false)}
        />
      )}
    </div>
  );
}
