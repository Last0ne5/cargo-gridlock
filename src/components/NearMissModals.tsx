import React, { useEffect, useState } from 'react';
import { AdRewardType, NearMissAnalysis } from '../types/game';
import { CargoTileSVG } from './CargoTileSVG';
import { soundEngine } from '../utils/audioHaptics';
import { CREDIT_COSTS } from '../utils/creditManager';
import { Coins, Play, Tv, Wrench, Zap } from 'lucide-react';

interface NearMissRevivalModalProps {
  analysis: NearMissAnalysis;
  creditBalance: number;
  onStartRewardAd: (rewardType: AdRewardType) => void;
  onSpendCreditsForRevival: (rewardType: 'PRECISION_FIT_SWAP' | 'CRANE_3X3_AIRLIFT') => void;
  onDeclineAndEndShift: () => void;
}

export const NearMissRevivalModal: React.FC<NearMissRevivalModalProps> = ({
  analysis,
  creditBalance,
  onStartRewardAd,
  onSpendCreditsForRevival,
  onDeclineAndEndShift,
}) => {
  const rescuePiece = analysis.recommendedRescuePiece;
  const gapCount = analysis.gapSize || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-sm bg-[#141C2B] border border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden text-center">
        {/* Top Banner */}
        <div className="px-5 py-3 bg-amber-500/15 border-b border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-display text-xs tracking-wider text-amber-300 font-semibold">
              {gapCount} {gapCount === 1 ? 'SOCKET' : 'SOCKETS'} AWAY FROM A CLEAR!
            </span>
          </div>
          <div className="px-2 py-0.5 rounded bg-slate-900/90 border border-amber-500/40 font-mono-tabular text-xs font-bold text-amber-300 flex items-center gap-1">
            <Coins className="w-3 h-3 text-amber-400" />
            <span>{creditBalance}</span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Big Punchy Percentage */}
          <div>
            <h2 className="font-display text-4xl font-bold tracking-tight text-white">
              SO CLOSE!{' '}
              <span className="text-amber-400 font-mono-tabular">
                {Math.round(analysis.completionPercent)}%
              </span>
            </h2>

            <div className="mt-3 h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-amber-300 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(99, analysis.completionPercent)}%` }}
              />
            </div>
          </div>

          {/* Clean Visual Preview of the Rescue Piece */}
          <div className="py-4 px-5 bg-slate-900/90 border border-emerald-500/30 rounded-xl flex flex-col items-center justify-center">
            <span className="text-xs font-semibold text-emerald-400 mb-3">
              Perfect-Fit Piece Ready (+{analysis.potentialBonusPoints.toLocaleString()} PTS)
            </span>
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${rescuePiece.matrix[0].length}, 28px)`,
              }}
            >
              {rescuePiece.matrix.map((row, rIdx) =>
                row.map((val, cIdx) => (
                  <div key={`${rIdx}-${cIdx}`} className="w-[28px] h-[28px]">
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
          </div>

          {/* Revival Action Buttons: Spend Credits OR Watch 5s Ad */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-5 gap-2">
              <button
                onClick={() => onStartRewardAd('PRECISION_FIT_SWAP')}
                className="col-span-3 py-3.5 px-3 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Tv className="w-4 h-4 text-slate-950 shrink-0" />
                <span className="text-xs whitespace-nowrap">Perfect Piece (Ad)</span>
              </button>

              <button
                onClick={() => onSpendCreditsForRevival('PRECISION_FIT_SWAP')}
                className="col-span-2 py-3.5 px-2 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Coins className="w-4 h-4 shrink-0" />
                <span className="text-xs font-mono-tabular">
                  {CREDIT_COSTS.PERFECT_FIT_PIECE} Cr
                </span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              <button
                onClick={() => onStartRewardAd('CRANE_3X3_AIRLIFT')}
                className="col-span-3 py-3 px-3 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-slate-100 font-semibold rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs whitespace-nowrap">Clear 3×3 (Ad)</span>
              </button>

              <button
                onClick={() => onSpendCreditsForRevival('CRANE_3X3_AIRLIFT')}
                className="col-span-2 py-3 px-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-amber-300 font-semibold rounded-xl border border-amber-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-mono-tabular">
                  {CREDIT_COSTS.CLEAR_3X3_CENTER} Cr
                </span>
              </button>
            </div>
          </div>

          <button
            onClick={onDeclineAndEndShift}
            className="text-xs text-slate-400 hover:text-white py-1 px-3 cursor-pointer"
          >
            No Thanks, End Game
          </button>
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
  const [imgFailed, setImgFailed] = useState<boolean>(false);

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
      <div className="w-full max-w-md bg-[#0F172A] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
          <span className="font-semibold text-amber-400">
            {isInterstitial ? 'HARBOR TRANSIT BREAK' : 'SPONSORED'}
          </span>
          <span className="font-mono-tabular font-bold text-slate-200">
            {isCompleted ? (
              <span className="text-emerald-400">
                {isInterstitial ? 'READY' : 'REWARD READY'}
              </span>
            ) : (
              <span>{secondsLeft.toFixed(1)}s</span>
            )}
          </span>
        </div>

        <div className="relative h-56 w-full bg-slate-950 overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/titan_magnetics_sponsor_ad_1795029093634.jpg"
              alt="Titan Magnetics heavy electromagnetic crane clamp"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover transition-transform duration-200 ${
                clampPulses % 2 === 1 ? 'scale-105' : 'scale-100'
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 p-6 text-center">
              <Zap className="w-10 h-10 text-amber-400 mb-2" />
              <div className="font-display text-lg text-white">TITAN MAGNETICS</div>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />

          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
            <div className="font-display text-lg font-bold text-white">
              TITAN ELECTRO-CLAMP
            </div>
            <button
              onClick={handleInteractiveBoost}
              className="px-3 py-1.5 bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/50 rounded-lg text-xs font-semibold text-amber-300 shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              Tap to Speed Up
            </button>
          </div>
        </div>

        <div className="p-4 flex items-center gap-2.5">
          <button
            disabled={!isCompleted}
            onClick={() => {
              soundEngine.playAdRewardUnlock();
              onCompleteAd();
            }}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              isCompleted
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {isCompleted
                ? isInterstitial
                  ? 'Continue to Next Level'
                  : 'Claim Reward & Continue'
                : `Wait ${secondsLeft.toFixed(1)}s...`}
            </span>
          </button>

          {!isCompleted && !isInterstitial && (
            <button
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
