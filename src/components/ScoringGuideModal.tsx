import React from 'react';
import { LEVEL_SCORE_TIERS } from '../utils/difficultyConfig';
import { HelpCircle, Sparkles, Trophy, X, Zap } from 'lucide-react';

interface ScoringGuideModalProps {
  currentLevelNumber?: number | null;
  currentTargetScore?: number | null;
  onClose: () => void;
}

export const ScoringGuideModal: React.FC<ScoringGuideModalProps> = ({
  currentLevelNumber,
  currentTargetScore,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-md bg-[#141C2B] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-white tracking-wide">
                SCORING &amp; LEVEL TARGETS
              </h2>
              <p className="text-[11px] text-slate-400">
                How points are earned &amp; score needed to clear each level
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Scoring Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Active Level Banner (if currently in a Campaign level) */}
          {currentLevelNumber && currentTargetScore && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-white">
                  Current Level {currentLevelNumber} Target
                </span>
              </div>
              <span className="font-mono-tabular text-sm font-extrabold text-amber-300">
                {currentTargetScore.toLocaleString()} PTS
              </span>
            </div>
          )}

          {/* Section 1: Score Needed to Clear Each Level */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>Points Needed to Clear Each Level</span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono-tabular">
              {LEVEL_SCORE_TIERS.map((tier) => {
                const isCurrentBand =
                  currentLevelNumber !== null &&
                  currentLevelNumber !== undefined &&
                  currentLevelNumber >= tier.levelRange[0] &&
                  currentLevelNumber <= tier.levelRange[1];

                return (
                  <div
                    key={tier.label}
                    className={`p-3 rounded-xl border ${
                      isCurrentBand
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-900/90 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] text-slate-400 font-sans font-semibold">
                      {tier.label}
                    </div>
                    <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                      {tier.targetScore.toLocaleString()} PTS
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: How Points Are Assigned */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>What Each Point Means</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Container Placement</div>
                  <div className="text-[11px] text-slate-400">
                    Every block cell inside a piece you drop on the grid
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-cyan-300 shrink-0">
                  +15 PTS / Tile
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Line Clear (220 × Lines²)</div>
                  <div className="text-[11px] text-slate-400">
                    1 Line: +220 · 2 Lines: +880 · 3 Lines: +1,980 · 4 Lines: +3,520
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-emerald-400 shrink-0">
                  +220 to +3,520
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Consecutive Combo Streak</div>
                  <div className="text-[11px] text-slate-400">
                    Clearing lines on back-to-back drops multiplies streak bonus
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-300 shrink-0">
                  +120 × Streak
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Gold Anchor Crate Cleared</div>
                  <div className="text-[11px] text-slate-400">
                    Clearing pre-bolted starting crates with the gold hex emblem
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-400 shrink-0">
                  +180 PTS / Crate
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">All-Clear Deck Bonus</div>
                    <div className="text-[11px] text-slate-400">
                      Wiping every single block off the 8×8 deck (+15 Credits)
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-300 shrink-0">
                  +1,000 PTS
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Got It, Back to Deck
          </button>
        </div>
      </div>
    </div>
  );
};
