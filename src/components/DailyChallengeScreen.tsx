// Section 8 — Daily Manifest Screen & Weekly Harbor League (DailyChallengeScreen.tsx)
import React, { useEffect, useState } from 'react';
import {
  DAILY_CHALLENGE_CREDIT_REWARD,
  DAILY_CHALLENGE_TARGET_LINES,
  DailyChallengeRecord,
  getDailyManifestNumber,
  getISOWeekNumber,
  getWeeklyLeaderboardRows,
  getWeeklyLeaderboardState,
  scheduleSundayRankReminder,
} from '../utils/dailyChallenge';
import { Bell, Check, ClipboardList, PackageOpen, Ship, Trophy } from 'lucide-react';

function getTimeRemainingToMidnight(): string {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

interface DailyChallengeScreenProps {
  dailyStatus: DailyChallengeRecord;
  playerRankTitle: string;
  onStartDailyManifest: () => void;
  onBackToPortAuthority: () => void;
}

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({
  dailyStatus,
  playerRankTitle,
  onStartDailyManifest,
  onBackToPortAuthority,
}) => {
  const [timeRemaining, setTimeRemaining] = useState<string>(() =>
    getTimeRemainingToMidnight()
  );
  const [weeklyState, setWeeklyState] = useState(() => getWeeklyLeaderboardState());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(getTimeRemainingToMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const manifestNum = getDailyManifestNumber(dailyStatus.date);
  const weekNum = getISOWeekNumber();
  const rows = getWeeklyLeaderboardRows(playerRankTitle);

  const handleEnableReminder = async () => {
    await scheduleSundayRankReminder();
    setWeeklyState(getWeeklyLeaderboardState());
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B1220] flex flex-col justify-between select-none">
      {/* Top Bar */}
      <header className="relative z-20 w-full max-w-md mx-auto px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToPortAuthority}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-display tracking-wider text-slate-200 hover:text-white cursor-pointer"
        >
          PORT AUTHORITY ←
        </button>

        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-amber-400" />
          <h1 className="font-display text-2xl font-bold text-white tracking-wider">
            DAILY MANIFEST
          </h1>
        </div>

        <div className="w-16" />
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-md mx-auto w-full space-y-5">
        <p className="text-xs text-center text-slate-300">
          Today&apos;s shipment order — available for 24 hours
        </p>

        {/* Shipping Manifest Order Clipboard Card */}
        <div className="relative p-5 rounded-2xl bg-[#141E30] border-2 border-amber-400/60 shadow-2xl space-y-3 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5">
            <span className="font-display text-2xl text-amber-300 tracking-wider">
              📋 MANIFEST #{manifestNum}
            </span>
            <span className="font-mono-tabular text-xs text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
              Time Remaining: {timeRemaining}
            </span>
          </div>

          <div className="space-y-1.5 text-xs font-mono-tabular">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Target:</span>
              <span className="font-bold text-white">
                Clear {DAILY_CHALLENGE_TARGET_LINES} Shipment Rows
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Reward:</span>
              <span className="font-bold text-amber-400">
                +{DAILY_CHALLENGE_CREDIT_REWARD} HC ⚓ + Daily Badge
              </span>
            </div>
          </div>

          {/* Post-Completion Stamped "DELIVERED ✓" Overlay & Crate Animation */}
          {dailyStatus.completed && (
            <div className="mt-3 p-3 rounded-xl bg-emerald-950/80 border-2 border-emerald-400 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PackageOpen className="w-6 h-6 text-amber-400 animate-bounce" />
                <div>
                  <div className="font-display text-xl text-emerald-300 tracking-wider">
                    DELIVERED ✓
                  </div>
                  <div className="text-[11px] text-slate-300">
                    +{DAILY_CHALLENGE_CREDIT_REWARD} HC ⚓ Stamped &amp; Credited
                  </div>
                </div>
              </div>
              <div className="px-3 py-1 rounded border-2 border-emerald-400 text-emerald-300 font-display text-base tracking-widest -rotate-6">
                DELIVERED ✓
              </div>
            </div>
          )}

          {!dailyStatus.completed && (
            <button
              type="button"
              disabled={dailyStatus.attempted}
              onClick={onStartDailyManifest}
              className={`w-full py-3.5 px-5 rounded-xl font-display text-xl tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
                dailyStatus.attempted
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 cursor-pointer'
              }`}
            >
              <Ship className="w-5 h-5" />
              <span>
                {dailyStatus.attempted
                  ? 'MANIFEST ATTEMPTED — RESETS AT MIDNIGHT'
                  : 'DISPATCH TODAY’S MANIFEST'}
              </span>
            </button>
          )}
        </div>

        {/* Weekly Harbor League Section */}
        <div className="p-4 rounded-2xl bg-[#131C2E] border border-slate-700 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl text-white tracking-wider">
                HARBOR LEAGUE — WEEK {weekNum}
              </h2>
            </div>
            <span className="text-[10px] text-slate-400 font-mono-tabular">
              Resets Monday 00:00
            </span>
          </div>

          <div className="space-y-2">
            {rows.map((row) => {
              const medal =
                row.rank === 1
                  ? '🥇'
                  : row.rank === 2
                  ? '🥈'
                  : row.rank === 3
                  ? '🥉'
                  : `#${row.rank}`;

              return (
                <div
                  key={row.captainName}
                  className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${
                    row.isPlayer
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-900/80 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular text-sm font-bold w-7 text-center">
                      {medal}
                    </span>
                    <div>
                      <div className="text-xs font-bold">
                        {row.captainName} — {row.tonnageThisWeek.toLocaleString()} Tons This Week — Rank #{row.rank}{' '}
                        {row.rank <= 3 ? medal : ''}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {row.rankTitle} · {row.linesCleared} Shipments Dispatched
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sunday 18:00 Rank Alert */}
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">
                Harbor League Watch Alert
              </div>
              <div className="text-[10px] text-slate-400">
                Sunday 18:00 reminder to defend your Top 3 berth
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableReminder}
              disabled={weeklyState.notificationScheduledForWeek}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                weeklyState.notificationScheduledForWeek
                  ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {weeklyState.notificationScheduledForWeek ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>On Watch</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  <span>Alert Me</span>
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
