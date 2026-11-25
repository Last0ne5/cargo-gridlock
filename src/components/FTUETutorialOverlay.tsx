// Part 1 — Interactive 3-Step First-Time User Experience (FTUE) Tutorial with Scoring Guide
import React from 'react';
import { CargoPiece, GridCell } from '../types/game';
import { CARGO_TEMPLATES, createEmptyGrid } from '../utils/nearMissDirector';
import { CheckCircle2, Hand, Trophy, Zap } from 'lucide-react';

export type FTUEStep = 1 | 2 | 3 | 'CELEBRATION' | 'DONE';

const FTUE_STORAGE_KEY = 'ftue_complete';

export function isFTUEComplete(): boolean {
  try {
    return localStorage.getItem(FTUE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markFTUEComplete(): void {
  try {
    localStorage.setItem(FTUE_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Step 1 Hardcoded Board State:
 * Clean deck with two flank containers and a 2x2 Quad Ballast Tank ready in Slot 0.
 */
export function createFTUEStep1State(): {
  grid: GridCell[][];
  dockPieces: Array<CargoPiece | null>;
} {
  const grid = createEmptyGrid();
  grid[3][0] = {
    row: 3,
    col: 0,
    occupied: true,
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    isAnchorCrate: true,
  };
  grid[3][7] = {
    row: 3,
    col: 7,
    occupied: true,
    colorId: 'CYAN',
    ribStyle: 'CORRUGATED',
    isAnchorCrate: true,
  };

  const cubeTemplate =
    CARGO_TEMPLATES.find((t) => t.templateId === 'CUBE_2X2') || CARGO_TEMPLATES[7];

  const piece0: CargoPiece = {
    ...cubeTemplate,
    id: 'ftue_step1_piece0',
    canFitOnBoard: true,
  };

  return {
    grid,
    dockPieces: [piece0, null, null],
  };
}

/**
 * Step 2 & Step 3 Hardcoded Board State:
 * Row 4 has 5 occupied sockets (cols 0,1,2 and 6,7) leaving a 1×3 cavity at (row 4, cols 3..5).
 * Dock Slot 0 holds a 1×3 TEU Steel Container H (`BEAM_1X3_H`).
 */
export function createFTUEStep2State(): {
  grid: GridCell[][];
  dockPieces: Array<CargoPiece | null>;
} {
  const grid = createEmptyGrid();
  const filledCols = [0, 1, 2, 6, 7];
  for (const col of filledCols) {
    grid[4][col] = {
      row: 4,
      col,
      occupied: true,
      colorId: 'CYAN',
      ribStyle: 'CORRUGATED',
      isAnchorCrate: col === 0 || col === 7,
    };
  }

  const beamTemplate =
    CARGO_TEMPLATES.find((t) => t.templateId === 'BEAM_1X3_H') || CARGO_TEMPLATES[5];

  const piece0: CargoPiece = {
    ...beamTemplate,
    id: 'ftue_step2_piece0',
    canFitOnBoard: true,
  };

  return {
    grid,
    dockPieces: [piece0, null, null],
  };
}

interface FTUETutorialOverlayProps {
  step: FTUEStep;
  onDismissCelebration: () => void;
}

export const FTUETutorialOverlay: React.FC<FTUETutorialOverlayProps> = ({
  step,
  onDismissCelebration,
}) => {
  if (step === 'DONE') return null;

  if (step === 'CELEBRATION') {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/90">
        <div className="w-full max-w-md bg-[#141C2B] border-2 border-emerald-400 rounded-2xl p-5 text-center shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-emerald-400 font-semibold">
              TRAINING COMPLETE
            </div>
            <h2 className="font-display text-2xl font-bold text-white tracking-wide">
              CARGO CLEARED! You&apos;re ready, Captain.
            </h2>
          </div>

          {/* Built-in Scoring & Level Clearance Breakdown in Tutorial */}
          <div className="text-left space-y-2.5 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>How Scoring Works</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Each Tile Placed</span>
                <span className="font-mono-tabular font-bold text-cyan-300">+15 PTS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Line Clear</span>
                <span className="font-mono-tabular font-bold text-emerald-400">220×Lines²</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Combo Streak</span>
                <span className="font-mono-tabular font-bold text-amber-300">+120×Streak</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Gold Anchor Crate</span>
                <span className="font-mono-tabular font-bold text-amber-400">+180 PTS</span>
              </div>
            </div>

            <div className="pt-1 flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>Score Needed to Clear Each Level</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-tabular">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Levels 1–20</span>
                <span className="font-bold text-emerald-400">5,000 PTS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Levels 21–50</span>
                <span className="font-bold text-emerald-400">10,000 PTS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Levels 51–80</span>
                <span className="font-bold text-emerald-400">15,000 PTS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Levels 81–100</span>
                <span className="font-bold text-emerald-400">20,000 PTS</span>
              </div>
            </div>
          </div>

          <button
            onClick={onDismissCelebration}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-display text-lg font-bold tracking-wider rounded-xl shadow-lg cursor-pointer transition-all"
          >
            TAKE COMMAND (TARGET: 5,000 PTS)
          </button>
        </div>
      </div>
    );
  }

  const tooltipCopy =
    step === 1
      ? 'Drag containers onto the deck (+15 PTS per block tile!)'
      : step === 2
      ? 'Green locks mean a line will clear (+220×Lines² + 180 PTS per Gold Anchor!)'
      : 'Drop to clear the line! Reach 5,000 PTS to clear Levels 1–20!';

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none flex flex-col justify-between items-center py-14 px-4">
      {/* Top Floating Instruction Banner */}
      <div className="mt-2 px-5 py-3 rounded-2xl bg-slate-950/95 border-2 border-amber-400 shadow-2xl flex items-center gap-3 max-w-sm">
        <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono-tabular text-xs font-extrabold shrink-0">
          STEP {step}/3
        </div>
        <div className="text-xs sm:text-sm font-semibold text-white">{tooltipCopy}</div>
      </div>

      {/* Animated Ghost Hand Dragging Guide from Dock Slot 0 up to Target Board Socket */}
      <div className="relative w-full max-w-md h-48 flex items-center justify-center">
        <style>{`
          @keyframes ftueGhostDrag {
            0% { transform: translate(-95px, 95px) scale(1); opacity: 0; }
            15% { transform: translate(-95px, 95px) scale(0.95); opacity: 1; }
            75% { transform: translate(0px, -45px) scale(0.95); opacity: 1; }
            90% { transform: translate(0px, -45px) scale(1.05); opacity: 0.85; }
            100% { transform: translate(0px, -45px) scale(1); opacity: 0; }
          }
          .animate-ftue-hand {
            animation: ftueGhostDrag 2.2s ease-in-out infinite;
          }
        `}</style>
        <div className="animate-ftue-hand flex flex-col items-center">
          <div className="w-11 h-11 rounded-full bg-amber-400/25 border-2 border-amber-400 flex items-center justify-center shadow-lg">
            <Hand className="w-6 h-6 text-amber-300" />
          </div>
        </div>
      </div>
    </div>
  );
};
