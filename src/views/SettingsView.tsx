import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { storage, type AppSettings } from '../lib/storage';
import { PROVIDER_PRICING_PER_1M, SUPPORTED_LANGUAGES, TIMEZONES } from '../shared/constants';
import type { LanguageCode, ProviderHealth } from '../shared/schema';

interface SettingsViewProps {
  health: ProviderHealth | null;
  settings: AppSettings;
  onRefreshHealth: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onImportComplete: () => void;
  onWipeAll: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'err' | 'warn') => void;
}

export function SettingsView({
  health,
  settings,
  onRefreshHealth,
  onSaveSettings,
  onImportComplete,
  onWipeAll,
  onNotify,
}: SettingsViewProps) {
  const [postsPerMonth, setPostsPerMonth] = useState(20);
  const [usageBytes, setUsageBytes] = useState(() => storage.getUsageBytes());

  const avgInTokens = 850;
  const avgOutTokens = 750;
  const activeId = health?.activeProvider ?? 'local';
  const rates = PROVIDER_PRICING_PER_1M[activeId] ?? PROVIDER_PRICING_PER_1M.local;
  const estMonthlyUsd =
    ((postsPerMonth * avgInTokens) / 1_000_000) * rates.input +
    ((postsPerMonth * avgOutTokens) / 1_000_000) * rates.output;

  const handleExportBackup = () => {
    const json = storage.exportAll();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viral-linkedin-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Downloaded full local backup JSON.');
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = storage.importAll(text);
    if (res.ok) {
      setUsageBytes(storage.getUsageBytes());
      onImportComplete();
      onNotify('Backup restored from JSON.');
    } else {
      onNotify(res.error, 'err');
    }
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-slate-300" />
          Settings, AI Providers & Privacy
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Transparent server provider status, free-tier cost estimates, local-only storage controls, and backups.
        </p>
      </div>

      {/* Provider Status */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-400" />
            Server AI Providers
          </h2>
          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(health?.availableProviders ?? []).map((p) => {
            const isActive = health?.activeProvider === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  isActive
                    ? 'border-indigo-500/60 bg-indigo-950/30'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{p.label}</span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> ACTIVE
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] text-slate-400">{p.model}</p>
                <p className={`text-[11px] ${p.configured ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {p.configured ? 'Configured server-side' : 'Not configured in .env'}
                </p>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400">
          API keys stay strictly server-side (never exposed to browser JS). Rate limit: {health?.rateLimit.maxPerMin ?? 12} req/min · {health?.rateLimit.maxPerHour ?? 60} req/hr per client.
        </p>

        {/* Cost Estimator */}
        <div className="border-t border-slate-800 pt-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="cost-slider" className="text-slate-300">
              Estimated monthly volume: <strong>{postsPerMonth}</strong> posts/mo
            </label>
            <span className="font-mono font-bold text-emerald-300">
              ~${estMonthlyUsd.toFixed(4)} / month ({activeId})
            </span>
          </div>
          <input
            id="cost-slider"
            type="range"
            min={5}
            max={200}
            step={5}
            value={postsPerMonth}
            onChange={(e) => setPostsPerMonth(Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
          <p className="text-[11px] text-slate-500">{rates.note}</p>
        </div>
      </div>

      {/* Preferences */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label htmlFor="pref-tz" className="block text-slate-300 mb-1">Default Timezone</label>
          <select
            id="pref-tz"
            value={settings.defaultTimezone}
            onChange={(e) => onSaveSettings({ ...settings, defaultTimezone: e.target.value })}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>{tz.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pref-lang" className="block text-slate-300 mb-1">Default Input Language</label>
          <select
            id="pref-lang"
            value={settings.defaultLanguage}
            onChange={(e) =>
              onSaveSettings({ ...settings, defaultLanguage: e.target.value as LanguageCode })
            }
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-white"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.native})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Privacy & Data Ownership */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          Data Storage, Backups & Platform Boundaries
        </h2>
        <div className="text-xs text-slate-300 space-y-1.5">
          <p>
            <strong>Storage mode:</strong> Browser-local storage only (~{(usageBytes / 1024).toFixed(1)} KB used). There are no accounts, cloud backups, or cross-device sync in this zero-budget release.
          </p>
          <p>
            <strong>PDFs & Images:</strong> Certificate PDFs are parsed locally in your browser; raw uploaded images never leave your device.
          </p>
          <p>
            <strong>LinkedIn boundaries:</strong> This app never connects to your LinkedIn account, never scrapes LinkedIn profiles, never reads real LinkedIn analytics, and never auto-posts or sends messages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Full Backup JSON
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            Restore Backup JSON
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => handleImportBackup(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Erase ALL local history, journal entries, Brand Brain, Writing DNA, and calendar slots?')) {
                onWipeAll();
                setUsageBytes(0);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/50 px-3.5 py-2 text-xs font-medium text-rose-200 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All Local Data
          </button>
        </div>
      </div>
    </div>
  );
}
