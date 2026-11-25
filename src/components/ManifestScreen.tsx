// Part 6 — Cargo Manifest Collection & Container Skin Selector Screen
import React, { useState } from 'react';
import { CargoPieceTemplate, ContainerSkinId } from '../types/game';
import { CARGO_TEMPLATES } from '../utils/nearMissDirector';
import {
  CONTAINER_SKINS,
  getCaptainRankTier,
  PlayerProgression,
  setActiveContainerSkin,
} from '../utils/progressionManager';
import { CargoTileSVG } from './CargoTileSVG';
import { Box, Check, Lock, Palette, Shield, X } from 'lucide-react';

interface ManifestScreenProps {
  progression: PlayerProgression;
  isSubscriber: boolean;
  onUpdateProgression: (next: PlayerProgression) => void;
  onClose: () => void;
}

export const ManifestScreen: React.FC<ManifestScreenProps> = ({
  progression,
  isSubscriber,
  onUpdateProgression,
  onClose,
}) => {
  const [selectedShape, setSelectedShape] = useState<CargoPieceTemplate>(
    CARGO_TEMPLATES[0]
  );
  const [activeTab, setActiveTab] = useState<'SHAPES' | 'SKINS'>('SHAPES');

  const masteredCount = progression.cargoManifest.length;
  const rankTier = getCaptainRankTier(progression.totalLinesCleared);

  const handleSelectSkin = (skinId: ContainerSkinId) => {
    const isUnlocked =
      progression.unlockedSkins.includes(skinId) ||
      (skinId === 'GOLD_MANIFEST' && isSubscriber);
    if (!isUnlocked) return;
    const next = setActiveContainerSkin(skinId);
    onUpdateProgression({ ...next, activeSkin: skinId });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-lg bg-[#141C2B] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white tracking-wide">
              CARGO MANIFEST &amp; FLEET
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span
                className="font-bold"
                style={{ color: rankTier.badgeColor }}
              >
                {rankTier.title} (Rank {progression.captainRank})
              </span>
              <span>·</span>
              <span className="font-mono-tabular text-emerald-400 font-semibold">
                {masteredCount} / {CARGO_TEMPLATES.length} cargo types mastered
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Manifest"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-nav Tabs */}
        <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-950/50 border-b border-slate-800">
          <button
            onClick={() => setActiveTab('SHAPES')}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
              activeTab === 'SHAPES'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>19 Cargo Shapes</span>
          </button>
          <button
            onClick={() => setActiveTab('SKINS')}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
              activeTab === 'SKINS'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Container Skins</span>
          </button>
        </div>

        {activeTab === 'SHAPES' ? (
          <div className="p-4 space-y-4 overflow-y-auto">
            {/* Selected Shape Inspector Card */}
            {selectedShape && (
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono-tabular font-bold text-amber-400">
                      {selectedShape.weightClass}
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-400">
                      {selectedShape.code}
                    </span>
                  </div>
                  <div className="font-display text-lg font-bold text-white">
                    {progression.cargoManifest.includes(selectedShape.templateId)
                      ? selectedShape.name
                      : 'Unplaced Cargo Specification'}
                  </div>
                  <div className="text-xs text-slate-400 font-mono-tabular">
                    Times Placed:{' '}
                    <span className="text-emerald-400 font-bold">
                      {progression.shapePlacementCounts[selectedShape.templateId] || 0}
                    </span>
                  </div>
                </div>

                {/* Shape Preview */}
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center min-w-[84px] min-h-[84px]">
                  <div
                    className="grid gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${selectedShape.matrix[0].length}, 18px)`,
                    }}
                  >
                    {selectedShape.matrix.map((row, r) =>
                      row.map((val, c) => (
                        <div key={`${r}-${c}`} className="w-[18px] h-[18px]">
                          {val === 1 ? (
                            <CargoTileSVG
                              colorId={selectedShape.colorId}
                              ribStyle={selectedShape.ribStyle}
                              skinId={progression.activeSkin}
                            />
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 19-Cell Grid of Polyomino Shapes */}
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {CARGO_TEMPLATES.map((template) => {
                const isMastered = progression.cargoManifest.includes(
                  template.templateId
                );
                const isSelected =
                  selectedShape.templateId === template.templateId;
                const pRows = template.matrix.length;
                const pCols = template.matrix[0].length;
                const cellPx = Math.max(11, Math.min(16, Math.floor(46 / Math.max(pRows, pCols))));

                return (
                  <button
                    key={template.templateId}
                    onClick={() => setSelectedShape(template)}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-between h-24 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-800 border-amber-400 shadow-lg scale-[1.03]'
                        : isMastered
                        ? 'bg-slate-900/90 border-emerald-500/40 hover:border-emerald-400'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-45'
                    }`}
                  >
                    <div className="flex-1 flex items-center justify-center">
                      <div
                        className="grid gap-0.5"
                        style={{
                          gridTemplateColumns: `repeat(${pCols}, ${cellPx}px)`,
                        }}
                      >
                        {template.matrix.map((row, r) =>
                          row.map((val, c) => (
                            <div
                              key={`${r}-${c}`}
                              style={{ width: `${cellPx}px`, height: `${cellPx}px` }}
                            >
                              {val === 1 ? (
                                isMastered ? (
                                  <CargoTileSVG
                                    colorId={template.colorId}
                                    ribStyle={template.ribStyle}
                                    skinId={progression.activeSkin}
                                  />
                                ) : (
                                  <div className="w-full h-full rounded-[2px] bg-slate-700 border border-slate-600" />
                                )
                              ) : null}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular font-bold text-slate-400">
                      {template.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3 overflow-y-auto">
            {CONTAINER_SKINS.map((skin) => {
              const isUnlocked =
                progression.unlockedSkins.includes(skin.id) ||
                (skin.id === 'GOLD_MANIFEST' && isSubscriber);
              const isActive = progression.activeSkin === skin.id;

              return (
                <div
                  key={skin.id}
                  onClick={() => handleSelectSkin(skin.id)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    isActive
                      ? 'bg-amber-500/15 border-amber-400 cursor-pointer'
                      : isUnlocked
                      ? 'bg-slate-900 border-slate-800 hover:border-slate-700 cursor-pointer'
                      : 'bg-slate-950/60 border-slate-800/60 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 shrink-0">
                      <CargoTileSVG
                        colorId="CYAN"
                        ribStyle="CORRUGATED"
                        skinId={skin.id}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {skin.name}
                        </span>
                        {!isUnlocked && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{skin.unlockRequirement}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {skin.description}
                      </p>
                    </div>
                  </div>

                  {isActive ? (
                    <div className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </div>
                  ) : isUnlocked ? (
                    <div className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold shrink-0">
                      Equip
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Part 6 — Captain Rank-Up Celebration Overlay
// ============================================================================

interface RankUpCelebrationModalProps {
  newTitle: string;
  captainRank: number;
  onContinue: () => void;
}

export const RankUpCelebrationModal: React.FC<RankUpCelebrationModalProps> = ({
  newTitle,
  captainRank,
  onContinue,
}) => {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-amber-400 rounded-2xl p-6 text-center shadow-2xl space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center">
          <Shield className="w-8 h-8 text-amber-400" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-amber-400 font-bold">
            PROMOTION GRANTED · RANK {captainRank}
          </div>
          <h2 className="font-display text-3xl font-bold text-white tracking-wide">
            {newTitle.toUpperCase()}
          </h2>
          <p className="text-xs text-slate-300">
            Your command record across the cargo lanes has earned a new fleet commission.
          </p>
        </div>

        <button
          onClick={onContinue}
          className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-display text-lg font-bold tracking-wider rounded-xl shadow-lg cursor-pointer"
        >
          CONTINUE COMMAND
        </button>
      </div>
    </div>
  );
};
