import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import type { ToastAlert } from '../types/threat';
import { SeverityBadge } from './SeverityBadge';

interface Props {
  toasts: ToastAlert[];
  onDismiss: (id: string) => void;
  onInspect: (toast: ToastAlert) => void;
}

export default function ToastNotifications({ toasts, onDismiss, onInspect }: Props) {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto rounded-xl border border-rose-500/40 bg-[#081224]/95 p-3.5 shadow-neon-red backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-400">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={toast.severity} />
                  <span className="font-mono text-[11px] font-semibold text-rose-300">
                    Risk {toast.risk_score}/100
                  </span>
                </div>
                <p className="mt-1.5 truncate text-xs font-semibold text-slate-100">
                  {toast.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                  <span className="font-mono text-cyan-300">{toast.source_ip}</span> — {toast.message}
                </p>
                <div className="mt-2.5 flex items-center justify-between">
                  <button
                    onClick={() => onInspect(toast)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    Inspect threat <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onDismiss(toast.id)}
                    aria-label="Dismiss notification"
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
