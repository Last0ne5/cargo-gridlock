// Section 13 — Bridge Controls (SettingsModal.tsx)
import React, { useState } from 'react';
import { soundEngine } from '../utils/audioHaptics';
import { Compass, X } from 'lucide-react';

interface SettingsModalProps {
  isInGameplay?: boolean;
  onGoPortAuthority: () => void;
  onReloadCargo?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isInGameplay = false,
  onGoPortAuthority,
  onReloadCargo,
  onClose,
}) => {
  const [sfxOn, setSfxOn] = useState<boolean>(() => soundEngine.getSfxEnabled());
  const [bgmOn, setBgmOn] = useState<boolean>(() => soundEngine.getBgmEnabled());
  const [vibOn, setVibOn] = useState<boolean>(() => soundEngine.getVibrationEnabled());
  const [legalDoc, setLegalDoc] = useState<'REGULATIONS' | 'TERMS' | null>(null);

  const handleToggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    soundEngine.setSfxEnabled(next);
    if (next) soundEngine.playPickup();
  };

  const handleToggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    soundEngine.setBgmEnabled(next);
  };

  const handleToggleVib = () => {
    const next = !vibOn;
    setVibOn(next);
    soundEngine.setVibrationEnabled(next);
    if (next) soundEngine.vibrate(25);
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header: Ship Wheel Icon + BRIDGE CONTROLS */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white tracking-wider">
              BRIDGE CONTROLS
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Bridge Controls"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Sound Toggle: ⚓ Cargo SFX */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-white">⚓ Cargo SFX</span>
            <button
              type="button"
              onClick={handleToggleSfx}
              className={`px-3.5 py-1.5 rounded-lg font-mono-tabular text-xs font-extrabold cursor-pointer transition-colors ${
                sfxOn
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {sfxOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* BGM Toggle: 🎵 Harbor Ambience */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-white">🎵 Harbor Ambience</span>
            <button
              type="button"
              onClick={handleToggleBgm}
              className={`px-3.5 py-1.5 rounded-lg font-mono-tabular text-xs font-extrabold cursor-pointer transition-colors ${
                bgmOn
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {bgmOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Vibration Toggle: 📳 Deck Vibration */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-white">📳 Deck Vibration</span>
            <button
              type="button"
              onClick={handleToggleVib}
              className={`px-3.5 py-1.5 rounded-lg font-mono-tabular text-xs font-extrabold cursor-pointer transition-colors ${
                vibOn
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {vibOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Gameplay navigation controls */}
          <div className="pt-1 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoPortAuthority();
              }}
              className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
            >
              🏠 Port Authority
            </button>

            {isInGameplay && onReloadCargo ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReloadCargo();
                }}
                className="py-3 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                🔄 Re-load Cargo
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                ⚓ Return to Deck
              </button>
            )}
          </div>

          {/* Legal Links: 📋 Port Regulations & 📄 Shipping Terms */}
          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                setLegalDoc(legalDoc === 'REGULATIONS' ? null : 'REGULATIONS')
              }
              className="py-2 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 cursor-pointer"
            >
              📋 Port Regulations
            </button>

            <button
              type="button"
              onClick={() => setLegalDoc(legalDoc === 'TERMS' ? null : 'TERMS')}
              className="py-2 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 cursor-pointer"
            >
              📄 Shipping Terms
            </button>
          </div>

          {legalDoc && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
              {legalDoc === 'REGULATIONS' ? (
                <div>
                  <div className="font-bold text-emerald-400 mb-1">
                    📋 Port Regulations (Privacy Policy)
                  </div>
                  Your Cargo Manifest, Captain&apos;s Rank, and Harbor Credits (HC) are
                  stored locally on your device. No personal identity data is sold or
                  transmitted outside authorized port broadcasts.
                </div>
              ) : (
                <div>
                  <div className="font-bold text-amber-400 mb-1">
                    📄 Shipping Terms (Terms of Use)
                  </div>
                  Harbor Credits (HC) and Dock Equipment are virtual shipping supplies
                  for use inside Cargo Gridlock. Harbor Master Pass subscriptions can be
                  managed or cancelled anytime through your port store account.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
