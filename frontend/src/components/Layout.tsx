import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BrainCircuit,
  Database,
  LayoutDashboard,
  Menu,
  Radar,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import type { ElasticStatus, ThreatAlert } from '../types/threat';

export type PageKey = 'dashboard' | 'monitoring' | 'analytics' | 'investigation' | 'settings';

interface LayoutProps {
  page: PageKey;
  setPage: (p: PageKey) => void;
  elastic: ElasticStatus | null;
  alerts: ThreatAlert[];
  onSelectAlert: (alertId: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  key: PageKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'monitoring', label: 'Threat Monitoring', icon: Radar },
  { key: 'analytics', label: 'Security Analytics', icon: BarChart3 },
  { key: 'investigation', label: 'Threat Investigation', icon: BrainCircuit },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function Layout({
  page,
  setPage,
  elastic,
  alerts,
  onSelectAlert,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const unreadAlerts = alerts.filter((a) => !a.acknowledged);
  const isEsConnected = Boolean(elastic?.connected);
  const isEsError = Boolean(elastic?.configured && !elastic?.connected);

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1.5">
      {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
        const active = page === key;
        return (
          <button
            key={key}
            onClick={() => {
              setPage(key);
              onNavigate?.();
            }}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all duration-200 ${
              active
                ? 'border border-cyan-500/45 bg-gradient-to-r from-cyan-500/20 via-blue-500/10 to-transparent text-cyan-200 shadow-neon-cyan'
                : 'border border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900/80 hover:text-slate-100'
            }`}
          >
            <Icon
              className={`h-4 w-4 transition-colors ${
                active ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-300'
              }`}
            />
            <span className="flex-1">{label}</span>
            {key === 'monitoring' && unreadAlerts.length > 0 && (
              <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                {unreadAlerts.length}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#040914] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800/80 bg-[#060d1b]/95 px-4 py-5 backdrop-blur-xl lg:flex">
        <button
          onClick={() => setPage('dashboard')}
          className="mb-8 flex items-center gap-3 px-2 text-left transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 shadow-neon-cyan">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wider text-white">THREATLENS AI</div>
            <div className="font-mono text-[9px] tracking-[0.2em] text-cyan-400/80">
              CYBER DEFENSE CORE
            </div>
          </div>
        </button>

        <div className="mb-3 px-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-slate-500">
          NAVIGATION
        </div>
        {renderNav()}

        {/* Data Source Indicator */}
        <div className="mt-auto space-y-3">
          <button
            onClick={() => setPage('settings')}
            className={`w-full rounded-xl border p-3 text-left transition hover:brightness-110 ${
              isEsConnected
                ? 'border-emerald-500/35 bg-emerald-500/10'
                : isEsError
                ? 'border-rose-500/40 bg-rose-500/10'
                : 'border-amber-500/30 bg-amber-500/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <Database
                className={`h-4 w-4 ${
                  isEsConnected ? 'text-emerald-400' : isEsError ? 'text-rose-400' : 'text-amber-400'
                }`}
              />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                {isEsConnected
                  ? 'Elasticsearch Live'
                  : isEsError
                  ? 'Elasticsearch Error'
                  : 'Demo Memory Mode'}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              {isEsConnected
                ? `Index: ${elastic?.index}`
                : isEsError
                ? elastic?.message
                : 'Non-persistent demo store. Click to view connection settings.'}
            </p>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-slate-800 bg-[#060d1b] px-4 py-5">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-cyan-300" />
                <span className="text-sm font-bold tracking-wider">THREATLENS AI</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#060d1b]/80 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden font-mono text-[10px] tracking-[0.16em] text-slate-500 sm:inline">
                THREATLENS AI
              </span>
              <span className="hidden text-slate-700 sm:inline">/</span>
              <span className="font-semibold text-slate-100">
                {NAV_ITEMS.find((n) => n.key === page)?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setPage('settings')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider transition hover:brightness-110 ${
                isEsConnected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : isEsError
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isEsConnected
                    ? 'animate-pulse bg-emerald-400'
                    : isEsError
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
                }`}
              />
              {isEsConnected ? 'ELASTICSEARCH' : isEsError ? 'ES DISCONNECTED' : 'DEMO MODE'}
            </button>

            <span className="hidden items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] text-cyan-300 sm:inline-flex">
              <Activity className="h-3 w-3 animate-pulse" /> TELEMETRY LIVE
            </span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded-lg border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
                aria-label="Recent threat notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 font-mono text-[9px] font-bold text-white">
                    {unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-800 bg-[#081224] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Active Threat Notifications
                    </span>
                    <button
                      onClick={() => {
                        setBellOpen(false);
                        setPage('monitoring');
                      }}
                      className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      Open Monitoring
                    </button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {alerts.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No active high-risk alerts yet.
                      </p>
                    ) : (
                      alerts.slice(0, 5).map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            setBellOpen(false);
                            onSelectAlert(a.id);
                          }}
                          className="w-full rounded-lg border border-slate-800/80 bg-slate-900/70 p-2.5 text-left transition hover:border-cyan-500/40"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[11px] font-semibold text-cyan-300">
                              {a.source_ip}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-rose-400">
                              {a.risk_score}/100
                            </span>
                          </div>
                          <div className="mt-1 truncate text-xs text-slate-200">{a.title}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-8">{children}</main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-4 py-4 font-mono text-[10px] tracking-wider text-slate-500 sm:px-8">
          <span>THREATLENS AI • INTELLIGENT CYBER THREAT DETECTION</span>
          <span>
            STORAGE: {isEsConnected ? `ELASTICSEARCH (${elastic?.index})` : 'DEMO MEMORY MODE'}
          </span>
        </footer>
      </div>
    </div>
  );
}
