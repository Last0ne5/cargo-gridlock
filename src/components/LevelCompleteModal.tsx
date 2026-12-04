// Section 6 — Level Complete Screen (LevelCompleteModal.tsx)
import React from 'react';
import { ContainerSkinId, PortRunStats } from '../types/game';
import { CONTAINER_SKINS } from '../utils/progressionManager';
import { CargoTileSVG } from './CargoTileSVG';
import { Anchor, Map, Ship, Volume2 } from 'lucide-react';

interface LevelCompleteModalProps {
  portNumber: number;
  cargoTonnage: number;
  targetTonnage: number;
  anchorsEarned: 1 | 2 | 3;
  runStats: PortRunStats;
  consecutiveVoyages: number;
  isDailyManifest?: boolean;
  onNextPort: () => void;
  onOpenPortMap: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  portNumber,
  cargoTonnage,
  anchorsEarned,
  runStats,
  consecutiveVoyages,
  isDailyManifest = false,
  onNextPort,
  onOpenPortMap,
}) => {
  const unlockedSkinDetails = CONTAINER_SKINS.filter((s) =>
    runStats.newlyUnlockedSkins.includes(s.id as ContainerSkinId)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-emerald-500/60 rounded-2xl p-6 space-y-5 text-center shadow-2xl">
        {/* Header: Animated Ship Horn Icon + MANIFEST CLEARED! */}
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center">
            <Volume2 className="w-7 h-7 text-emerald-400 animate-bounce" />
          </div>
          <h2 className="font-display text-4xl font-bold text-white tracking-wider">
            MANIFEST CLEARED!
          </h2>

          {/* 1-3 Anchor Rating */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`p-2 rounded-xl border ${
                  idx <= anchorsEarned
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 scale-105'
                    : 'bg-slate-900 border-slate-800 text-slate-600'
                }`}
              >
                <Anchor className="w-5 h-5" />
              </div>
            ))}
          </div>
        </div>

        {/* Shipping Document Stats Block */}
        <div className="text-left p-4 rounded-xl bg-[#0D1320] border border-slate-700 font-mono-tabular text-xs space-y-1.5 shadow-inner">
          <div className="font-bold text-amber-300 tracking-wide">
            {isDailyManifest
              ? 'DAILY MANIFEST — DELIVERED ✓'
              : `PORT ${portNumber} — MANIFEST CLEARED`}
          </div>
          <div className="text-slate-600 select-none overflow-hidden whitespace-nowrap">
            ─────────────────────────────
          </div>

          <div className="flex items-center justify-between text-slate-200">
            <span>Cargo Tonnage:</span>
            <span className="font-bold text-white">
              {cargoTonnage.toLocaleString()} TONS
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Light Containers:</span>
            <span>{runStats.lightContainersLoaded}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Medium Containers:</span>
            <span>{runStats.mediumContainersLoaded}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Heavy Containers:</span>
            <span>{runStats.heavyContainersLoaded}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Gold Anchor Crates:</span>
            <span className="text-amber-300 font-bold">
              {runStats.goldAnchorCratesCleared}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Consecutive Voyages:</span>
            <span>{consecutiveVoyages}</span>
          </div>

          <div className="text-slate-600 select-none overflow-hidden whitespace-nowrap">
            ─────────────────────────────
          </div>
          <div className="flex items-center justify-between text-emerald-400 font-bold pt-0.5">
            <span>Harbor Credits Earned:</span>
            <span>+{runStats.harborCreditsEarned} HC ⚓</span>
          </div>
        </div>

        {/* Collection Strip (if any new container skins unlocked) */}
        {unlockedSkinDetails.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-left">
              <div className="w-8 h-8 shrink-0">
                <CargoTileSVG
                  colorId="AMBER"
                  ribStyle="HAZARD"
                  skinId={unlockedSkinDetails[0].id}
                />
              </div>
              <div>
                <div className="text-[10px] font-mono-tabular uppercase text-amber-300 font-bold">
                  New Fleet Cosmetic Unlocked
                </div>
                <div className="text-xs font-bold text-white">
                  {unlockedSkinDetails.map((s) => s.name).join(', ')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Primary & Secondary Action Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onNextPort}
            className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-display text-2xl font-bold tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Ship className="w-5 h-5" />
            <span>{isDailyManifest ? 'PORT AUTHORITY →' : 'NEXT PORT →'}</span>
          </button>

          {!isDailyManifest && (
            <button
              type="button"
              onClick={onOpenPortMap}
              className="w-full py-2.5 px-4 bg-transparent hover:bg-slate-800/80 border border-slate-600 text-slate-200 font-display text-lg tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Map className="w-4 h-4 text-amber-400" />
              <span>PORT MAP</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
