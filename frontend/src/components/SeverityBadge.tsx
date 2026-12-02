import React from 'react';
import type { Severity } from '../types/threat';

const STYLES: Record<Severity, string> = {
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.2)]',
  high: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  medium: 'border-purple-500/40 bg-purple-500/15 text-purple-300',
  low: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
        STYLES[severity] || STYLES.low
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          severity === 'critical'
            ? 'animate-pulse bg-rose-400'
            : severity === 'high'
            ? 'bg-amber-400'
            : severity === 'medium'
            ? 'bg-purple-400'
            : 'bg-cyan-400'
        }`}
      />
      {severity}
    </span>
  );
}
