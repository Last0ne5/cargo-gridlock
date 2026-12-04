// Section 3 — Visual Port Map (PortMapScreen.tsx)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getTargetScoreForLevel } from '../utils/difficultyConfig';
import { getManifestLevelSpec } from '../utils/nearMissDirector';
import { PlayerProgression } from '../utils/progressionManager';
import { Anchor, Check, Flag, Lock, Ship } from 'lucide-react';

interface PortZoneSpec {
  id: string;
  name: string;
  subtitle: string;
  range: [number, number];
  waterBg: string;
  dockStyle: string;
  accentColor: string;
}

const PORT_ZONES: PortZoneSpec[] = [
  {
    id: 'INLAND_CANAL',
    name: 'INLAND CANAL',
    subtitle: 'Ports 1–10 · Muddy River Channel & Timber Berths',
    range: [1, 10],
    waterBg: 'from-[#2A1F18] via-[#231B16] to-[#1A1615]',
    dockStyle: 'border-amber-800/70 bg-[#2C2018]',
    accentColor: '#D97706',
  },
  {
    id: 'COASTAL_HARBOR',
    name: 'COASTAL HARBOR',
    subtitle: 'Ports 11–30 · Grey-Blue Breakwater & Concrete Cranes',
    range: [11, 30],
    waterBg: 'from-[#172836] via-[#132230] to-[#0F1B28]',
    dockStyle: 'border-slate-600/80 bg-[#1B2838]',
    accentColor: '#38BDF8',
  },
  {
    id: 'DEEP_WATER_TERMINAL',
    name: 'DEEP WATER TERMINAL',
    subtitle: 'Ports 31–60 · Dark Ocean & Heavy Steel Gantry Cranes',
    range: [31, 60],
    waterBg: 'from-[#0D1A2D] via-[#0B1526] to-[#08101E]',
    dockStyle: 'border-cyan-700/70 bg-[#122036]',
    accentColor: '#06B6D4',
  },
  {
    id: 'INTERNATIONAL_HUB',
    name: 'INTERNATIONAL SHIPPING HUB',
    subtitle: 'Ports 61–100 · High-Voltage Mega Berths & Automated Cranes',
    range: [61, 100],
    waterBg: 'from-[#13162F] via-[#0F1226] to-[#0A0D1D]',
    dockStyle: 'border-indigo-500/60 bg-[#171B36]',
    accentColor: '#A78BFA',
  },
  {
    id: 'ADMIRALS_PASSAGE',
    name: "ADMIRAL'S PASSAGE",
    subtitle: 'Ports 101+ · Open Golden Horizon & Flagship Fleet Lanes',
    range: [101, 120],
    waterBg: 'from-[#291D0B] via-[#1E160A] to-[#120E08]',
    dockStyle: 'border-amber-400/70 bg-[#261C0E]',
    accentColor: '#FACC15',
  },
];

interface PortMapScreenProps {
  progression: PlayerProgression;
  harborCredits: number;
  initialPortNumber: number;
  onSelectAndLoadPort: (portIndex: number) => void;
  onBackToPortAuthority: () => void;
}

export const PortMapScreen: React.FC<PortMapScreenProps> = ({
  progression,
  harborCredits,
  initialPortNumber,
  onSelectAndLoadPort,
  onBackToPortAuthority,
}) => {
  const highestCompletedPort = useMemo(() => {
    if (progression.completedLevels.length === 0) return 0;
    return Math.max(...progression.completedLevels);
  }, [progression.completedLevels]);

  const frontierPortNumber = Math.max(1, highestCompletedPort + 1);
  const [selectedPortNumber, setSelectedPortNumber] = useState<number>(() =>
    Math.min(frontierPortNumber, Math.max(1, initialPortNumber))
  );

  const currentPortRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setTimeout(() => {
      currentPortRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
  }, []);

  const totalVisiblePorts = Math.max(105, frontierPortNumber + 10);
  const selectedLevelSpec = useMemo(
    () => getManifestLevelSpec(selectedPortNumber - 1),
    [selectedPortNumber]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0A101D] flex flex-col justify-between select-none">
      {/* Top Navigation Strip */}
      <header className="relative z-20 w-full max-w-md mx-auto px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToPortAuthority}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-display tracking-wider text-slate-200 hover:text-white cursor-pointer"
        >
          PORT AUTHORITY ←
        </button>

        <div className="text-center">
          <div className="font-display text-xl text-white tracking-wider">
            COASTAL PORT CHART
          </div>
          <div className="text-[10px] font-mono-tabular text-emerald-400">
            {progression.completedLevels.length} PORTS CLEARED
          </div>
        </div>

        <div className="px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-500/40 font-mono-tabular text-xs font-bold text-amber-300 flex items-center gap-1">
          <span>⚓</span>
          <span>{harborCredits} HC</span>
        </div>
      </header>

      {/* Vertically Scrolling Coastline Map with Zones & Numbered Port Docks */}
      <main className="relative flex-1 overflow-y-auto px-4 py-4 space-y-6 max-w-md mx-auto w-full">
        {PORT_ZONES.map((zone) => {
          const startPort = zone.range[0];
          const endPort =
            zone.id === 'ADMIRALS_PASSAGE'
              ? Math.max(zone.range[1], totalVisiblePorts)
              : zone.range[1];
          const portsInZone: number[] = [];
          for (let p = startPort; p <= endPort; p++) {
            portsInZone.push(p);
          }

          return (
            <section
              key={zone.id}
              className={`relative rounded-2xl border border-slate-800 bg-gradient-to-b ${zone.waterBg} p-4 shadow-xl overflow-hidden`}
            >
              {/* Decorative Gantry Crane / Coastline Silhouette in Zone Header */}
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div>
                  <div
                    className="font-display text-2xl font-bold tracking-wider"
                    style={{ color: zone.accentColor }}
                  >
                    {zone.name}
                  </div>
                  <div className="text-[11px] text-slate-300">{zone.subtitle}</div>
                </div>

                {/* Mini Crane Silhouette SVG */}
                <svg
                  viewBox="0 0 64 40"
                  className="w-12 h-8 opacity-40 shrink-0"
                  fill="none"
                  stroke={zone.accentColor}
                  strokeWidth="2"
                >
                  <path d="M8 38 L16 8 L24 38 M12 24 L20 24 M16 8 L58 8 L44 18 L16 18" />
                  <line x1="48" y1="8" x2="48" y2="28" />
                  <rect x="43" y="28" width="10" height="6" />
                </svg>
              </div>

              {/* Coastline Berth Nodes Grid */}
              <div className="relative z-10 grid grid-cols-2 gap-3">
                {portsInZone.map((portNum) => {
                  const isCompleted = progression.completedLevels.includes(portNum);
                  const isCurrentFrontier = portNum === frontierPortNumber;
                  const isUnlocked = isCompleted || isCurrentFrontier;
                  const isSelected = portNum === selectedPortNumber;
                  const anchorsEarned = progression.portAnchors[portNum] || (isCompleted ? 1 : 0);
                  const targetTons = getTargetScoreForLevel(portNum);

                  return (
                    <button
                      key={portNum}
                      ref={isCurrentFrontier ? currentPortRef : undefined}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (isUnlocked) {
                          setSelectedPortNumber(portNum);
                        }
                      }}
                      className={`relative p-3 rounded-xl border-2 text-left transition-all flex flex-col justify-between min-h-[92px] ${
                        isCurrentFrontier
                          ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.28)] cursor-pointer'
                          : isCompleted
                          ? isSelected
                            ? 'bg-emerald-950/80 border-amber-300 cursor-pointer scale-[1.02]'
                            : 'bg-emerald-950/55 border-emerald-500/60 hover:border-emerald-400 cursor-pointer'
                          : 'bg-slate-950/60 border-slate-800/80 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {/* Top Row: Berth Number + Status Icon */}
                      <div className="flex items-center justify-between w-full">
                        <span className="font-display text-lg tracking-wider text-white">
                          PORT {portNum}
                        </span>

                        {isCurrentFrontier ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-display text-[11px] font-bold tracking-wider animate-pulse">
                            BOARD NOW
                          </span>
                        ) : isCompleted ? (
                          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">
                            <Flag className="w-3 h-3 fill-emerald-400 text-emerald-400" />
                            <Check className="w-3 h-3" />
                          </div>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </div>

                      {/* Middle Row: Target Tonnage */}
                      <div className="text-[10px] font-mono-tabular text-slate-300 my-1">
                        Target: {targetTons.toLocaleString()} TONS
                      </div>

                      {/* Bottom Row: 1-3 Anchor Rating OR Animated Gold Ship */}
                      <div className="flex items-center justify-between w-full pt-1 border-t border-white/10">
                        {isCompleted ? (
                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((aIdx) => (
                              <Anchor
                                key={aIdx}
                                className={`w-3.5 h-3.5 ${
                                  aIdx <= anchorsEarned
                                    ? 'text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        ) : isCurrentFrontier ? (
                          <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
                            <Ship className="w-4 h-4 text-amber-400 animate-bounce" />
                            <span className="text-[11px]">Gold Vessel Berthed</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500">Berth Locked</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      {/* Bottom Selected Port Dock Bar & LOAD CARGO Button */}
      <footer className="relative z-20 w-full max-w-md mx-auto p-4 bg-slate-950/95 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div>
            <span className="font-display text-lg text-amber-400 tracking-wider">
              PORT {selectedPortNumber}
            </span>
            <span className="text-slate-400 ml-2 text-[11px]">
              {selectedLevelSpec.portName.split('//')[1]?.trim() || 'HARBOR BERTH'}
            </span>
          </div>
          <span className="font-mono-tabular font-bold text-emerald-400">
            TARGET: {selectedLevelSpec.targetScore.toLocaleString()} TONS
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectAndLoadPort(selectedPortNumber - 1)}
          className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.98] text-slate-950 font-display text-2xl font-bold tracking-wider rounded-xl shadow-xl flex items-center justify-center gap-2.5 cursor-pointer transition-all"
        >
          <Ship className="w-5 h-5" />
          <span>LOAD CARGO — PORT {selectedPortNumber}</span>
        </button>
      </footer>
    </div>
  );
};
