// Part 2A — Daily Login Streak Modal
import React, { useState } from 'react';
import {
  STREAK_REWARD_TABLE,
  StreakRewardSpec,
  StreakState,
} from '../utils/streakManager';
import { soundEngine } from '../utils/audioHaptics';
import { Check, Flame, Gift, Sparkles } from 'lucide-react';

interface DailyStreakModalProps {
  streakState: StreakState;
  todayReward: StreakRewardSpec;
  onClaimReward: () => void;
}

export const DailyStreakModal: React.FC<DailyStreakModalProps> = ({
  streakState,
  todayReward,
  onClaimReward,
}) => {
  const [crateOpened, setCrateOpened] = useState<boolean>(false);

  const cycleDay = ((Math.max(1, streakState.currentStreak) - 1) % 7) + 1;
  const sevenDayRows = STREAK_REWARD_TABLE.slice(0, 7);

  const handleClaim = () => {
    if (!crateOpened) {
      soundEngine.playAdRewardUnlock();
      setCrateOpened(true);
      setTimeout(() => {
        onClaimReward();
      }, 450);
    } else {
      onClaimReward();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-sm bg-[#141C2B] border border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden text-center">
        {/* Top Flame Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border-b border-amber-500/30 flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mb-2">
            <Flame className="w-7 h-7 text-amber-400 fill-amber-400" />
          </div>
          <div className="font-display text-2xl font-bold text-white tracking-wide">
            {streakState.currentStreak} DAY STREAK!
          </div>
          <div className="text-xs text-slate-400 font-mono-tabular">
            Longest Streak: {streakState.longestStreak} Days
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* 7-Day Checkoff Row */}
          <div className="grid grid-cols-7 gap-1.5">
            {sevenDayRows.map((tier) => {
              const isPast = tier.streakDay < cycleDay;
              const isToday = tier.streakDay === cycleDay;
              return (
                <div
                  key={tier.streakDay}
                  className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-between ${
                    isToday
                      ? 'bg-amber-500/25 border-amber-400 text-white shadow-md scale-105'
                      : isPast
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900/80 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="text-[10px] font-mono-tabular font-bold">
                    D{tier.streakDay}
                  </span>
                  <div className="my-1">
                    {isPast ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Gift
                        className={`w-3.5 h-3.5 ${
                          isToday ? 'text-amber-300' : 'text-slate-600'
                        }`}
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-mono-tabular font-bold">
                    +{tier.credits}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Today's Crate Opening Animation Card */}
          <div
            className={`p-4 rounded-xl border transition-all duration-300 ${
              crateOpened
                ? 'bg-emerald-950/50 border-emerald-400 scale-[1.03]'
                : 'bg-slate-900/90 border-amber-500/40'
            }`}
          >
            <div className="flex flex-col items-center space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>Today&apos;s Supply Drop</span>
              </div>
              <div className="font-display text-3xl font-bold text-white font-mono-tabular">
                +{todayReward.credits} CREDITS
              </div>
              {todayReward.bonusLabel && (
                <div className="text-xs font-semibold text-emerald-400 pt-1">
                  BONUS: {todayReward.bonusLabel}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleClaim}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 active:scale-[0.98] text-slate-950 font-display text-lg font-bold tracking-wider rounded-xl shadow-lg cursor-pointer transition-all"
          >
            CLAIM &amp; PLAY
          </button>
        </div>
      </div>
    </div>
  );
};
