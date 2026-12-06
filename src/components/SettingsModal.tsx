import { useState } from 'react';
import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import type { AppSettings } from '../types/fitness';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetDemo: () => void;
  onResetSchedule: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetDemo,
  onResetSchedule,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 text-[#161618] shadow-2xl sm:p-6 dark:border-[#CEB888]/30 dark:bg-[#161618] dark:text-[#F5F5F5]">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-white/10">
          <h2 className="text-lg font-bold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-100 hover:text-[#161618] dark:text-[#9D9795] dark:hover:bg-white/10 dark:hover:text-[#F5F5F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Appearance */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#5A5755] dark:text-[#CEB888]">
              Appearance
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                    : 'border-neutral-300 bg-[#F7F7F8] text-[#161618] dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>Dark Mode</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.theme === 'light'
                    ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                    : 'border-neutral-300 bg-[#F7F7F8] text-[#161618] dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>Light Mode</span>
              </button>
            </div>
          </section>

          {/* Rest Timer Default */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#5A5755] dark:text-[#CEB888]">
              Default Rest Timer
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[60, 90, 120].map((secs) => (
                <button
                  key={secs}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, defaultRestSeconds: secs })}
                  className={`min-h-[42px] rounded-xl border font-mono text-xs font-semibold tabular-nums transition-colors ${
                    settings.defaultRestSeconds === secs
                      ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                      : 'border-neutral-300 bg-[#F7F7F8] text-[#161618] dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]'
                  }`}
                >
                  {secs}s
                </button>
              ))}
            </div>
          </section>

          {/* Demo & Schedule Reset */}
          <section className="space-y-4 border-t border-neutral-200 pt-4 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#161618] dark:text-[#F5F5F5]">
                  Reset Demo Workspace
                </div>
                <div className="text-[11px] text-[#5A5755] dark:text-[#9D9795]">
                  Clears logged sets, chats, and overrides, and restores the fresh 7-day demo week.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3 py-1.5 text-xs font-semibold text-[#161618] hover:border-[#DAAA00] dark:border-[#CEB888]/30 dark:bg-[#1F1F23] dark:text-[#CEB888] dark:hover:border-[#DAAA00]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#161618] dark:text-[#F5F5F5]">
                  Re-run 7-Day Onboarding Setup
                </div>
                <div className="text-[11px] text-[#5A5755] dark:text-[#9D9795]">
                  Clears your schedule, logs, and chats and opens the 7-day setup wizard.
                </div>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium dark:border-white/15"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSchedule();
                      onClose();
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Reset
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-500/30 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Schedule</span>
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
