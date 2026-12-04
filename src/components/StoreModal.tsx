// Section 12 — Harbor Supply Depot (StoreModal.tsx) & Harbor Master Pass
import React, { useState } from 'react';
import {
  activateHarborMasterPass,
  CREDIT_COSTS,
  CREDIT_PACKS,
  CreditPackSKU,
  CreditState,
  purchaseCreditPack,
} from '../utils/creditManager';
import { soundEngine } from '../utils/audioHaptics';
import {
  Anchor,
  Check,
  FastForward,
  Magnet,
  PlusSquare,
  RotateCw,
  ShieldCheck,
  Tv,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';

export type DockEquipmentType =
  | 'PERFECT_FIT'
  | 'CRANE_CLEAR'
  | 'EXTRA_BERTH'
  | 'CARGO_ROTATOR'
  | 'PORT_SKIP';

interface StoreModalProps {
  creditState: CreditState;
  isInGameplay?: boolean;
  onUpdateCredits: (next: CreditState) => void;
  onUseDockEquipment?: (equipment: DockEquipmentType) => void;
  onWatchAdForCredits: () => void;
  onClose: () => void;
}

export const StoreModal: React.FC<StoreModalProps> = ({
  creditState,
  isInGameplay = false,
  onUpdateCredits,
  onUseDockEquipment,
  onWatchAdForCredits,
  onClose,
}) => {
  const [busySku, setBusySku] = useState<string | null>(null);

  const handleBuyPack = async (pack: CreditPackSKU) => {
    setBusySku(pack.sku);
    const updated = await purchaseCreditPack(pack);
    soundEngine.playAdRewardUnlock();
    onUpdateCredits(updated);
    setBusySku(null);
  };

  const handleSubscribe = async () => {
    setBusySku('harbor_master_monthly');
    const updated = await activateHarborMasterPass('store');
    soundEngine.playAdRewardUnlock();
    onUpdateCredits(updated);
    setBusySku(null);
  };

  const dockEquipmentList: Array<{
    id: DockEquipmentType;
    name: string;
    cost: number;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'PERFECT_FIT',
      name: 'Perfect-Fit Container',
      cost: CREDIT_COSTS.PERFECT_FIT_PIECE,
      description: 'Delivers the exact container needed',
      icon: <Magnet className="w-4 h-4 text-emerald-400" />,
    },
    {
      id: 'CRANE_CLEAR',
      name: 'Deck Crane Clear',
      cost: CREDIT_COSTS.CLEAR_3X3_CENTER,
      description: 'Clears the 3×3 center zone',
      icon: <Wrench className="w-4 h-4 text-cyan-400" />,
    },
    {
      id: 'EXTRA_BERTH',
      name: 'Extra Berth Slot',
      cost: CREDIT_COSTS.EXTRA_TRAY_SLOT,
      description: 'Adds a 4th container to your shipment',
      icon: <PlusSquare className="w-4 h-4 text-amber-400" />,
    },
    {
      id: 'CARGO_ROTATOR',
      name: 'Cargo Rotator',
      cost: CREDIT_COSTS.ROTATE_PACK,
      description: 'Rotates current container (+2 charges)',
      icon: <RotateCw className="w-4 h-4 text-amber-300" />,
    },
    {
      id: 'PORT_SKIP',
      name: 'Port Skip',
      cost: CREDIT_COSTS.SKIP_LEVEL,
      description: 'Skip to the next port',
      icon: <FastForward className="w-4 h-4 text-purple-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-md bg-[#141C2B] border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header: Warehouse/Depot Icon + HARBOR SUPPLY DEPOT */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Warehouse className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white tracking-wider">
              HARBOR SUPPLY DEPOT
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1 rounded-xl bg-slate-800 border border-amber-500/50 font-mono-tabular text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
              <span>⚓</span>
              <span>{creditState.balance.toLocaleString()}</span>
              <span className="text-[10px] text-amber-200/80 font-sans">
                Harbor Credits
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close Harbor Supply Depot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Subscription — HARBOR MASTER PASS (Full-width Amber Banner with Anchor Badge) */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/25 via-slate-900 to-amber-500/15 border-2 border-amber-400 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
                  <Anchor className="w-4 h-4" />
                </div>
                <span className="font-display text-xl font-bold text-white tracking-wider">
                  HARBOR MASTER PASS — $4.99/mo
                </span>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-100">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>No ads while loading cargo</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>50 HC delivered daily at port</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Exclusive Gold Manifest HUD</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Early access to new container skins</span>
              </li>
            </ul>

            <div className="text-[11px] text-amber-200/80">
              Cancel anytime from your port authority
            </div>

            {creditState.isSubscriber ? (
              <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>HARBOR MASTER PASS ACTIVE</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubscribe}
                disabled={busySku !== null}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-display text-lg font-bold tracking-wider shadow-lg cursor-pointer transition-all"
              >
                {busySku === 'harbor_master_monthly'
                  ? 'COMMISSIONING PASS...'
                  : 'ACTIVATE HARBOR MASTER PASS — $4.99/mo'}
              </button>
            )}
          </div>

          {/* Booster Section — "Dock Equipment" */}
          <div className="space-y-2">
            <div className="font-display text-lg text-amber-300 tracking-wider">
              DOCK EQUIPMENT
            </div>

            <div className="space-y-2">
              {dockEquipmentList.map((eq) => (
                <div
                  key={eq.id}
                  className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                      {eq.icon}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{eq.name}</div>
                      <div className="text-[11px] text-slate-400">{eq.description}</div>
                    </div>
                  </div>

                  {isInGameplay && onUseDockEquipment ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onUseDockEquipment(eq.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono-tabular text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      {eq.cost} HC
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-mono-tabular text-xs font-bold shrink-0">
                      {eq.cost} HC
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Credit Packs — "Fuel the Fleet" */}
          <div className="space-y-2">
            <div className="font-display text-lg text-cyan-300 tracking-wider">
              FUEL THE FLEET
            </div>

            {CREDIT_PACKS.map((pack) => {
              const isBestValue = pack.sku === 'cargo_credits_350';
              return (
                <div
                  key={pack.sku}
                  className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white">
                        ⚓ {pack.credits.toLocaleString()} HC — &quot;{pack.label}&quot;
                      </span>
                      {isBestValue && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">
                          BEST VALUE
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBuyPack(pack)}
                    disabled={busySku !== null}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-mono-tabular text-xs font-bold cursor-pointer shrink-0"
                  >
                    {busySku === pack.sku ? '...' : pack.priceDisplay}
                  </button>
                </div>
              );
            })}

            {/* Free Sponsor Broadcast Option */}
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Tv className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">
                    Port Sponsor Broadcast
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Watch a brief harbor sponsor clip for +10 HC
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onWatchAdForCredits}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono-tabular text-xs font-extrabold cursor-pointer shrink-0"
              >
                +10 HC ⚓
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Subscription Upsell Modal
// ============================================================================

interface SubscriptionUpsellModalProps {
  onUpdateCredits: (next: CreditState) => void;
  onOpenFullStore: () => void;
  onDismiss: () => void;
}

export const SubscriptionUpsellModal: React.FC<SubscriptionUpsellModalProps> = ({
  onUpdateCredits,
  onOpenFullStore,
  onDismiss,
}) => {
  const [subscribing, setSubscribing] = useState(false);

  const handleStartSubscription = async () => {
    setSubscribing(true);
    const updated = await activateHarborMasterPass('upsell_modal');
    soundEngine.playAdRewardUnlock();
    onUpdateCredits(updated);
    setSubscribing(false);
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-amber-400 rounded-2xl p-6 text-center shadow-2xl space-y-5">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
          <Anchor className="w-7 h-7 text-amber-400" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-3xl font-bold text-white tracking-wider">
            HARBOR MASTER PASS
          </h2>
          <p className="text-xs sm:text-sm text-amber-200 font-semibold leading-relaxed">
            No ads while loading cargo + 50 HC delivered daily at port — Harbor Master
            Pass, $4.99/mo. Cancel anytime from your port authority.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleStartSubscription}
            disabled={subscribing}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-display text-xl font-bold tracking-wider shadow-lg cursor-pointer"
          >
            {subscribing ? 'COMMISSIONING...' : 'UPGRADE NOW — $4.99/mo'}
          </button>

          <button
            type="button"
            onClick={onOpenFullStore}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
          >
            Open Harbor Supply Depot ($0.99+)
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="text-xs text-slate-400 hover:text-white py-1 px-3 cursor-pointer"
          >
            Remain on Standard Duty
          </button>
        </div>
      </div>
    </div>
  );
};
