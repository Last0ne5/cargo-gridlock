// Part 2B — Weekly Leaderboard Modal (Local v1 + Sunday 18:00 Rank Reminder)
import React, { useState } from 'react';
import {
  getWeeklyLeaderboardRows,
  getWeeklyLeaderboardState,
  scheduleSundayRankReminder,
} from '../utils/dailyChallenge';
import { Bell, Check, Trophy, X } from 'lucide-react';

interface LeaderboardModalProps {
  playerRankTitle: string;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  playerRankTitle,
  onClose,
}) => {
  const [weeklyState, setWeeklyState] = useState(() => getWeeklyLeaderboardState());
  const rows = getWeeklyLeaderboardRows(playerRankTitle);

  const handleEnableReminder = async () => {
    await scheduleSundayRankReminder();
    setWeeklyState(getWeeklyLeaderboardState());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-md bg-[#141C2B] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-white tracking-wide">
                WEEKLY HARBOR LEAGUE
              </h2>
              <p className="text-[11px] text-slate-400">
                Resets every Monday 00:00 · Ranked by Lines Cleared
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Leaderboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Leaderboard Rows */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {rows.map((row) => (
              <div
                key={row.captainName}
                className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${
                  row.isPlayer
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-extrabold flex items-center justify-center ${
                      row.rank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : row.rank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : row.rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{row.rank}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{row.captainName}</div>
                    <div className="text-[10px] text-slate-400">{row.rankTitle}</div>
                  </div>
                </div>

                <div className="text-right font-mono-tabular">
                  <div className="text-sm font-extrabold text-emerald-400">
                    {row.linesCleared}
                  </div>
                  <div className="text-[10px] text-slate-400">LINES</div>
                </div>
              </div>
            ))}
          </div>

          {/* Sunday 18:00 Rank Defense Notification Toggle */}
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
            <div className="text-left">
              <div className="text-xs font-semibold text-white">
                Sunday 18:00 Rank Alert
              </div>
              <div className="text-[11px] text-slate-400">
                Remind me to defend my Top 3 spot before weekly reset
              </div>
            </div>

            <button
              onClick={handleEnableReminder}
              disabled={weeklyState.notificationScheduledForWeek}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                weeklyState.notificationScheduledForWeek
                  ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {weeklyState.notificationScheduledForWeek ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Active</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notify Me</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
