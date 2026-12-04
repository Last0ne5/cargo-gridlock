import React from 'react';
import { LEVEL_SCORE_TIERS } from '../utils/difficultyConfig';
import { Anchor, HelpCircle, Sparkles, X, Zap } from 'lucide-react';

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
      <div className="w-full max-w-md bg-[#141C2B] border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-wider">
                CARGO TONNAGE &amp; PORT QUOTAS
              </h2>
              <p className="text-[11px] text-slate-400">
                How Tons are logged &amp; Cargo Tonnage needed to clear each Port
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Cargo Tonnage Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {currentLevelNumber && currentTargetScore && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Anchor className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-white">
                  Current Port {currentLevelNumber} Manifest Target
                </span>
              </div>
              <span className="font-mono-tabular text-sm font-extrabold text-amber-300">
                {currentTargetScore.toLocaleString()} TONS
              </span>
            </div>
          )}

          {/* Section 1: Tonnage Needed to Clear Each Port */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Anchor className="w-3.5 h-3.5" />
              <span>Cargo Tonnage Needed to Clear Each Port</span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono-tabular">
              {LEVEL_SCORE_TIERS.map((tier) => {
                const isCurrentBand =
                  currentLevelNumber !== null &&
                  currentLevelNumber !== undefined &&
                  currentLevelNumber >= tier.levelRange[0] &&
                  currentLevelNumber <= tier.levelRange[1];

                const portLabel = tier.label.replace('Levels', 'Ports');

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
                      {portLabel}
                    </div>
                    <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                      {tier.targetScore.toLocaleString()} TONS
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: How Cargo Tonnage Is Assigned */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>What Each Shipment Awards</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Load a Container</div>
                  <div className="text-[11px] text-slate-400">
                    Every container cell locked onto the magnetized steel deck
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-cyan-300 shrink-0">
                  +15 TONS / Cell
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">
                    Dispatch a Shipment (220 × Rows²)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    1 Row: +220 · 2 Rows: +880 · 3 Rows: +1,980 · 4 Rows: +3,520
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-emerald-400 shrink-0">
                  +220 to +3,520
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Combo Load Streak</div>
                  <div className="text-[11px] text-slate-400">
                    Dispatching shipments on back-to-back container loads
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-300 shrink-0">
                  +120 × Streak
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white">Gold Anchor Crate Dispatched</div>
                  <div className="text-[11px] text-slate-400">
                    Dispatching golden ISO containers stencilled with an anchor
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-400 shrink-0">
                  +180 TONS ⚓
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">
                      Deck Cleared — Admiral Move!
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Dispatching every last container off the 8×8 Cargo Deck (+15 HC ⚓)
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular font-extrabold text-amber-300 shrink-0">
                  +1,000 TONS
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-lg font-bold tracking-wider cursor-pointer"
          >
            RETURN TO CARGO DECK ⚓
          </button>
        </div>
      </div>
    </div>
  );
};
