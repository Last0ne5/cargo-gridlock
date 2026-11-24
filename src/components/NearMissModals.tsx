import React, { useEffect, useState } from 'react';
import { AdRewardType, NearMissAnalysis } from '../types/game';
import { CargoTileSVG } from './CargoTileSVG';
import { soundEngine } from '../utils/audioHaptics';
import { Play, Tv, Wrench, Zap } from 'lucide-react';

interface NearMissRevivalModalProps {
  analysis: NearMissAnalysis;
  onStartRewardAd: (rewardType: AdRewardType) => void;
  onDeclineAndEndShift: () => void;
}

export const NearMissRevivalModal: React.FC<NearMissRevivalModalProps> = ({
  analysis,
  onStartRewardAd,
  onDeclineAndEndShift,
}) => {
  const rescuePiece = analysis.recommendedRescuePiece;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-lg bg-[#141C2B] border border-amber-500/50 rounded-xl shadow-2xl overflow-hidden">
        {/* Top Hazard Alert Bar */}
        <div className="px-6 py-3.5 bg-amber-500/15 border-b border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Zap className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="font-display text-base tracking-wider text-amber-300 font-semibold">
              CARGO HOLD CAPACITY ALERT
            </span>
          </div>
          <span className="font-mono-tabular text-xs text-amber-300/90">
            1 SOCKET SHORT
          </span>
        </div>

        <div className="p-6 space-y-5">
          {/* Headline & Progress Bar */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {analysis.headline}
              </h2>
              <span className="font-mono-tabular text-lg font-bold text-amber-400">
                {analysis.completionPercent}%
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {analysis.subheadline}
            </p>

            {/* High-tension progress bar frozen right at the finish line */}
            <div className="mt-3 h-3 w-full bg-slate-900 rounded-md overflow-hidden border border-slate-700 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-amber-300 rounded-sm transition-all duration-300"
                style={{ width: `${Math.min(99, analysis.completionPercent)}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
              <span>Current Lock State</span>
              <span className="text-amber-300">
                Missing {Number((100 - analysis.completionPercent).toFixed(1))}% to Hoist
              </span>
            </div>
          </div>

          {/* Cavity Diagnosis + Exact Rescue Piece Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 bg-slate-900/90 border border-slate-800 rounded-lg items-center">
            <div className="sm:col-span-8 space-y-1.5">
              <div className="text-xs font-semibold text-amber-400">
                Deck Clearance Report
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {analysis.cavityDiagnosis}
              </p>
              <div className="pt-1 text-xs text-emerald-400 font-mono-tabular">
                Waiting Payoff: +{analysis.potentialBonusPoints.toLocaleString()} PTS ·{' '}
                {analysis.potentialComboLines} Full Line{analysis.potentialComboLines > 1 ? 's' : ''}
              </div>
            </div>

            {/* Visual preview of the exact rescue piece */}
            <div className="sm:col-span-4 flex flex-col items-center justify-center p-2.5 bg-slate-950/80 border border-emerald-500/30 rounded-lg">
              <span className="text-[11px] text-emerald-300 font-medium mb-2">
                Custom-Fit Rescue
              </span>
              <div
                className="grid gap-1"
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
              <span className="mt-1.5 text-[11px] text-slate-400 font-mono-tabular">
                {rescuePiece.name}
              </span>
            </div>
          </div>

          {/* Reward Ad Rescue Options */}
          <div className="space-y-2.5">
            <button
              onClick={() => onStartRewardAd('PRECISION_FIT_SWAP')}
              className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-semibold rounded-lg transition-all flex items-center justify-between shadow-lg cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Tv className="w-5 h-5 text-slate-950 shrink-0" />
                <div className="text-left">
                  <div className="text-sm font-bold whitespace-nowrap">
                    Watch 5s Sponsor Spot → Custom-Fit Swap
                  </div>
                  <div className="text-xs text-slate-900/80">
                    Replaces blocked module with {rescuePiece.name} for instant clear
                  </div>
                </div>
              </div>
              <span className="font-mono-tabular text-xs font-bold bg-slate-950/15 px-2.5 py-1 rounded">
                5s AD
              </span>
            </button>

            <button
              onClick={() => onStartRewardAd('CRANE_3X3_AIRLIFT')}
              className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 active:scale-[0.99] text-slate-100 font-medium rounded-lg border border-slate-700 transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Wrench className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="text-left">
                  <div className="text-sm font-semibold whitespace-nowrap">
                    Watch 5s Sponsor Spot → 3×3 Crane Airlift
                  </div>
                  <div className="text-xs text-slate-400">
                    Hoists away center 3×3 deck cluster so your current piece fits
                  </div>
                </div>
              </div>
              <span className="font-mono-tabular text-xs text-cyan-300">
                5s AD
              </span>
            </button>
          </div>

          {/* Quiet Forfeit Option */}
          <div className="pt-1 flex items-center justify-between border-t border-slate-800/80">
            <span className="text-xs text-slate-500">
              Emergency Port Dispatch Available
            </span>
            <button
              onClick={onDeclineAndEndShift}
              className="text-xs text-slate-400 hover:text-white underline underline-offset-4 py-1 px-2 cursor-pointer whitespace-nowrap"
            >
              End Shift &amp; Forfeit Combo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SimulatedRewardAdModalProps {
  rewardType: AdRewardType;
  onCompleteAd: () => void;
  onCancelAd: () => void;
}

export const SimulatedRewardAdModal: React.FC<SimulatedRewardAdModalProps> = ({
  rewardType,
  onCompleteAd,
  onCancelAd,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(5.0);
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

  const rewardLabel =
    rewardType === 'PRECISION_FIT_SWAP'
      ? 'Custom-Fit Module + Priority Dispatch'
      : rewardType === 'CRANE_3X3_AIRLIFT'
      ? '3×3 Magnetic Crane Airlift'
      : '+2 Precision Rotate Boosters';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-lg bg-[#0F172A] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Top Sponsor Bar */}
        <div className="px-5 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-semibold text-amber-400">SPONSORED PLAYABLE</span>
            <span aria-hidden="true">·</span>
            <span>Titan Magnetics GmbH</span>
          </div>
          <div className="font-mono-tabular text-xs font-bold text-slate-200">
            {isCompleted ? (
              <span className="text-emerald-400">REWARD UNLOCKED</span>
            ) : (
              <span>Reward in {secondsLeft.toFixed(1)}s</span>
            )}
          </div>
        </div>

        {/* Visual Showcase */}
        <div className="relative h-56 w-full bg-slate-950 overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/titan_magnetics_sponsor_ad_1795029093634.jpg"
              alt="Titan Magnetics heavy electromagnetic crane clamp hoisting a titanium crate"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover transition-transform duration-200 ${
                clampPulses % 2 === 1 ? 'scale-105' : 'scale-100'
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 p-6 text-center">
              <Zap className="w-10 h-10 text-amber-400 mb-2" />
              <div className="font-display text-lg text-white">TITAN MAGNETICS // 5000KG CLAMP</div>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

          {/* Interactive Playable Ad Micro-Mechanic */}
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-4">
            <div>
              <div className="font-display text-xl font-bold text-white tracking-tight">
                TITAN ELECTRO-CLAMP MK-IV
              </div>
              <p className="text-xs text-slate-300">
                Zero-slip magnetic cargo coupling. Tap clamp to test torque &amp; speed up timer!
              </p>
            </div>
            <button
              onClick={handleInteractiveBoost}
              className="px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 rounded-lg text-xs font-semibold text-amber-300 shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              Pulse Magnet ({clampPulses})
            </button>
          </div>
        </div>

        {/* Reward Status & CTA */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-300 bg-slate-900/90 px-4 py-2.5 rounded-lg border border-slate-800">
            <span>Pending Rescue Package:</span>
            <span className="font-semibold text-emerald-400">{rewardLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              disabled={!isCompleted}
              onClick={() => {
                soundEngine.playAdRewardUnlock();
                onCompleteAd();
              }}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                isCompleted
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {isCompleted
                  ? 'Claim Rescue & Resume Shift'
                  : `Unlocking Rescue (${secondsLeft.toFixed(1)}s)...`}
              </span>
            </button>

            {!isCompleted && (
              <button
                onClick={onCancelAd}
                className="px-3 py-3 text-xs text-slate-400 hover:text-white rounded-lg border border-slate-800 hover:border-slate-700 cursor-pointer whitespace-nowrap"
              >
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
