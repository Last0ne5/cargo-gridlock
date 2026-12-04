// Section 15 — Push Notification Permission Request (Earned after 1st Port Completion)
import React, { useState } from 'react';
import { Bell } from 'lucide-react';

const NOTIF_PERMISSION_KEY = 'notification_perm_status_v1';

export function shouldPromptForNotifications(): boolean {
  try {
    const status = localStorage.getItem(NOTIF_PERMISSION_KEY);
    if (status === 'granted' || status === 'denied') {
      return false;
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted' || Notification.permission === 'denied') {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestAndSchedulePortNotifications(
  currentStreak: number
): Promise<void> {
  const win = window as unknown as {
    Capacitor?: {
      Plugins?: {
        LocalNotifications?: {
          requestPermissions?: () => Promise<{ display: string }>;
          schedule?: (opts: {
            notifications: Array<{
              id: number;
              title: string;
              body: string;
              schedule: { at: Date; repeats?: boolean };
            }>;
          }) => Promise<unknown>;
        };
      };
    };
  };

  try {
    let granted = false;

    if (win.Capacitor?.Plugins?.LocalNotifications?.requestPermissions) {
      const res = await win.Capacitor.Plugins.LocalNotifications.requestPermissions();
      granted = res.display === 'granted';
    } else if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      granted = perm === 'granted';
    } else {
      granted = true;
    }

    localStorage.setItem(NOTIF_PERMISSION_KEY, granted ? 'granted' : 'denied');
    if (!granted) return;

    const now = new Date();

    // 1. Daily 10:00 AM local: "Your Daily Manifest is waiting, Captain!"
    const daily10am = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      10,
      0,
      0
    );
    if (daily10am.getTime() <= now.getTime()) {
      daily10am.setDate(daily10am.getDate() + 1);
    }

    // 2. Daily 20:00 PM local (if login streak > 3): "Don't break your voyage streak — set sail before midnight!"
    const daily20pm = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      20,
      0,
      0
    );
    if (daily20pm.getTime() <= now.getTime()) {
      daily20pm.setDate(daily20pm.getDate() + 1);
    }

    // 3. Every Monday 09:00 AM local: "Harbor League Week has reset — claim your position!"
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7 || 7;
    const monday9am = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntilMonday,
      9,
      0,
      0
    );

    const notificationsToSchedule: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; repeats?: boolean };
    }> = [
      {
        id: 8101,
        title: 'Cargo Gridlock — Daily Manifest',
        body: 'Your Daily Manifest is waiting, Captain!',
        schedule: { at: daily10am, repeats: true },
      },
      {
        id: 8103,
        title: 'Cargo Gridlock — Harbor League',
        body: 'Harbor League Week has reset — claim your position!',
        schedule: { at: monday9am, repeats: true },
      },
    ];

    if (currentStreak > 3) {
      notificationsToSchedule.push({
        id: 8102,
        title: 'Cargo Gridlock — Voyage Streak Alert',
        body: "Don't break your voyage streak — set sail before midnight!",
        schedule: { at: daily20pm, repeats: true },
      });
    }

    if (win.Capacitor?.Plugins?.LocalNotifications?.schedule) {
      await win.Capacitor.Plugins.LocalNotifications.schedule({
        notifications: notificationsToSchedule,
      });
    }
  } catch {
    // Ignore permission errors
  }
}

interface NotificationPermissionModalProps {
  currentStreak: number;
  onClose: () => void;
}

export const NotificationPermissionModal: React.FC<
  NotificationPermissionModalProps
> = ({ currentStreak, onClose }) => {
  const [busy, setBusy] = useState(false);

  const handleAllow = async () => {
    setBusy(true);
    await requestAndSchedulePortNotifications(currentStreak);
    setBusy(false);
    onClose();
  };

  const handleMaybeLater = () => {
    try {
      localStorage.setItem(NOTIF_PERMISSION_KEY, 'denied');
    } catch {
      // Ignore
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/90">
      <div className="w-full max-w-sm bg-[#141C2B] border-2 border-amber-400/70 rounded-2xl p-6 text-center shadow-2xl space-y-5">
        {/* Ship Bell Icon */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center shadow-md">
          <Bell className="w-8 h-8 text-amber-400 animate-bounce" />
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-3xl font-bold text-white tracking-wider">
            STAY ON WATCH, CAPTAIN
          </h2>
          <div className="text-left bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-2 text-xs text-slate-200">
            <div className="text-amber-300 font-semibold mb-1">Get notified when:</div>
            <div>• Your Daily Manifest resets</div>
            <div>• Your Voyage Streak is at risk</div>
            <div>• A new Harbor League week begins</div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleAllow}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-display text-xl font-bold tracking-wider rounded-xl shadow-lg cursor-pointer transition-all"
          >
            {busy ? 'ESTABLISHING SIGNAL...' : 'ALLOW NOTIFICATIONS'}
          </button>

          <button
            type="button"
            onClick={handleMaybeLater}
            className="text-xs text-slate-400 hover:text-white py-1.5 px-3 cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
};
