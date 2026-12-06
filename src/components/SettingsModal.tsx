import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, FlaskConical, Loader2, Moon, RotateCcw, Sun, X, XCircle } from 'lucide-react';
import type { AppSettings } from '../types/fitness';
import { parseJsonResponse } from '../utils/api';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetDemo: () => void;
  onResetSchedule: () => void;
  onClose: () => void;
}

interface SciteTestResult {
  connected: boolean;
  httpStatus: number;
  endpointUsed: string;
  preview: string;
  error?: string;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetDemo,
  onResetSchedule,
  onClose,
}: SettingsModalProps) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<SciteTestResult | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleTestScite = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.sciteApiKeyOverride.trim()) {
        headers['x-scite-api-key'] = settings.sciteApiKeyOverride.trim();
      }
      if (settings.sciteEndpointUrl.trim()) {
        headers['x-scite-endpoint'] = settings.sciteEndpointUrl.trim();
      }

      const res = await fetch('/api/scite', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: 'creatine supplementation resistance training', limit: 2 }),
      });
      const data = await parseJsonResponse<SciteTestResult>(res);
      setTestResult(data);
    } catch (err) {
      setTestResult({
        connected: false,
        httpStatus: 0,
        endpointUsed: settings.sciteEndpointUrl,
        preview: err instanceof Error ? err.message : 'Request failed',
        error: 'Network error testing Scite endpoint',
      });
    } finally {
      setTesting(false);
    }
  };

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

          {/* Scite Literature Integration */}
          <section className="space-y-3 border-t border-neutral-200 pt-4 dark:border-white/10">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5A5755] dark:text-[#CEB888]">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Scite Literature Proxy</span>
              </h3>
              <p className="mt-1 text-xs text-[#5A5755] dark:text-[#9D9795]">
                Server reads <code className="font-mono">SCITE_API_KEY</code> by default. Use these
                optional overrides to test a Scite key or endpoint directly.
              </p>
            </div>

            <div>
              <label
                htmlFor="scite-key-override"
                className="mb-1 block text-xs font-medium text-[#5A5755] dark:text-[#9D9795]"
              >
                Scite API Key Test Override (Optional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="scite-key-override"
                  type={showKey ? 'text' : 'password'}
                  value={settings.sciteApiKeyOverride}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, sciteApiKeyOverride: e.target.value })
                  }
                  placeholder="Uses server SCITE_API_KEY when blank"
                  className="min-h-[42px] flex-1 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3 text-xs font-mono text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'Hide Scite key' : 'Show Scite key'}
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-neutral-300 bg-[#F7F7F8] text-[#5A5755] dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#9D9795]"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="scite-endpoint-url"
                className="mb-1 block text-xs font-medium text-[#5A5755] dark:text-[#9D9795]"
              >
                Scite Endpoint URL
              </label>
              <input
                id="scite-endpoint-url"
                type="url"
                value={settings.sciteEndpointUrl}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, sciteEndpointUrl: e.target.value })
                }
                placeholder="https://api.scite.ai/api_partner/search"
                className="min-h-[42px] w-full rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3 text-xs font-mono text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
              />
            </div>

            <button
              type="button"
              onClick={handleTestScite}
              disabled={testing}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#DAAA00] px-4 py-2 text-xs font-semibold text-black hover:bg-[#c59a00] disabled:opacity-60"
            >
              {testing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Testing Connection...</span>
                </>
              ) : (
                <span>Test Scite Connection</span>
              )}
            </button>

            {testResult && (
              <div
                data-testid="scite-test-result"
                className="rounded-xl border border-neutral-200 bg-[#F7F7F8] p-3 text-xs dark:border-white/15 dark:bg-[#0B0B0C]"
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span className="flex items-center gap-1.5">
                    {testResult.connected ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-amber-500" />
                    )}
                    <span>{testResult.connected ? 'Connected' : 'Not Connected'}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#9A8048] dark:text-[#CEB888]">
                    HTTP {testResult.httpStatus}
                  </span>
                </div>
                <pre className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-[#5A5755] dark:text-[#9D9795]">
                  {testResult.preview || testResult.error}
                </pre>
              </div>
            )}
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
