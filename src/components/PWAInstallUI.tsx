import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, Share, PlusSquare, X, WifiOff } from 'lucide-react';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={
          compact
            ? 'px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 rounded-lg text-xs font-semibold text-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'px-4 py-3.5 bg-slate-900/90 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0'
        }
        title="Install Cargo Gridlock on your mobile home screen or desktop"
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : (
          <Download className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        <span>{compact ? 'Install App' : 'Install Mobile App'}</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#141C2B] border border-slate-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-emerald-400" />
                <h3 className="font-display text-lg font-bold tracking-wide text-white">
                  INSTALL CARGO GRIDLOCK APP
                </h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                aria-label="Close installation guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Add <strong>Cargo Gridlock</strong> to your mobile home screen for fullscreen
              standalone gameplay, instant touch response, and offline play:
            </p>

            <div className="space-y-3 bg-slate-900/90 border border-slate-800 rounded-lg p-4 text-xs text-slate-200">
              <div className="flex items-start gap-3">
                <Share className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">iOS Safari (iPhone / iPad):</span> Tap
                  the <strong>Share</strong> button in the browser bar, then tap{' '}
                  <strong>Add to Home Screen</strong>.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <PlusSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Android Chrome / Desktop:</span> Open
                  this URL in your main browser tab (outside preview frames) and tap{' '}
                  <strong>Install App</strong> or <strong>Add to Home Screen</strong> from the menu.
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Playing from cached mobile app storage</span>
    </div>
  );
};
