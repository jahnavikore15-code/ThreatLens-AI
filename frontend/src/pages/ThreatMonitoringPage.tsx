import React, { useState } from 'react';
import {
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  Radar,
  RefreshCw,
  Search,
  ShieldAlert,
  Siren,
  Unlock,
  X,
} from 'lucide-react';
import { SeverityBadge } from '../components/SeverityBadge';
import { EventMonitoringTable } from './DashboardPage';
import type { EventSearchParams, IngestEventPayload } from '../services/api';
import type { PaginatedEventsResponse, SecurityEvent, ThreatAlert } from '../types/threat';

interface Props {
  alerts: ThreatAlert[];
  response: PaginatedEventsResponse | null;
  filters: EventSearchParams;
  onChangeFilters: (next: EventSearchParams) => void;
  onRefresh: () => void;
  onInspectEvent: (event: SecurityEvent) => void;
  onInspectAlert: (alertId: string) => void;
  onIngestEvent: (payload: IngestEventPayload) => Promise<void>;
  onBlockIp: (ip: string) => Promise<void>;
  onUnblockIp: (ip: string) => Promise<void>;
  onAcknowledge: (alertId: string) => Promise<void>;
  busy: boolean;
}

export default function ThreatMonitoringPage({
  alerts,
  response,
  filters,
  onChangeFilters,
  onRefresh,
  onInspectEvent,
  onInspectAlert,
  onIngestEvent,
  onBlockIp,
  onUnblockIp,
  onAcknowledge,
  busy,
}: Props) {
  const [tab, setTab] = useState<'logs' | 'alerts'>('logs');
  const [sevAlertFilter, setSevAlertFilter] = useState<'all' | 'critical' | 'high'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<IngestEventPayload>({
    source_ip: '185.220.101.42',
    destination_ip: '10.0.1.15',
    event_type: 'login',
    username: 'admin',
    action: 'authenticate',
    status: 'failed',
    resource: '/login',
    location: 'Tor Exit Node',
    description: 'Manual SOC test event submission',
  });

  const events = response?.events || [];
  const page = response?.page || 1;
  const totalPages = response?.total_pages || 1;
  const total = response?.total || 0;

  const filteredAlerts = alerts.filter((a) =>
    sevAlertFilter === 'all' ? true : a.severity === sevAlertFilter
  );

  const updateField = <K extends keyof EventSearchParams>(key: K, val: EventSearchParams[K]) => {
    onChangeFilters({ ...filters, [key]: val, page: 1 });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onIngestEvent(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
            REAL-TIME TELEMETRY &amp; INCIDENT TRIAGE
          </div>
          <h1 className="text-2xl font-bold text-white">Threat Monitoring</h1>
          <p className="text-xs text-slate-400">
            Search live security logs, inspect correlated threat alerts, and ingest or block suspicious activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-slate-800 bg-[#081224] p-1">
            <button
              onClick={() => setTab('logs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'logs'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radar className="h-3.5 w-3.5" /> Live Logs ({total})
            </button>
            <button
              onClick={() => setTab('alerts')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'alerts'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Siren className="h-3.5 w-3.5" /> Active Alerts ({alerts.length})
            </button>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            <Plus className="h-4 w-4" /> Ingest Event
          </button>
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {tab === 'logs' ? (
        <>
          {/* Search & Multi-Filter Controls */}
          <section className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-4 md:grid-cols-2 xl:grid-cols-6">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#050c19] px-3 py-2 xl:col-span-2">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={filters.q || ''}
                onChange={(e) => updateField('q', e.target.value)}
                placeholder="Search username, IP, description, resource..."
                className="w-full bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#050c19] px-3 py-2">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={filters.severity || ''}
                onChange={(e) => updateField('severity', e.target.value)}
                className="w-full bg-transparent text-xs text-slate-200 outline-none"
              >
                <option value="" className="bg-slate-900">All Severities</option>
                <option value="low" className="bg-slate-900">Low</option>
                <option value="medium" className="bg-slate-900">Medium</option>
                <option value="high" className="bg-slate-900">High</option>
                <option value="critical" className="bg-slate-900">Critical</option>
              </select>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#050c19] px-3 py-2">
              <select
                value={filters.event_type || ''}
                onChange={(e) => updateField('event_type', e.target.value)}
                className="w-full bg-transparent text-xs text-slate-200 outline-none"
              >
                <option value="" className="bg-slate-900">All Event Types</option>
                <option value="login" className="bg-slate-900">login</option>
                <option value="privilege_escalation" className="bg-slate-900">privilege_escalation</option>
                <option value="admin_access" className="bg-slate-900">admin_access</option>
                <option value="data_exfiltration" className="bg-slate-900">data_exfiltration</option>
                <option value="malware" className="bg-slate-900">malware</option>
                <option value="port_scan" className="bg-slate-900">port_scan</option>
                <option value="file_access" className="bg-slate-900">file_access</option>
                <option value="api_request" className="bg-slate-900">api_request</option>
              </select>
            </div>

            <input
              value={filters.source_ip || ''}
              onChange={(e) => updateField('source_ip', e.target.value)}
              placeholder="Filter IP (e.g. 185.220.101.42)"
              className="rounded-xl border border-slate-700/80 bg-[#050c19] px-3 py-2 font-mono text-xs text-slate-100 outline-none placeholder:font-sans placeholder:text-slate-500"
            />

            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Start date"
                value={filters.start_date || ''}
                onChange={(e) => updateField('start_date', e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050c19] px-2.5 py-2 text-xs text-slate-200 outline-none"
              />
              <input
                type="date"
                aria-label="End date"
                value={filters.end_date || ''}
                onChange={(e) => updateField('end_date', e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050c19] px-2.5 py-2 text-xs text-slate-200 outline-none"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-bold text-white">{total} Matching Security Events</h2>
                {(filters.q ||
                  filters.severity ||
                  filters.event_type ||
                  filters.source_ip ||
                  filters.start_date ||
                  filters.end_date) && (
                  <button
                    onClick={() => onChangeFilters({ page: 1, page_size: filters.page_size || 15 })}
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    Clear filters
                  </button>
                )}
              </div>
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] text-cyan-300">
                {response?.data_source === 'elasticsearch' ? 'ELASTICSEARCH QUERY' : 'DEMO MEMORY QUERY'}
              </span>
            </div>

            <EventMonitoringTable events={events} onSelect={onInspectEvent} />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
              <span>
                Page <b className="text-white">{page}</b> of <b className="text-white">{totalPages}</b>
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => onChangeFilters({ ...filters, page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => onChangeFilters({ ...filters, page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#081224] p-1">
              {(['all', 'critical', 'high'] as const).map((key) => (
                <button
                  key={key}
                  onClick={() => setSevAlertFilter(key)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-[11px] uppercase transition ${
                    sevAlertFilter === key
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          {!filteredAlerts.length ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-[#081224]/70 py-16 text-center text-xs text-slate-400">
              No {sevAlertFilter === 'all' ? '' : sevAlertFilter} threat alerts detected yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredAlerts.map((alert) => (
                <article
                  key={alert.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-gradient-to-b from-[#0b182e] to-[#071020] p-5 shadow-lg transition hover:border-cyan-500/35"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/15 text-rose-400">
                        <ShieldAlert className="h-4 w-4" />
                      </div>
                      <div className="flex items-center gap-2">
                        {alert.acknowledged && (
                          <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                            ACK
                          </span>
                        )}
                        <SeverityBadge severity={alert.severity} />
                      </div>
                    </div>

                    <h2 className="mt-3 text-base font-bold text-white">{alert.title}</h2>
                    <div className="mt-1 flex items-center gap-2 font-mono text-xs text-cyan-300">
                      <span>{alert.source_ip}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-400">{alert.location}</span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs text-slate-400">{alert.description}</p>

                    <div className="mt-4">
                      <div className="mb-1 flex justify-between font-mono text-[11px]">
                        <span className="text-slate-400">Risk Score</span>
                        <span className="font-bold text-rose-300">{alert.risk_score}/100</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                          style={{ width: `${alert.risk_score}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        User: <b className="text-slate-200">{alert.username}</b>
                      </span>
                      <span>
                        Events: <b className="text-slate-200">{alert.count}</b>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={() => onInspectAlert(alert.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500"
                      >
                        Investigate <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      {alert.is_blocked ? (
                        <button
                          onClick={() => onUnblockIp(alert.source_ip)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <Unlock className="h-3.5 w-3.5" /> Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => onBlockIp(alert.source_ip)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Ban className="h-3.5 w-3.5" /> Block IP
                        </button>
                      )}
                      {!alert.acknowledged && (
                        <button
                          onClick={() => onAcknowledge(alert.id)}
                          title="Acknowledge alert"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Ingest Custom Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-[#081326] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Ingest Custom Security Event</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs text-slate-300">
                Source IP
                <input
                  required
                  value={form.source_ip}
                  onChange={(e) => setForm({ ...form, source_ip: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
              </label>
              <label className="text-xs text-slate-300">
                Username
                <input
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </label>
              <label className="text-xs text-slate-300">
                Event Type
                <select
                  value={form.event_type}
                  onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  <option value="login">login</option>
                  <option value="privilege_escalation">privilege_escalation</option>
                  <option value="data_exfiltration">data_exfiltration</option>
                  <option value="malware">malware</option>
                  <option value="port_scan">port_scan</option>
                  <option value="file_access">file_access</option>
                </select>
              </label>
              <label className="text-xs text-slate-300">
                Status
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  <option value="failed">failed</option>
                  <option value="success">success</option>
                  <option value="denied">denied</option>
                  <option value="blocked">blocked</option>
                </select>
              </label>
              <label className="text-xs text-slate-300">
                Resource
                <input
                  value={form.resource}
                  onChange={(e) => setForm({ ...form, resource: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
              </label>
              <label className="text-xs text-slate-300">
                Location
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </label>
              <label className="text-xs text-slate-300 sm:col-span-2">
                Description
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500"
                >
                  {busy ? 'Scoring...' : 'Submit & Score Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
