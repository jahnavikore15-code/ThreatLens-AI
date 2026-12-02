import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  ArrowUpRight,
  Ban,
  Database,
  Flame,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import CyberShieldScene from '../components/three/CyberShieldScene';
import ThreatGlobeScene from '../components/three/ThreatGlobeScene';
import { SeverityBadge } from '../components/SeverityBadge';
import type { DashboardStats, GlobeThreatNode, SecurityEvent } from '../types/threat';
import type { PageKey } from '../components/Layout';

interface Props {
  stats: DashboardStats | null;
  events: SecurityEvent[];
  busy: boolean;
  liveMonitoring: boolean;
  animationsEnabled: boolean;
  onToggleLive: () => void;
  onGenerateDemo: (scenario?: string) => void;
  onLoadSamples: () => void;
  onNavigate: (page: PageKey) => void;
  onInspectEvent: (event: SecurityEvent) => void;
  onFilterByIp: (ip: string) => void;
}

const PIE_COLORS = ['#22d3ee', '#a855f7', '#f59e0b', '#f43f5e'];

export default function DashboardPage({
  stats,
  events,
  busy,
  liveMonitoring,
  animationsEnabled,
  onToggleLive,
  onGenerateDemo,
  onLoadSamples,
  onNavigate,
  onInspectEvent,
  onFilterByIp,
}: Props) {
  const sev = stats?.severity_breakdown || { low: 0, medium: 0, high: 0, critical: 0 };
  const pieData = [
    { name: 'Low', value: sev.low },
    { name: 'Medium', value: sev.medium },
    { name: 'High', value: sev.high },
    { name: 'Critical', value: sev.critical },
  ];

  const isElastic = stats?.data_source === 'elasticsearch';
  const threatLevel: 'normal' | 'elevated' | 'critical' =
    (stats?.critical_threats ?? 0) > 0
      ? 'critical'
      : (stats?.high_risk_activities ?? 0) > 0
      ? 'elevated'
      : 'normal';

  return (
    <div className="space-y-6">
      {/* Hero Section with 3D Shield Centerpiece */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="cyber-grid-bg relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-[#07142b] via-[#050d1d] to-[#110c2b] p-6 shadow-neon-cyan sm:p-8"
      >
        {/* Ambient radial accents */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-purple-600/10 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1 font-mono text-[10px] tracking-widest text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-POWERED CYBER THREAT DETECTION
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Autonomous{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Cyber Shield
              </span>{' '}
              &amp; Threat Intelligence
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              Continuously inspect security telemetry, score brute-force and anomalous access
              patterns in real time, hunt logs with Elasticsearch, and investigate incidents with AI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onGenerateDemo('mixed')}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-neon-cyan transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                {busy ? 'Generating Telemetry...' : 'Generate Synthetic Threats'}
              </button>
              <button
                onClick={onLoadSamples}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/15 px-4 py-2.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/25 disabled:opacity-60"
              >
                <Database className="h-4 w-4" />
                Load Sample Logs
              </button>
              <button
                onClick={() => onNavigate('monitoring')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
              >
                Open Threat Monitoring <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${isElastic ? 'bg-emerald-400' : 'bg-amber-400'}`}
                />
                {isElastic ? 'Elasticsearch Live' : 'Demo Memory Store'}
              </span>
              <span>•</span>
              <span
                className={
                  threatLevel === 'critical'
                    ? 'text-rose-300'
                    : threatLevel === 'elevated'
                    ? 'text-amber-300'
                    : 'text-cyan-300'
                }
              >
                Shield Status: {threatLevel.toUpperCase()}
              </span>
            </div>
          </div>

          {/* 3D Hero Cyber Shield */}
          <div className="relative rounded-2xl border border-cyan-500/25 bg-[#040a17]/75 p-2 shadow-inner lg:col-span-6">
            <CyberShieldScene
              height={360}
              threatLevel={threatLevel}
              animationsEnabled={animationsEnabled}
            />
            <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between font-mono text-[10px]">
              <span className="rounded border border-cyan-500/30 bg-slate-950/80 px-2 py-0.5 text-cyan-300">
                DEFENSE SHIELD CORE · INTERACTIVE
              </span>
              <span className="rounded border border-purple-500/30 bg-slate-950/80 px-2 py-0.5 text-purple-300">
                HOVER &amp; DRAG TO ORBIT
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 5 Core Security Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          icon={Activity}
          label="Total Security Events"
          value={stats?.total_events ?? 0}
          note={isElastic ? 'Indexed in Elasticsearch' : 'Stored in demo memory'}
          accent="cyan"
        />
        <KpiCard
          icon={AlertOctagon}
          label="Critical Threats"
          value={stats?.critical_threats ?? 0}
          note="Risk score 85–100"
          accent="red"
        />
        <KpiCard
          icon={Flame}
          label="High-Risk Activities"
          value={stats?.high_risk_activities ?? 0}
          note="High + Critical severity"
          accent="amber"
        />
        <KpiCard
          icon={Ban}
          label="Blocked IP Addresses"
          value={stats?.blocked_ips_count ?? 0}
          note="Active perimeter blocks"
          accent="purple"
        />
        <KpiCard
          icon={ShieldCheck}
          label="Threat Detection %"
          value={`${stats?.threat_detection_percentage ?? 0}%`}
          note="Events flagged (score ≥ 35)"
          accent="blue"
        />
      </section>

      {/* Interactive 3D Globe + Severity Breakdown */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
                GLOBAL THREAT TOPOLOGY
              </div>
              <h2 className="text-base font-bold text-white">Interactive 3D Threat Globe</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Critical
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-cyan-400" /> Normal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> SOC Hub
              </span>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#040a16]">
            <ThreatGlobeScene
              threats={stats?.globe_threats || []}
              height={320}
              animationsEnabled={animationsEnabled}
              onSelectThreat={(node: GlobeThreatNode) => onFilterByIp(node.ip)}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5 lg:col-span-5">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-purple-400">
              RISK DISTRIBUTION
            </div>
            <h2 className="text-base font-bold text-white">Severity Breakdown</h2>
          </div>

          <div className="my-4 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-48 w-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#091529',
                      border: '1px solid #1e3a5f',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-white">{stats?.total_events ?? 0}</span>
                <span className="font-mono text-[10px] text-slate-400">EVENTS</span>
              </div>
            </div>

            <div className="grid w-full gap-2.5">
              {pieData.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: PIE_COLORS[idx] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-mono font-semibold text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
            <span>
              Active correlated incidents: <b className="text-white">{stats?.total_alerts ?? 0}</b>
            </span>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Security Analytics <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Security Event Monitoring Table */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
              LIVE STREAM TELEMETRY
            </div>
            <h2 className="text-base font-bold text-white">Recent Security Events</h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleLive}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                liveMonitoring
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {liveMonitoring ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {liveMonitoring ? 'Live Polling ON' : 'Polling Paused'}
            </button>
            <button
              onClick={() => onNavigate('monitoring')}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              Full Threat Monitoring <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <EventMonitoringTable events={events.slice(0, 8)} onSelect={onInspectEvent} />
      </section>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  note,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  note: string;
  accent: 'cyan' | 'red' | 'amber' | 'purple' | 'blue';
}) {
  const accentMap = {
    cyan: 'border-cyan-500/30 text-cyan-300 bg-cyan-500/10',
    red: 'border-rose-500/35 text-rose-300 bg-rose-500/10',
    amber: 'border-amber-500/35 text-amber-300 bg-amber-500/10',
    purple: 'border-purple-500/35 text-purple-300 bg-purple-500/10',
    blue: 'border-blue-500/35 text-blue-300 bg-blue-500/10',
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.15 }}
      className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-[#0b182e] to-[#071020] p-4 shadow-lg transition hover:border-cyan-500/40"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${accentMap[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-white">{value}</div>
      <div className="mt-1 text-[11px] text-slate-500">{note}</div>
    </motion.div>
  );
}

export function EventMonitoringTable({
  events,
  onSelect,
}: {
  events: SecurityEvent[];
  onSelect: (event: SecurityEvent) => void;
}) {
  if (!events.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 py-12 text-center text-xs text-slate-400">
        No security events recorded yet. Click <b className="text-cyan-300">Generate Synthetic Threats</b> or{' '}
        <b className="text-purple-300">Load Sample Logs</b> to start monitoring.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <th className="px-3 py-3">Timestamp</th>
            <th className="px-3 py-3">Event Type</th>
            <th className="px-3 py-3">Source IP</th>
            <th className="px-3 py-3">User</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Severity</th>
            <th className="px-3 py-3">Risk Score</th>
            <th className="px-3 py-3 text-right">Investigate</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {events.map((ev) => (
            <tr
              key={ev.id}
              onClick={() => onSelect(ev)}
              className="cursor-pointer transition hover:bg-cyan-500/5"
            >
              <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] text-slate-400">
                {new Date(ev.timestamp).toLocaleString()}
              </td>
              <td className="px-3 py-3">
                <div className="font-semibold text-slate-100">{ev.event_type}</div>
                <div className="max-w-[200px] truncate text-[11px] text-slate-500">{ev.resource}</div>
              </td>
              <td className="whitespace-nowrap px-3 py-3 font-mono text-cyan-300">
                {ev.source_ip}
                {ev.blocked && (
                  <span className="ml-2 rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] text-rose-300">
                    BLOCKED
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-slate-200">{ev.username}</td>
              <td className="whitespace-nowrap px-3 py-3">
                <span
                  className={`font-mono text-[11px] uppercase ${
                    ev.status === 'failed' || ev.status === 'denied'
                      ? 'text-rose-400'
                      : ev.status === 'blocked'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {ev.status}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-3">
                <SeverityBadge severity={ev.severity} />
              </td>
              <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-slate-100">
                {ev.risk_score}/100
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400">
                  Inspect <ArrowUpRight className="h-3 w-3" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
