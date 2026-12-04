// Section 14 — Terms of Use / Privacy Policy Gate (FIRST LAUNCH Legal Requirement)
import React, { useState } from 'react';
import { Anchor, FileText, ShieldCheck, X } from 'lucide-react';

const LEGAL_ACCEPTED_KEY = 'legal_accepted_v1';

export function isLegalAccepted(): boolean {
  try {
    return localStorage.getItem(LEGAL_ACCEPTED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markLegalAccepted(): void {
  try {
    localStorage.setItem(LEGAL_ACCEPTED_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

interface LegalGateModalProps {
  onAcceptAndSetSail: () => void;
}

export const LegalGateModal: React.FC<LegalGateModalProps> = ({
  onAcceptAndSetSail,
}) => {
  const [viewingDoc, setViewingDoc] = useState<'TERMS' | 'PRIVACY' | null>(null);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-[#090E1A]">
      {/* Subtle Maritime Grid Backdrop */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.28), transparent 65%)',
        }}
      />

      <div className="relative z-10 w-full max-w-sm bg-[#131C2E] border-2 border-slate-700 rounded-2xl p-6 text-center shadow-2xl space-y-6">
        {/* Anchor Logo */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 border-2 border-amber-400/60 flex items-center justify-center shadow-lg">
          <Anchor className="w-9 h-9 text-amber-400" />
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-3xl font-bold text-white tracking-wider">
            WELCOME ABOARD, CAPTAIN
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Before you take command, please review our{' '}
            <button
              type="button"
              onClick={() => setViewingDoc('TERMS')}
              className="text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
            >
              Shipping Terms
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() => setViewingDoc('PRIVACY')}
              className="text-emerald-400 hover:text-emerald-300 underline font-semibold cursor-pointer"
            >
              Port Regulations (Privacy Policy)
            </button>
            .
          </p>
        </div>

        {viewingDoc && (
          <div className="text-left p-3.5 rounded-xl bg-slate-950/90 border border-slate-700 text-xs text-slate-300 space-y-2 max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5 font-bold text-white">
                {viewingDoc === 'TERMS' ? (
                  <>
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>Shipping Terms (Terms of Use)</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Port Regulations (Privacy Policy)</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {viewingDoc === 'TERMS' ? (
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Cargo Gridlock grants you a personal license to command the virtual
                shipping terminal. Harbor Credits (HC), Dock Equipment, and Container
                Skins are virtual port supplies with no real-world monetary redemption
                value. Harbor Master Pass subscriptions renew monthly unless cancelled via
                your device store settings.
              </p>
            ) : (
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Your Cargo Manifest progress, Captain&apos;s Rank, Consecutive Voyages,
                and Harbor Credits are stored locally on your vessel. Anonymous gameplay
                telemetry and optional rewarded broadcasts (AdMob) are only initialized
                after you accept these Port Regulations.
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            markLegalAccepted();
            onAcceptAndSetSail();
          }}
          className="w-full py-4 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.98] text-slate-950 font-display text-2xl font-bold tracking-wider rounded-xl shadow-xl cursor-pointer transition-all"
        >
          ACCEPT &amp; SET SAIL
        </button>
      </div>
    </div>
  );
};
