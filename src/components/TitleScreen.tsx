// Section 2 — Title Screen (Pure CSS/SVG Layered Dusk Port Scene + 60s Ship Crossing)
import React from 'react';
import { CaptainRankTier } from '../utils/progressionManager';
import {
  Anchor,
  Box,
  ClipboardList,
  Compass,
  HelpCircle,
  Ship,
  Volume2,
  Warehouse,
} from 'lucide-react';

interface TitleScreenProps {
  rankTier: CaptainRankTier;
  harborCredits: number;
  bestTonnage: number;
  dailyCompletedToday: boolean;
  masteredShapesCount: number;
  onSetSail: () => void;
  onOpenWaters: () => void;
  onOpenDailyManifest: () => void;
  onOpenCargoManifest: () => void;
  onOpenSupplyDepot: () => void;
  onOpenBridgeControls: () => void;
  onOpenScoringGuide: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  rankTier,
  harborCredits,
  bestTonnage,
  dailyCompletedToday,
  masteredShapesCount,
  onSetSail,
  onOpenWaters,
  onOpenDailyManifest,
  onOpenCargoManifest,
  onOpenSupplyDepot,
  onOpenBridgeControls,
  onOpenScoringGuide,
}) => {
  return (
    <main className="relative w-screen h-screen overflow-hidden flex flex-col items-center justify-between px-5 py-4 select-none bg-gradient-to-b from-[#070D19] via-[#0F1B33] to-[#271B18]">
      {/* Pure CSS/SVG Layered Dusk Port Horizon & Silhouetted Container Cranes (No Photograph) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #060B16 0%, #0D182E 52%, #1E2538 72%, #5A311B 88%, #07101E 89%, #050B14 100%)',
        }}
      />

      {/* Horizon Amber Glow */}
      <div
        className="absolute inset-x-0 bottom-[11%] h-28 pointer-events-none opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, rgba(245, 158, 11, 0.48), rgba(234, 88, 12, 0.18) 55%, transparent 80%)',
        }}
      />

      {/* Silhouetted Container Gantry Cranes & Terminal Skyline SVG */}
      <svg
        viewBox="0 0 800 220"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-[11%] w-full h-44 pointer-events-none"
      >
        {/* Distant Port Cranes Left */}
        <g fill="#070D19" stroke="#070D19" strokeWidth="2">
          {/* Crane 1 */}
          <polygon points="45,220 65,75 85,220 78,220 65,98 52,220" />
          <rect x="20" y="92" width="135" height="6" />
          <line x1="65" y1="75" x2="145" y2="92" strokeWidth="2" />
          <line x1="65" y1="75" x2="25" y2="92" strokeWidth="2" />
          <line x1="125" y1="98" x2="125" y2="155" strokeWidth="1.5" />
          <rect x="116" y="155" width="18" height="10" />

          {/* Stacked Terminal Containers Silhouette */}
          <rect x="150" y="188" width="42" height="32" />
          <rect x="195" y="196" width="38" height="24" />
          <rect x="610" y="185" width="48" height="35" />
          <rect x="662" y="194" width="44" height="26" />

          {/* Crane 2 Right */}
          <polygon points="695,220 718,62 742,220 734,220 718,86 703,220" />
          <rect x="595" y="82" width="165" height="7" />
          <line x1="718" y1="62" x2="605" y2="82" strokeWidth="2" />
          <line x1="718" y1="62" x2="755" y2="82" strokeWidth="2" />
          <line x1="635" y1="89" x2="635" y2="148" strokeWidth="1.5" />
          <rect x="625" y="148" width="20" height="11" />
        </g>

        {/* Beacon Warning Lights on Crane Tops */}
        <circle cx="65" cy="73" r="2.5" fill="#EF4444" />
        <circle cx="718" cy="60" r="2.5" fill="#EF4444" />
      </svg>

      {/* Ambient 60-Second Looping Cargo Ship Silhouette Moving Left-to-Right Behind UI */}
      <div className="absolute inset-x-0 bottom-[10.5%] h-14 pointer-events-none overflow-hidden z-0">
        <div className="animate-ship-crossing w-56 h-14">
          <svg viewBox="0 0 240 52" className="w-full h-full">
            {/* Hull */}
            <polygon points="10,34 225,34 212,48 24,48" fill="#050912" />
            {/* Bridge Superstructure */}
            <rect x="28" y="14" width="22" height="20" fill="#050912" />
            <rect x="32" y="8" width="12" height="6" fill="#050912" />
            {/* Container Stacks on Deck */}
            <rect x="58" y="20" width="26" height="14" fill="#091224" />
            <rect x="88" y="17" width="26" height="17" fill="#091224" />
            <rect x="118" y="21" width="26" height="13" fill="#091224" />
            <rect x="148" y="18" width="26" height="16" fill="#091224" />
            <rect x="178" y="23" width="24" height="11" fill="#091224" />
            {/* Warm Bridge Navigation Lights */}
            <circle cx="38" cy="18" r="1.6" fill="#FBBF24" />
            <circle cx="215" cy="32" r="1.4" fill="#34D399" />
          </svg>
        </div>
      </div>

      {/* Dark Water Forefront with Subtle Ripples */}
      <div className="absolute inset-x-0 bottom-0 h-[11%] bg-gradient-to-b from-[#071120] to-[#030710] border-t border-amber-500/20 pointer-events-none" />

      {/* TOP HUD STRIP: Captain's Rank Badge (left) & Harbor Credits Balance (right) */}
      <header className="relative z-10 w-full max-w-sm flex items-center justify-between">
        <button
          type="button"
          onClick={onOpenCargoManifest}
          className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/90 hover:border-amber-400/70 flex items-center gap-2 text-xs font-bold text-white shadow-lg cursor-pointer transition-all"
        >
          <span style={{ color: rankTier.badgeColor }} className="text-sm">
            {rankTier.anchorDisplay}
            {rankTier.hasCrown ? ' 👑' : ''}
          </span>
          <span className="font-display text-base tracking-wider">
            {rankTier.title.toUpperCase()}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSupplyDepot}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/50 hover:bg-slate-800 flex items-center gap-1.5 font-mono-tabular text-xs font-extrabold text-amber-300 shadow-lg cursor-pointer"
          >
            <span>⚓</span>
            <span>{harborCredits.toLocaleString()} HC</span>
          </button>

          <button
            type="button"
            onClick={onOpenScoringGuide}
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/90 text-amber-300 hover:text-white cursor-pointer"
            aria-label="Tonnage & Port Targets Guide"
            title="Tonnage & Port Targets"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* CENTER LOGO & NAVIGATION MENU */}
      <div className="relative z-10 w-full max-w-sm flex flex-col items-center text-center space-y-5 my-auto">
        {/* Industrial Stencil Logo: CARGO in Steel White, GRIDLOCK in Rusted Orange */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 border border-amber-500/30 text-[11px] font-mono-tabular text-amber-300">
            <Anchor className="w-3.5 h-3.5 text-amber-400" />
            <span>PEAK TONNAGE: {bestTonnage.toLocaleString()} TONS</span>
          </div>

          <h1 className="font-display text-6xl sm:text-7xl font-bold tracking-wider leading-none drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
            <span className="text-white">CARGO </span>
            <span className="text-[#EA580C]">GRIDLOCK</span>
          </h1>

          <p className="text-xs sm:text-sm font-semibold text-amber-200/90 tracking-wide">
            Load Smart. Ship Fast. Rule the Port.
          </p>
        </div>

        {/* Primary & Secondary Voyage Buttons */}
        <div className="w-full space-y-2.5">
          {/* Primary: SET SAIL (green, large, ship horn icon) -> Visual Port Map / Level Campaign */}
          <button
            type="button"
            onClick={onSetSail}
            className="w-full py-4 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.98] text-slate-950 font-display text-3xl font-bold tracking-widest rounded-2xl shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all flex items-center justify-center gap-3 cursor-pointer"
          >
            <Volume2 className="w-6 h-6 fill-slate-950" />
            <span>SET SAIL</span>
          </button>

          {/* Secondary: OPEN WATERS -> Classic Endless */}
          <button
            type="button"
            onClick={onOpenWaters}
            className="w-full py-3 px-4 bg-[#142238]/95 hover:bg-[#1B2D48] active:scale-[0.98] border-2 border-cyan-400/60 text-cyan-200 font-display text-xl font-bold tracking-wider rounded-xl shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Ship className="w-5 h-5 text-cyan-400" />
            <span>OPEN WATERS</span>
          </button>

          {/* DAILY MANIFEST -> Daily Challenge (pulsing amber dot if not completed today) */}
          <button
            type="button"
            onClick={onOpenDailyManifest}
            className="relative w-full py-3 px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-400/60 text-white font-display text-lg tracking-wider flex items-center justify-between cursor-pointer transition-all"
          >
            <div className="flex items-center gap-2.5">
              <ClipboardList className="w-5 h-5 text-amber-400" />
              <span>DAILY MANIFEST</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs font-bold text-amber-300">
                {dailyCompletedToday ? 'DELIVERED ✓' : '+50 HC ⚓'}
              </span>
              {!dailyCompletedToday && (
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              )}
            </div>
          </button>
        </div>

        {/* 3 Terminal Command Buttons: CARGO MANIFEST, HARBOR SUPPLY DEPOT, BRIDGE CONTROLS */}
        <div className="w-full grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenCargoManifest}
            className="py-2.5 px-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all"
          >
            <Box className="w-4 h-4 text-amber-400" />
            <span className="font-display text-xs tracking-wider text-slate-100">
              CARGO MANIFEST
            </span>
            <span className="text-[10px] font-mono-tabular text-emerald-400">
              {masteredShapesCount}/19
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSupplyDepot}
            className="py-2.5 px-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all"
          >
            <Warehouse className="w-4 h-4 text-cyan-400" />
            <span className="font-display text-xs tracking-wider text-slate-100">
              HARBOR SUPPLY DEPOT
            </span>
            <span className="text-[10px] font-mono-tabular text-amber-300">
              ⚓ {harborCredits} HC
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBridgeControls}
            className="py-2.5 px-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all"
          >
            <Compass className="w-4 h-4 text-slate-300" />
            <span className="font-display text-xs tracking-wider text-slate-100">
              BRIDGE CONTROLS
            </span>
            <span className="text-[10px] text-slate-400">Audio &amp; Deck</span>
          </button>
        </div>
      </div>

      {/* Footer Port Status */}
      <div className="relative z-10 text-[11px] text-slate-300/90 tracking-wide">
        Load containers onto the steel deck · Dispatch full rows to sea
      </div>
    </main>
  );
};
