// Section 10, 11 & 17 — Cargo Manifest Screen, 6 Container Skins & Rank-Up Promotion Overlay
import React, { useState } from 'react';
import { CargoPieceTemplate, ContainerSkinId } from '../types/game';
import { CARGO_TEMPLATES, countPieceCells } from '../utils/nearMissDirector';
import {
  CONTAINER_SKINS,
  getCaptainRankTier,
  PlayerProgression,
  setActiveContainerSkin,
} from '../utils/progressionManager';
import { CargoTileSVG } from './CargoTileSVG';
import {
  Anchor,
  Box,
  Check,
  ClipboardList,
  Lock,
  Palette,
  Volume2,
  X,
} from 'lucide-react';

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

  const isSkinUnlocked = (skinId: ContainerSkinId): boolean => {
    if (progression.unlockedSkins.includes(skinId)) return true;
    if (skinId === 'skin_titanium' && isSubscriber) return true;
    if (skinId === 'skin_gold' && isSubscriber) return true;
    if (
      skinId === 'skin_hazmat' &&
      progression.completedLevels.some((lvl) => lvl >= 50)
    ) {
      return true;
    }
    return false;
  };

  const handleSelectSkin = (skinId: ContainerSkinId) => {
    if (!isSkinUnlocked(skinId)) return;
    const next = setActiveContainerSkin(skinId);
    onUpdateProgression({ ...next, activeSkin: skinId });
  };

  const selectedCells = countPieceCells(selectedShape.matrix);
  const selectedWeightTons = selectedCells * 60;
  const selectedIsMastered = progression.cargoManifest.includes(
    selectedShape.templateId
  );
  const timesShipped =
    progression.shapePlacementCounts[selectedShape.templateId] || 0;
  const firstLoadedPort =
    progression.shapeFirstLoadedPort[selectedShape.templateId] || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-lg bg-[#141C2B] border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header: Clipboard with Anchor Logo + CARGO MANIFEST */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center relative">
              <ClipboardList className="w-5 h-5 text-amber-400" />
              <Anchor className="w-3 h-3 text-amber-300 absolute bottom-1 right-1" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-wider">
                CARGO MANIFEST
              </h2>
              <p className="text-xs text-slate-400">
                All container types you&apos;ve mastered as Captain
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Cargo Manifest"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Counter Banner */}
        <div className="px-5 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs">
          <span
            className="font-bold"
            style={{ color: rankTier.badgeColor }}
          >
            {rankTier.anchorDisplay} {rankTier.title}
          </span>
          <span className="font-mono-tabular text-emerald-400 font-bold">
            {masteredCount} / {CARGO_TEMPLATES.length} cargo types mastered — keep shipping!
          </span>
        </div>

        {/* Sub-nav Tabs */}
        <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-950/40 border-b border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('SHAPES')}
            className={`py-2 px-3 rounded-xl font-display text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all ${
              activeTab === 'SHAPES'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>19 CARGO CONTAINERS</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('SKINS')}
            className={`py-2 px-3 rounded-xl font-display text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all ${
              activeTab === 'SKINS'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>6 CONTAINER SKINS</span>
          </button>
        </div>

        {activeTab === 'SHAPES' ? (
          <div className="p-4 space-y-4 overflow-y-auto">
            {/* Tapped Container Specification Dossier */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between gap-4">
              {selectedIsMastered ? (
                <div className="space-y-1 font-mono-tabular text-xs">
                  <div className="font-display text-xl text-amber-300 tracking-wider">
                    {selectedShape.name.toUpperCase()} CONTAINER
                  </div>
                  <div className="text-slate-200">
                    Class:{' '}
                    <span className="font-bold text-white">
                      {selectedShape.weightClass.charAt(0) +
                        selectedShape.weightClass.slice(1).toLowerCase()}
                    </span>{' '}
                    | Weight:{' '}
                    <span className="font-bold text-cyan-300">
                      {selectedWeightTons} tons
                    </span>
                  </div>
                  <div className="text-slate-300">
                    Times Shipped:{' '}
                    <span className="font-bold text-emerald-400">
                      {timesShipped.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-slate-300">
                    First Loaded:{' '}
                    <span className="font-bold text-amber-400">
                      Port {firstLoadedPort}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1 text-xs">
                  <div className="font-display text-xl text-slate-400 tracking-wider">
                    UNMASTERED CONTAINER SPEC (?)
                  </div>
                  <div className="text-slate-400">
                    Class: {selectedShape.weightClass} | Weight: {selectedWeightTons} tons
                  </div>
                  <div className="text-slate-500">
                    Load this container onto the steel deck to record it in your manifest.
                  </div>
                </div>
              )}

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
                          selectedIsMastered ? (
                            <CargoTileSVG
                              colorId={selectedShape.colorId}
                              ribStyle={selectedShape.ribStyle}
                              skinId={progression.activeSkin}
                            />
                          ) : (
                            <div className="w-full h-full rounded-[2px] bg-slate-800 border border-slate-700" />
                          )
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 19-Cell Grid of Polyomino Containers */}
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {CARGO_TEMPLATES.map((template) => {
                const isMastered = progression.cargoManifest.includes(
                  template.templateId
                );
                const isSelected =
                  selectedShape.templateId === template.templateId;
                const pRows = template.matrix.length;
                const pCols = template.matrix[0].length;
                const cellPx = Math.max(
                  11,
                  Math.min(16, Math.floor(46 / Math.max(pRows, pCols)))
                );

                return (
                  <button
                    key={template.templateId}
                    type="button"
                    onClick={() => setSelectedShape(template)}
                    className={`relative p-2 rounded-xl border flex flex-col items-center justify-between h-24 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-800 border-amber-400 shadow-lg scale-[1.03]'
                        : isMastered
                        ? 'bg-slate-900/90 border-emerald-500/40 hover:border-emerald-400'
                        : 'bg-slate-950/75 border-slate-800/80 opacity-60'
                    }`}
                  >
                    {/* Top-Right Stamp: ✓ if mastered, ? stencil if unmastered */}
                    <div className="absolute top-1.5 right-1.5">
                      {isMastered ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px] font-bold flex items-center justify-center">
                          ✓
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded bg-slate-800 text-slate-400 font-display text-xs flex items-center justify-center">
                          ?
                        </span>
                      )}
                    </div>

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
                                  <div className="w-full h-full rounded-[2px] bg-slate-800 border border-slate-700" />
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
          <div className="p-4 space-y-2.5 overflow-y-auto">
            {CONTAINER_SKINS.map((skin) => {
              const isUnlocked = isSkinUnlocked(skin.id);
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
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-300 flex items-center gap-1">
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
// Section 10 — Captain's Rank-Up Promotion Overlay
// ============================================================================

interface RankUpCelebrationModalProps {
  newTitle: string;
  captainRank: number;
  onContinue: () => void;
}

export const RankUpCelebrationModal: React.FC<RankUpCelebrationModalProps> = ({
  newTitle,
  onContinue,
}) => {
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#060B16]/95">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#13203B] to-[#0C1426] border-2 border-amber-400 rounded-2xl p-6 text-center shadow-[0_0_40px_rgba(251,191,36,0.35)] space-y-5">
        <div className="flex items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shadow-lg animate-bounce">
            <Anchor className="w-9 h-9 text-amber-400" />
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center">
            <Volume2 className="w-6 h-6 text-amber-300 animate-pulse" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-amber-300 font-bold">
            FLEET COMMISSION GRANTED
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wider">
            RANK PROMOTION — {newTitle.toUpperCase()}!
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your cargo dispatch record across the shipping lanes has earned a higher
            Port Authority command.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-display text-2xl font-bold tracking-wider rounded-xl shadow-lg cursor-pointer"
        >
          TAKE THE BRIDGE ⚓
        </button>
      </div>
    </div>
  );
};
