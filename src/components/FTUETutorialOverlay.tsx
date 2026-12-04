// Section 1 & Part 1 — Captain's Briefing (FTUETutorialOverlay.tsx)
import React from 'react';
import { CargoPiece, GridCell } from '../types/game';
import { CARGO_TEMPLATES, createEmptyGrid } from '../utils/nearMissDirector';
import { Anchor, CheckCircle2, Hand, Zap } from 'lucide-react';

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
              CAPTAIN&apos;S BRIEFING COMPLETE
            </div>
            <h2 className="font-display text-3xl font-bold text-white tracking-wider">
              SHIPMENT DISPATCHED! You&apos;re ready, Captain.
            </h2>
          </div>

          {/* Built-in Cargo Tonnage & Port Targets Breakdown */}
          <div className="text-left space-y-2.5 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>How Cargo Tonnage Is Logged</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Load Container Cell</span>
                <span className="font-mono-tabular font-bold text-cyan-300">+15 TONS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Dispatch Shipment</span>
                <span className="font-mono-tabular font-bold text-emerald-400">220×Rows²</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Combo Load</span>
                <span className="font-mono-tabular font-bold text-amber-300">+120×Streak</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Gold Anchor Crate</span>
                <span className="font-mono-tabular font-bold text-amber-400">+180 TONS ⚓</span>
              </div>
            </div>

            <div className="pt-1 flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Anchor className="w-3.5 h-3.5" />
              <span>Tonnage Needed to Clear Each Port</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-tabular">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Ports 1–20</span>
                <span className="font-bold text-emerald-400">5,000 TONS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Ports 21–50</span>
                <span className="font-bold text-emerald-400">10,000 TONS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Ports 51–80</span>
                <span className="font-bold text-emerald-400">15,000 TONS</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 font-sans">Ports 81–100</span>
                <span className="font-bold text-emerald-400">20,000 TONS</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissCelebration}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-display text-2xl font-bold tracking-wider rounded-xl shadow-lg cursor-pointer transition-all"
          >
            SET SAIL — PORT 1 (TARGET: 5,000 TONS)
          </button>
        </div>
      </div>
    );
  }

  const tooltipCopy =
    step === 1
      ? 'Drag containers onto the deck — green locks mean a row dispatches!'
      : step === 2
      ? 'Green locks mean a shipment row will dispatch to sea!'
      : 'Drop the container to dispatch the shipment row!';

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none flex flex-col justify-between items-center py-14 px-4">
      <div className="mt-2 px-5 py-3 rounded-2xl bg-slate-950/95 border-2 border-amber-400 shadow-2xl flex items-center gap-3 max-w-sm">
        <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono-tabular text-xs font-extrabold shrink-0">
          BRIEFING {step}/3
        </div>
        <div className="text-xs sm:text-sm font-semibold text-white">{tooltipCopy}</div>
      </div>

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
