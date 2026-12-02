import React, { useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  Shield,
  Sliders,
  Unlock,
} from 'lucide-react';
import type { BlockedIpRecord, ElasticStatus } from '../types/threat';

export interface AppSettingsState {
  pollIntervalMs: number;
  liveMonitoring: boolean;
  animationsEnabled: boolean;
  toastNotifications: boolean;
}

interface Props {
  settings: AppSettingsState;
  onUpdateSettings: (next: AppSettingsState) => void;
  elastic: ElasticStatus | null;
  aiProvider: string;
  blockedIps: BlockedIpRecord[];
  onBlockIp: (ip: string, reason: string) => Promise<void>;
  onUnblockIp: (ip: string) => Promise<void>;
  onCheckHealth: () => Promise<void>;
  busy: boolean;
}

export default function SettingsPage({
  settings,
  onUpdateSettings,
  elastic,
  aiProvider,
  blockedIps,
  onBlockIp,
  onUnblockIp,
  onCheckHealth,
  busy,
}: Props) {
  const [newIp, setNewIp] = useState('');
  const [newReason, setNewReason] = useState('Manual SOC blocklist entry');
  const [healthTested, setHealthTested] = useState(false);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIp.trim()) return;
    await onBlockIp(newIp.trim(), newReason.trim() || 'Blocked from Settings');
    setNewIp('');
  };

  const handleDiagnostic = async () => {
    await onCheckHealth();
    setHealthTested(true);
    setTimeout(() => setHealthTested(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
            PLATFORM CONFIGURATION &amp; PERIMETER CONTROLS
          </div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-xs text-slate-400">
            Inspect live Elasticsearch &amp; AI backend status, manage blocked IP addresses, and customize SOC interface preferences.
          </p>
        </div>

        <button
          onClick={handleDiagnostic}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
          {healthTested ? 'Connection Verified' : 'Run Backend Diagnostic'}
        </button>
      </div>

      {/* System Diagnostics */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-300">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                SEARCH &amp; STORAGE ENGINE
              </div>
              <h2 className="text-sm font-bold text-white">
                {elastic?.connected
                  ? 'Elasticsearch Connected'
                  : elastic?.configured
                  ? 'Elasticsearch Disconnected'
                  : 'Demo Memory Mode'}
              </h2>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-800/80 bg-[#050c19] p-3.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Mode</span>
              <span className="font-mono text-cyan-300">{elastic?.mode || 'demo-memory'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Target Index</span>
              <span className="font-mono text-slate-200">{elastic?.index || 'threatlens-events'}</span>
            </div>
            <div className="pt-1 text-[11px] text-slate-400">{elastic?.message}</div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Elasticsearch credentials are configured strictly on the backend in{' '}
            <code className="font-mono text-slate-300">backend/.env</code> and are never exposed to the browser.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-500/10 text-purple-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                AI THREAT EXPLANATION ENGINE
              </div>
              <h2 className="text-sm font-bold text-white">
                {aiProvider === 'openai' ? 'OpenAI API Active' : 'Rules-Based Analyst Fallback'}
              </h2>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-800/80 bg-[#050c19] p-3.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Active Provider</span>
              <span className="font-mono text-purple-300">{aiProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Fallback Guarantee</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> Enabled
              </span>
            </div>
            <div className="pt-1 text-[11px] text-slate-400">
              Add <code className="font-mono text-slate-300">OPENAI_API_KEY</code> in{' '}
              <code className="font-mono text-slate-300">backend/.env</code> to enable LLM-powered explanations.
            </div>
          </div>
        </div>
      </section>

      {/* Interface & Telemetry Preferences */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">Interface &amp; Telemetry Preferences</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ToggleCard
            icon={Activity}
            title="Live Telemetry Polling"
            description="Automatically refresh dashboard metrics and alerts."
            enabled={settings.liveMonitoring}
            onToggle={() =>
              onUpdateSettings({ ...settings, liveMonitoring: !settings.liveMonitoring })
            }
          />
          <ToggleCard
            icon={Shield}
            title="3D Animations & Particles"
            description="Enable continuous rotation, arcs, and sparkles on 3D scenes."
            enabled={settings.animationsEnabled}
            onToggle={() =>
              onUpdateSettings({ ...settings, animationsEnabled: !settings.animationsEnabled })
            }
          />
          <ToggleCard
            icon={Ban}
            title="Real-Time Toast Alerts"
            description="Show slide-in notifications for new high/critical threats."
            enabled={settings.toastNotifications}
            onToggle={() =>
              onUpdateSettings({ ...settings, toastNotifications: !settings.toastNotifications })
            }
          />

          <div className="rounded-xl border border-slate-800/80 bg-[#050c19] p-4">
            <div className="text-xs font-semibold text-white">Polling Interval</div>
            <p className="mt-1 text-[11px] text-slate-400">
              How often the UI fetches updated telemetry.
            </p>
            <select
              value={settings.pollIntervalMs}
              onChange={(e) =>
                onUpdateSettings({ ...settings, pollIntervalMs: Number(e.target.value) })
              }
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 outline-none"
            >
              <option value={5000}>Every 5 seconds</option>
              <option value={12000}>Every 12 seconds</option>
              <option value={30000}>Every 30 seconds</option>
            </select>
          </div>
        </div>
      </section>

      {/* Blocked IP Management */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">Blocked IP Address Manager</h2>
            <p className="text-xs text-slate-400">
              IPs blocked here are tracked by the backend and immediately increase risk scores if new traffic arrives.
            </p>
          </div>
          <span className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] text-rose-300">
            {blockedIps.length} BLOCKED
          </span>
        </div>

        <form onSubmit={handleAddBlock} className="mb-4 flex flex-wrap gap-2.5">
          <input
            required
            value={newIp}
            onChange={(e) => setNewIp(e.target.value)}
            placeholder="IP address to block (e.g. 185.220.101.42)"
            className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-[#050c19] px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-500"
          />
          <input
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
            placeholder="Reason"
            className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-[#050c19] px-3 py-2 text-xs text-white outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-600/80 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <Ban className="h-3.5 w-3.5" /> Block IP
          </button>
        </form>

        {blockedIps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
            No blocked IP addresses configured.
          </div>
        ) : (
          <div className="space-y-2">
            {blockedIps.map((item) => (
              <div
                key={item.ip}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#050c19] px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-rose-300">{item.ip}</span>
                  <span className="mx-2 text-slate-600">•</span>
                  <span className="text-slate-300">{item.reason}</span>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                    Blocked at {new Date(item.blocked_at).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={() => onUnblockIp(item.ip)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Unlock className="h-3.5 w-3.5" /> Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ToggleCard({
  icon: Icon,
  title,
  description,
  enabled,
  onToggle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#050c19] p-4">
      <div>
        <div className="flex items-center justify-between">
          <Icon className="h-4 w-4 text-cyan-400" />
          <button
            type="button"
            onClick={onToggle}
            className={`relative h-5 w-10 rounded-full transition ${
              enabled ? 'bg-cyan-500' : 'bg-slate-700'
            }`}
            aria-label={`Toggle ${title}`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
                enabled ? 'left-5' : 'left-0.5'
              }`}
            />
          </button>
        </div>
        <div className="mt-3 text-xs font-semibold text-white">{title}</div>
        <p className="mt-1 text-[11px] text-slate-400">{description}</p>
      </div>
    </div>
  );
}
