import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import type { AnalyticsResponse } from '../types/threat';

interface Props {
  analytics: AnalyticsResponse | null;
  hours: number;
  onChangeHours: (h: number) => void;
  onRefresh: () => void;
}

export default function AnalyticsPage({
  analytics,
  hours,
  onChangeHours,
  onRefresh,
}: Props) {
  const timeline = analytics?.timeline || [];
  const eventTypes = analytics?.event_types || [];
  const threatVectors = analytics?.threat_vectors || [];
  const topIps = analytics?.top_source_ips || [];
  const riskDist = analytics?.risk_distribution || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
            TELEMETRY INTELLIGENCE & TRENDS
          </div>
          <h1 className="text-2xl font-bold text-white">Security Analytics</h1>
          <p className="text-xs text-slate-400">
            Aggregated threat trends, attack vectors, and risk distributions computed by{' '}
            {analytics?.data_source === 'elasticsearch' ? 'Elasticsearch Aggregations' : 'Demo Analytics Engine'}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-800 bg-[#081224] p-1">
            {[1, 6, 24, 168].map((h) => (
              <button
                key={h}
                onClick={() => onChangeHours(h)}
                className={`rounded-lg px-3 py-1.5 font-mono text-[11px] transition ${
                  hours === h
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {h === 168 ? '7D' : `${h}H`}
              </button>
            ))}
          </div>
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:border-cyan-500/40"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Main Trend Area Chart */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
              VOLUME & ESCALATION
            </div>
            <h2 className="text-base font-bold text-white">Event vs Threat Timeline</h2>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400" /> Total Events
            </span>
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> High/Critical Threats
            </span>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline}>
              <defs>
                <linearGradient id="anaEvents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="anaThreats" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#13233d" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#091529',
                  border: '1px solid #1e3a5f',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Area type="monotone" dataKey="events" stroke="#22d3ee" fill="url(#anaEvents)" strokeWidth={2} />
              <Area type="monotone" dataKey="threats" stroke="#f43f5e" fill="url(#anaThreats)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <h2 className="mb-4 text-sm font-bold text-white">Event Types Distribution</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eventTypes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#13233d" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#091529',
                    border: '1px solid #1e3a5f',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <h2 className="mb-4 text-sm font-bold text-white">Risk Score Histogram</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#13233d" />
                <XAxis dataKey="range" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#091529',
                    border: '1px solid #1e3a5f',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#a855f7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Top Offending IPs + Threat Vectors */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <h2 className="mb-3 text-sm font-bold text-white">Top Source IPs by Risk</h2>
          {topIps.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No source IP telemetry yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topIps.map((row) => (
                <div
                  key={row.ip}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#050c19] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-cyan-300">{row.ip}</span>
                    {row.blocked && (
                      <span className="ml-2 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] text-rose-300">
                        BLOCKED
                      </span>
                    )}
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {row.count} events · Avg risk {row.avg_risk}
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-rose-300">
                    {row.max_risk}/100
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
          <h2 className="mb-3 text-sm font-bold text-white">Triggered Detection Vectors</h2>
          {threatVectors.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No threat vectors triggered yet.</p>
          ) : (
            <div className="space-y-2.5">
              {threatVectors.map((vec) => (
                <div
                  key={vec.tag}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#050c19] px-3.5 py-2.5 text-xs"
                >
                  <span className="capitalize text-slate-200">{vec.tag}</span>
                  <span className="rounded-md border border-purple-500/35 bg-purple-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-purple-200">
                    {vec.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
