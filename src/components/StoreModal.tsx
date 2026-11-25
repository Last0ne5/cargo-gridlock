// Part 4B & 4C — Credit Store & Harbor Master Pass Subscription Upsell Modals
import React, { useState } from 'react';
import {
  activateHarborMasterPass,
  CREDIT_PACKS,
  CreditPackSKU,
  CreditState,
  purchaseCreditPack,
} from '../utils/creditManager';
import { soundEngine } from '../utils/audioHaptics';
import { Check, Coins, Crown, ShieldCheck, Tv, X } from 'lucide-react';

interface StoreModalProps {
  creditState: CreditState;
  onUpdateCredits: (next: CreditState) => void;
  onWatchAdForCredits: () => void;
  onClose: () => void;
}

export const StoreModal: React.FC<StoreModalProps> = ({
  creditState,
  onUpdateCredits,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-md bg-[#141C2B] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white tracking-wide">
              PORT SUPPLY STORE
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded-lg bg-slate-800 border border-amber-500/40 font-mono-tabular text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{creditState.balance}</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close Store"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Harbor Master Pass Subscription Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 via-slate-900 to-amber-500/10 border-2 border-amber-400/70 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <span className="font-display text-lg font-bold text-white tracking-wide">
                  HARBOR MASTER PASS
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono-tabular text-xs font-extrabold">
                $4.99 / MO
              </span>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Remove all forced interstitial ads between levels</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>+50 Credits deposited automatically every day</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Exclusive &quot;Gold Manifest&quot; HUD &amp; golden container skin</span>
              </li>
            </ul>

            {creditState.isSubscriber ? (
              <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>HARBOR MASTER PASS ACTIVE</span>
              </div>
            ) : (
              <button
                onClick={handleSubscribe}
                disabled={busySku !== null}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs tracking-wide shadow-lg cursor-pointer transition-all"
              >
                {busySku === 'harbor_master_monthly'
                  ? 'Activating Pass...'
                  : 'Subscribe — $4.99/mo (Cancel Anytime)'}
              </button>
            )}
          </div>

          {/* Free Rewarded Ad Credit Option */}
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Free Supply Drop</div>
                <div className="text-[11px] text-slate-400">
                  Watch a 5s sponsor clip for +10 Credits
                </div>
              </div>
            </div>
            <button
              onClick={onWatchAdForCredits}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono-tabular text-xs font-extrabold cursor-pointer shrink-0"
            >
              +10 CREDITS
            </button>
          </div>

          {/* 3 Credit Packs */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Instant Credit Packs
            </div>
            {CREDIT_PACKS.map((pack) => (
              <div
                key={pack.sku}
                className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{pack.label}</span>
                    {pack.badge && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold">
                        {pack.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-amber-400 font-mono-tabular font-semibold mt-0.5">
                    +{pack.credits.toLocaleString()} Credits
                  </div>
                </div>

                <button
                  onClick={() => handleBuyPack(pack)}
                  disabled={busySku !== null}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-mono-tabular text-xs font-bold cursor-pointer shrink-0"
                >
                  {busySku === pack.sku ? '...' : pack.priceDisplay}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Part 4C — Subscription Upsell Modal (Triggered on 3+ Ads or 0 Credits Mid-Game)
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
          <Crown className="w-7 h-7 text-amber-400" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-white tracking-wide">
            HARBOR MASTER PASS
          </h2>
          <p className="text-sm text-amber-200 font-semibold leading-relaxed">
            Go Ad-Free + Get 50 Credits Daily — Harbor Master Pass, $4.99/mo. Cancel anytime.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={handleStartSubscription}
            disabled={subscribing}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-sm shadow-lg cursor-pointer"
          >
            {subscribing ? 'Activating...' : 'Upgrade Now — $4.99/mo'}
          </button>

          <button
            onClick={onOpenFullStore}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
          >
            View Credit Packs ($0.99+)
          </button>

          <button
            onClick={onDismiss}
            className="text-xs text-slate-400 hover:text-white py-1 px-3 cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
};
