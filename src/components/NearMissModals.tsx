// Section 7 — Port Overloaded (GameOver / NearMissModals.tsx) & Titan Electro-Clamp Port Sponsor
import React, { useEffect, useState } from 'react';
import { AdRewardType, GridCell, NearMissAnalysis } from '../types/game';
import { CargoTileSVG } from './CargoTileSVG';
import { soundEngine } from '../utils/audioHaptics';
import { CREDIT_COSTS } from '../utils/creditManager';
import { AlertTriangle, Play, Tv, Zap } from 'lucide-react';

interface NearMissRevivalModalProps {
  analysis: NearMissAnalysis;
  grid: GridCell[][];
  creditBalance: number;
  onStartRewardAd: (rewardType: AdRewardType) => void;
  onSpendCreditsForRevival: (rewardType: 'PRECISION_FIT_SWAP' | 'CRANE_3X3_AIRLIFT') => void;
  onDeclineAndEndShift: () => void;
}

export const NearMissRevivalModal: React.FC<NearMissRevivalModalProps> = ({
  analysis,
  grid,
  creditBalance,
  onStartRewardAd,
  onSpendCreditsForRevival,
  onDeclineAndEndShift,
}) => {
  const rescuePiece = analysis.recommendedRescuePiece;
  const missingSet = new Set(analysis.missingCells.map((c) => `${c.row},${c.col}`));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-rose-500/70 rounded-2xl shadow-2xl overflow-hidden text-center">
        {/* Header: Red Warning Light Flash Animation + PORT OVERLOADED */}
        <div className="px-5 py-3.5 bg-rose-950/80 border-b border-rose-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <span className="font-display text-2xl tracking-wider text-white font-bold">
              PORT OVERLOADED
            </span>
          </div>
          <div className="px-2.5 py-0.5 rounded bg-slate-900/90 border border-amber-500/40 font-mono-tabular text-xs font-bold text-amber-300">
            ⚓ {creditBalance} HC
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            The deck is full — cargo can&apos;t be loaded. Request emergency unload?
          </p>

          {/* Near-Miss Preview: Mini 8x8 Cargo Deck + Missing Amber Sockets & Red Blocked Cells */}
          <div className="p-3 rounded-xl bg-slate-900/95 border border-amber-500/40 space-y-2.5">
            <div className="font-display text-base tracking-wider text-amber-300">
              ONE CONTAINER AWAY FROM DISPATCH!
            </div>

            <div className="flex items-center justify-center gap-4">
              {/* Mini 8x8 Deck Map */}
              <div className="w-28 h-28 p-1.5 rounded-lg bg-slate-950 border border-slate-800 grid grid-cols-8 grid-rows-8 gap-0.5 shrink-0">
                {grid.map((row, rIdx) =>
                  row.map((cell, cIdx) => {
                    const isMissingSocket = missingSet.has(`${rIdx},${cIdx}`);
                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        className={`rounded-[2px] ${
                          isMissingSocket
                            ? 'bg-amber-400 animate-pulse ring-1 ring-amber-200'
                            : cell.occupied
                            ? 'bg-rose-500/75'
                            : 'bg-slate-800/70'
                        }`}
                      />
                    );
                  })
                )}
              </div>

              {/* Perfect-Fit Container Waiting */}
              <div className="flex flex-col items-center justify-center text-center space-y-2">
                <span className="text-[11px] font-semibold text-emerald-400">
                  Your rescue shipment is ready:
                </span>
                <div
                  className="grid gap-1 p-2 rounded-lg bg-slate-950 border border-emerald-500/40"
                  style={{
                    gridTemplateColumns: `repeat(${rescuePiece.matrix[0].length}, 22px)`,
                  }}
                >
                  {rescuePiece.matrix.map((row, rIdx) =>
                    row.map((val, cIdx) => (
                      <div key={`${rIdx}-${cIdx}`} className="w-[22px] h-[22px]">
                        {val === 1 ? (
                          <CargoTileSVG
                            colorId={rescuePiece.colorId}
                            ribStyle={rescuePiece.ribStyle}
                            isTelegraphClear={true}
                          />
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300">
                  +{analysis.potentialBonusPoints.toLocaleString()} TONS
                </span>
              </div>
            </div>
          </div>

          {/* Revival Options */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onStartRewardAd('PRECISION_FIT_SWAP')}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 active:scale-[0.98] text-slate-950 font-display text-xl font-bold tracking-wider rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-lg cursor-pointer"
            >
              <Tv className="w-5 h-5 text-slate-950 shrink-0" />
              <span>WATCH RESCUE BROADCAST</span>
            </button>

            <button
              type="button"
              onClick={() => onSpendCreditsForRevival('PRECISION_FIT_SWAP')}
              className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-display text-lg font-bold tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <span>⚓ EMERGENCY UNLOAD — {CREDIT_COSTS.PERFECT_FIT_PIECE} HC</span>
            </button>

            <button
              type="button"
              onClick={onDeclineAndEndShift}
              className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-xs rounded-xl border border-slate-700 cursor-pointer transition-colors"
            >
              ABANDON PORT · Return to Port Authority
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SimulatedRewardAdModalProps {
  rewardType: AdRewardType;
  isInterstitial?: boolean;
  onCompleteAd: () => void;
  onCancelAd: () => void;
}

export const SimulatedRewardAdModal: React.FC<SimulatedRewardAdModalProps> = ({
  isInterstitial = false,
  onCompleteAd,
  onCancelAd,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(isInterstitial ? 3.5 : 5.0);
  const [clampPulses, setClampPulses] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 0.1) {
          clearInterval(interval);
          return 0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const handleInteractiveBoost = () => {
    soundEngine.playSnapLock(3);
    setClampPulses((p) => p + 1);
    setSecondsLeft((prev) => Math.max(0, Number((prev - 0.7).toFixed(1))));
  };

  const isCompleted = secondsLeft <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-md bg-[#0F172A] border-2 border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
          <span className="font-display text-sm tracking-wider text-amber-400">
            TITAN ELECTRO-CLAMP — PORT SPONSOR
          </span>
          <span className="font-mono-tabular font-bold text-slate-200">
            {isCompleted ? (
              <span className="text-emerald-400">DISPATCH READY</span>
            ) : (
              <span>{secondsLeft.toFixed(1)}s</span>
            )}
          </span>
        </div>

        {/* Pure SVG Interactive Cargo Crane Playable Imagery */}
        <div className="relative h-56 w-full bg-gradient-to-b from-[#091326] via-[#13233F] to-[#0A101D] overflow-hidden flex flex-col items-center justify-center">
          <svg
            viewBox="0 0 360 170"
            className={`w-full h-full transition-transform duration-150 ${
              clampPulses % 2 === 1 ? 'scale-105' : 'scale-100'
            }`}
          >
            {/* Gantry Beam */}
            <rect x="0" y="16" width="360" height="12" fill="#1E293B" stroke="#475569" />
            {/* Crane Trolley & Hoist Cables */}
            <rect x="145" y="24" width="70" height="14" rx="2" fill="#F59E0B" />
            <line x1="165" y1="38" x2="165" y2="82" stroke="#94A3B8" strokeWidth="2.5" />
            <line x1="195" y1="38" x2="195" y2="82" stroke="#94A3B8" strokeWidth="2.5" />
            {/* Electromagnetic Clamp Spreader */}
            <rect
              x="130"
              y="82"
              width="100"
              height="14"
              rx="3"
              fill="#D97706"
              stroke="#FDE047"
              strokeWidth="2"
            />
            {/* Glowing Magnetic Arc */}
            <rect
              x="140"
              y="98"
              width="80"
              height="44"
              rx="4"
              fill="#0284C7"
              stroke="#38BDF8"
              strokeWidth="2.5"
            />
            <text
              x="180"
              y="125"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Bebas Neue, Oswald, sans-serif"
              fontSize="18"
              letterSpacing="2"
            >
              TITAN 80-TON CLAMP
            </text>
          </svg>

          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 font-display text-lg text-white tracking-wider">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>TITAN ELECTRO-CLAMP — PORT SPONSOR</span>
            </div>
            <button
              type="button"
              onClick={handleInteractiveBoost}
              className="px-3 py-1.5 bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 rounded-lg text-xs font-bold text-amber-300 shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              Energize Winch
            </button>
          </div>
        </div>

        <div className="p-4 flex items-center gap-2.5">
          <button
            type="button"
            disabled={!isCompleted}
            onClick={() => {
              soundEngine.playAdRewardUnlock();
              onCompleteAd();
            }}
            className={`flex-1 py-3 px-4 rounded-xl font-display text-lg tracking-wider flex items-center justify-center gap-2 transition-all ${
              isCompleted
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {isCompleted
                ? isInterstitial
                  ? 'SAIL TO NEXT PORT'
                  : 'UNLOAD & RESUME PORT'
                : `BROADCASTING ${secondsLeft.toFixed(1)}s...`}
            </span>
          </button>

          {!isCompleted && !isInterstitial && (
            <button
              type="button"
              onClick={onCancelAd}
              className="px-3 py-3 text-xs text-slate-400 hover:text-white rounded-xl border border-slate-800 cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
