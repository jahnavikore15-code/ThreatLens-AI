import React from 'react';
import {
  Ban,
  BrainCircuit,
  Clock3,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { SeverityBadge } from '../components/SeverityBadge';
import type { AiExplanation, SecurityEvent, ThreatAlert } from '../types/threat';

interface Props {
  alerts: ThreatAlert[];
  selectedAlertId: string;
  selectedEvent: SecurityEvent | null;
  onSelectAlert: (id: string) => void;
  onClearEvent: () => void;
  explanation: AiExplanation | null;
  onGenerateExplanation: () => void;
  onBlockIp: (ip: string) => Promise<void>;
  onUnblockIp: (ip: string) => Promise<void>;
  busy: boolean;
}

export default function ThreatDetailsPage({
  alerts,
  selectedAlertId,
  selectedEvent,
  onSelectAlert,
  onClearEvent,
  explanation,
  onGenerateExplanation,
  onBlockIp,
  onUnblockIp,
  busy,
}: Props) {
  const activeAlert = alerts.find((a) => a.id === selectedAlertId) || alerts[0] || null;

  // Determine whether we are inspecting a specific SecurityEvent or a grouped ThreatAlert
  const mode: 'event' | 'alert' | 'empty' = selectedEvent
    ? 'event'
    : activeAlert
    ? 'alert'
    : 'empty';

  if (mode === 'empty') {
    return (
      <div className="space-y-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-purple-400">
            THREAT DETAILS & AI EXPLANATION
          </div>
          <h1 className="text-2xl font-bold text-white">Threat Details</h1>
        </div>
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#081224]/70 py-16 text-center text-xs text-slate-400">
          Select an event from the Dashboard / Log Explorer or generate demo threats to inspect risk scoring and AI explanations.
        </div>
      </div>
    );
  }

  const title =
    mode === 'event' && selectedEvent
      ? `${selectedEvent.event_type.replace('_', ' ')} Event`
      : activeAlert!.title;
  const riskScore =
    mode === 'event' && selectedEvent ? selectedEvent.risk_score : activeAlert!.risk_score;
  const severity =
    mode === 'event' && selectedEvent ? selectedEvent.severity : activeAlert!.severity;
  const sourceIp =
    mode === 'event' && selectedEvent ? selectedEvent.source_ip : activeAlert!.source_ip;
  const destIp =
    mode === 'event' && selectedEvent
      ? selectedEvent.destination_ip
      : activeAlert!.destination_ip;
  const username =
    mode === 'event' && selectedEvent ? selectedEvent.username : activeAlert!.username;
  const location =
    mode === 'event' && selectedEvent ? selectedEvent.location : activeAlert!.location;
  const isBlocked =
    mode === 'event' && selectedEvent ? selectedEvent.blocked : activeAlert!.is_blocked;
  const tags =
    mode === 'event' && selectedEvent ? selectedEvent.threat_tags : activeAlert!.threat_tags;
  const evidence =
    mode === 'event' && selectedEvent ? [selectedEvent] : activeAlert!.evidence;
  const ruleBreakdown =
    mode === 'event' && selectedEvent
      ? selectedEvent.rule_breakdown || []
      : activeAlert!.evidence[0]?.rule_breakdown || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-purple-400">
            AI-ASSISTED THREAT INVESTIGATION
          </div>
          <h1 className="text-2xl font-bold text-white">Threat Investigation</h1>
          <p className="text-xs text-slate-400">
            Transparent rule-based risk score breakdown paired with AI-generated threat explanation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'event' && activeAlert && (
            <button
              onClick={onClearEvent}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:border-cyan-500/40"
            >
              Switch to Correlated Alert
            </button>
          )}
          {alerts.length > 0 && (
            <select
              value={activeAlert?.id || ''}
              onChange={(e) => {
                onClearEvent();
                onSelectAlert(e.target.value);
              }}
              className="rounded-xl border border-slate-700 bg-[#081224] px-3 py-2 text-xs text-slate-200 outline-none"
            >
              {alerts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.source_ip} · {a.severity.toUpperCase()} ({a.risk_score}/100)
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Risk Score, Rule Breakdown & Evidence */}
        <section className="space-y-5 rounded-2xl border border-slate-800/90 bg-[#081224]/90 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                {mode === 'event' ? 'SINGLE EVENT RECORD' : 'CORRELATED INCIDENT'}
              </div>
              <h2 className="mt-1 text-lg font-bold capitalize text-white">{title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <SeverityBadge severity={severity} />
              {isBlocked ? (
                <button
                  onClick={() => onUnblockIp(sourceIp)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                >
                  <Unlock className="h-3.5 w-3.5" /> Unblock IP
                </button>
              ) : (
                <button
                  onClick={() => onBlockIp(sourceIp)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Ban className="h-3.5 w-3.5" /> Block {sourceIp}
                </button>
              )}
            </div>
          </div>

          {/* Score + Metadata */}
          <div className="grid items-center gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-[#050c19] p-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-rose-500/70 bg-rose-500/10 font-mono text-lg font-bold text-white"
              >
                {riskScore}
              </div>
              <div>
                <div className="font-mono text-[10px] text-slate-400">RISK SCORE</div>
                <div className="text-xl font-bold text-white">{riskScore} / 100</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:col-span-2">
              <Meta label="Source IP" value={sourceIp} mono />
              <Meta label="Destination IP" value={destIp} mono />
              <Meta label="Username" value={username} />
              <Meta label="Location" value={location} />
            </div>
          </div>

          {/* Threat Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-purple-500/35 bg-purple-500/10 px-2.5 py-1 font-mono text-[10px] text-purple-200"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* Scoring Rule Breakdown */}
          <div>
            <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Detection Rule Breakdown
            </h3>
            {ruleBreakdown.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-[#050c19] p-3 text-xs text-slate-400">
                Baseline telemetry — no high-risk detection rules triggered.
              </p>
            ) : (
              <div className="space-y-2">
                {ruleBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#050c19] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-cyan-300">{item.rule}</div>
                      <div className="text-[11px] text-slate-400">{item.detail}</div>
                    </div>
                    <span className="shrink-0 rounded-md bg-rose-500/15 px-2 py-1 font-mono text-xs font-bold text-rose-300">
                      +{item.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Evidence Timeline */}
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Clock3 className="h-3.5 w-3.5 text-cyan-400" /> Evidence Timeline ({evidence.length})
            </div>
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {evidence.map((ev, i) => (
                <div
                  key={ev.id || i}
                  className="rounded-xl border border-slate-800/80 bg-[#050c19] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      {ev.event_type} · <span className="text-cyan-300">{ev.status}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400">
                    {ev.resource} · Risk {ev.risk_score}/100
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{ev.detection_reason}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: AI Explanation Panel */}
        <section className="flex flex-col justify-between rounded-2xl border border-purple-500/30 bg-gradient-to-b from-[#0b1530] to-[#081224] p-5 shadow-neon-purple lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-400/40 bg-purple-500/15 text-purple-300">
                <BrainCircuit className="h-6 w-6" />
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-purple-300">
                  THREATLENS AI ANALYST
                </div>
                <h2 className="text-base font-bold text-white">AI Threat Explanation</h2>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              Generates an evidence-grounded threat assessment using OpenAI when configured in{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-cyan-300">
                backend/.env
              </code>
              , or ThreatLens&apos;s deterministic rules-based analyst fallback otherwise.
            </p>

            <button
              onClick={onGenerateExplanation}
              disabled={busy}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-purple-400/50 bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-3 text-xs font-semibold text-white shadow-neon-purple transition hover:brightness-110 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {busy ? 'Analyzing Telemetry...' : 'Generate AI Threat Explanation'}
            </button>

            {explanation && (
              <div className="mt-5 space-y-4 rounded-xl border border-cyan-500/30 bg-[#050c19]/90 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                    <ShieldCheck className="h-4 w-4" /> Engine: {explanation.provider}
                  </span>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase text-slate-400">Assessment</div>
                  <div className="mt-1 text-xs font-semibold text-cyan-200">
                    {explanation.risk_assessment}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase text-slate-400">Explanation</div>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-200">
                    {explanation.explanation}
                  </p>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase text-slate-400">
                    Recommended Mitigations
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {explanation.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#050c19] p-3">
      <div className="font-mono text-[10px] text-slate-400">{label}</div>
      <div className={`mt-1 truncate font-semibold text-slate-100 ${mono ? 'font-mono text-cyan-300' : ''}`}>
        {value || '—'}
      </div>
    </div>
  );
}
