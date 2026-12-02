import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Layout, { type PageKey } from './components/Layout';
import ToastNotifications from './components/ToastNotifications';
import AnalyticsPage from './pages/AnalyticsPage';
import DashboardPage from './pages/DashboardPage';
import SettingsPage, { type AppSettingsState } from './pages/SettingsPage';
import ThreatDetailsPage from './pages/ThreatDetailsPage';
import ThreatMonitoringPage from './pages/ThreatMonitoringPage';
import { api, type EventSearchParams, type IngestEventPayload } from './services/api';
import type {
  AiExplanation,
  AnalyticsResponse,
  BlockedIpRecord,
  DashboardStats,
  ElasticStatus,
  PaginatedEventsResponse,
  SecurityEvent,
  ThreatAlert,
  ToastAlert,
} from './types/threat';

const SETTINGS_STORAGE_KEY = 'threatlens_settings_v1';

const DEFAULT_SETTINGS: AppSettingsState = {
  pollIntervalMs: 12000,
  liveMonitoring: true,
  animationsEnabled: true,
  toastNotifications: true,
};

function loadInitialSettings(): AppSettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage parse failures
  }
  return DEFAULT_SETTINGS;
}

export default function App() {
  const [page, setPage] = useState<PageKey>('dashboard');
  const [settings, setSettings] = useState<AppSettingsState>(loadInitialSettings);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [eventsResp, setEventsResp] = useState<PaginatedEventsResponse | null>(null);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [blockedIps, setBlockedIps] = useState<BlockedIpRecord[]>([]);
  const [elastic, setElastic] = useState<ElasticStatus | null>(null);
  const [aiProvider, setAiProvider] = useState('rules-based-fallback');

  const [analyticsHours, setAnalyticsHours] = useState(24);
  const [logFilters, setLogFilters] = useState<EventSearchParams>({ page: 1, page_size: 15 });

  const [selectedAlertId, setSelectedAlertId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const [explanation, setExplanation] = useState<AiExplanation | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState<ToastAlert[]>([]);

  const seenAlertKeys = useRef<Set<string>>(new Set());

  const updateSettings = (next: AppSettingsState) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const pushToastForAlerts = useCallback(
    (incoming: ThreatAlert[]) => {
      if (!settings.toastNotifications) return;
      const fresh = incoming.filter((a) => {
        const key = `${a.id}:${a.count}`;
        if (seenAlertKeys.current.has(key)) return false;
        seenAlertKeys.current.add(key);
        return true;
      });

      if (fresh.length > 0) {
        const top = fresh.slice(0, 2).map<ToastAlert>((a) => ({
          id: `${a.id}-${Date.now()}-${Math.random()}`,
          title: a.title,
          severity: a.severity,
          source_ip: a.source_ip,
          risk_score: a.risk_score,
          message: a.description,
          targetType: 'alert',
          targetId: a.id,
        }));
        setToasts((prev) => [...top, ...prev].slice(0, 4));
      }
    },
    [settings.toastNotifications]
  );

  const loadHealth = useCallback(async () => {
    try {
      const h = await api.health();
      setElastic(h.elasticsearch);
      setAiProvider(h.ai_provider);
    } catch {
      // handled by core error state
    }
  }, []);

  const loadCore = useCallback(async () => {
    try {
      const [dash, al, blk] = await Promise.all([
        api.dashboardStats(),
        api.alerts(),
        api.blockedIps(),
      ]);
      setStats(dash);
      setElastic(dash.elasticsearch);
      setAlerts(al.alerts || []);
      setBlockedIps(blk.blocked_ips || []);
      if (!selectedAlertId && al.alerts?.length) {
        setSelectedAlertId(al.alerts[0].id);
      }
      pushToastForAlerts(al.alerts || []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach ThreatLens API');
    }
  }, [pushToastForAlerts, selectedAlertId]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await api.events(logFilters);
      setEventsResp(res);
      setElastic(res.elasticsearch);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed loading security logs');
    }
  }, [logFilters]);

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await api.analytics(analyticsHours);
      setAnalytics(res);
      setElastic(res.elasticsearch);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed loading analytics');
    }
  }, [analyticsHours]);

  useEffect(() => {
    loadHealth();
    loadCore();
  }, [loadHealth, loadCore]);

  useEffect(() => {
    if (!settings.liveMonitoring) return;
    const timer = setInterval(() => {
      loadCore();
      if (page === 'monitoring') loadLogs();
      if (page === 'analytics') loadAnalytics();
    }, settings.pollIntervalMs);
    return () => clearInterval(timer);
  }, [
    settings.liveMonitoring,
    settings.pollIntervalMs,
    loadCore,
    loadLogs,
    loadAnalytics,
    page,
  ]);

  useEffect(() => {
    if (page === 'monitoring') loadLogs();
  }, [page, loadLogs]);

  useEffect(() => {
    if (page === 'analytics') loadAnalytics();
  }, [page, loadAnalytics]);

  const handleGenerateDemo = async (scenario = 'mixed') => {
    setBusy(true);
    try {
      await api.generateDemo(35, scenario);
      await Promise.all([loadCore(), loadLogs(), loadAnalytics()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo generation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSamples = async () => {
    setBusy(true);
    try {
      await api.loadSamples();
      await Promise.all([loadCore(), loadLogs(), loadAnalytics()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed loading samples');
    } finally {
      setBusy(false);
    }
  };

  const handleIngestEvent = async (payload: IngestEventPayload) => {
    setBusy(true);
    try {
      const res = await api.ingestEvent(payload);
      await Promise.all([loadCore(), loadLogs()]);
      if (settings.toastNotifications && res.event.risk_score >= 60) {
        setToasts((prev) =>
          [
            {
              id: `ev-${res.event.id}`,
              title: `Ingested ${res.event.event_type}`,
              severity: res.event.severity,
              source_ip: res.event.source_ip,
              risk_score: res.event.risk_score,
              message: res.event.detection_reason,
              targetType: 'event' as const,
              targetId: res.event.id,
            },
            ...prev,
          ].slice(0, 4)
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed ingesting event');
    } finally {
      setBusy(false);
    }
  };

  const handleInspectEvent = (event: SecurityEvent) => {
    setSelectedEvent(event);
    setExplanation(null);
    setPage('investigation');
  };

  const handleInspectAlert = (alertId: string) => {
    setSelectedEvent(null);
    setSelectedAlertId(alertId);
    setExplanation(null);
    setPage('investigation');
  };

  const handleFilterByIp = (ip: string) => {
    setLogFilters((prev) => ({ ...prev, source_ip: ip, page: 1 }));
    setPage('monitoring');
  };

  const handleGenerateExplanation = async () => {
    setBusy(true);
    setExplanation(null);
    try {
      if (selectedEvent) {
        setExplanation(await api.explainEvent(selectedEvent.id));
      } else if (selectedAlertId || alerts[0]?.id) {
        setExplanation(await api.explainAlert(selectedAlertId || alerts[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed generating AI explanation');
    } finally {
      setBusy(false);
    }
  };

  const handleBlockIp = async (ip: string, reason = 'Blocked by ThreatLens SOC console') => {
    setBusy(true);
    try {
      await api.blockIp(ip, reason);
      await Promise.all([loadCore(), loadLogs(), loadAnalytics()]);
    } finally {
      setBusy(false);
    }
  };

  const handleUnblockIp = async (ip: string) => {
    setBusy(true);
    try {
      await api.unblockIp(ip);
      await Promise.all([loadCore(), loadLogs(), loadAnalytics()]);
    } finally {
      setBusy(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    await api.acknowledgeAlert(alertId);
    await loadCore();
  };

  const handleInspectToast = async (toast: ToastAlert) => {
    setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    if (toast.targetType === 'alert') {
      handleInspectAlert(toast.targetId);
    } else {
      try {
        const res = await api.eventDetail(toast.targetId);
        handleInspectEvent(res.event);
      } catch {
        setPage('monitoring');
      }
    }
  };

  return (
    <Layout
      page={page}
      setPage={setPage}
      elastic={elastic}
      alerts={alerts}
      onSelectAlert={handleInspectAlert}
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <b>Backend Notice:</b> {error} — Ensure the FastAPI server is running on{' '}
          <code className="font-mono">http://127.0.0.1:8000</code>.
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {page === 'dashboard' && (
            <DashboardPage
              stats={stats}
              events={stats?.recent_events || []}
              busy={busy}
              liveMonitoring={settings.liveMonitoring}
              animationsEnabled={settings.animationsEnabled}
              onToggleLive={() =>
                updateSettings({ ...settings, liveMonitoring: !settings.liveMonitoring })
              }
              onGenerateDemo={handleGenerateDemo}
              onLoadSamples={handleLoadSamples}
              onNavigate={setPage}
              onInspectEvent={handleInspectEvent}
              onFilterByIp={handleFilterByIp}
            />
          )}

          {page === 'monitoring' && (
            <ThreatMonitoringPage
              alerts={alerts}
              response={eventsResp}
              filters={logFilters}
              onChangeFilters={setLogFilters}
              onRefresh={loadLogs}
              onInspectEvent={handleInspectEvent}
              onInspectAlert={handleInspectAlert}
              onIngestEvent={handleIngestEvent}
              onBlockIp={(ip) => handleBlockIp(ip)}
              onUnblockIp={handleUnblockIp}
              onAcknowledge={handleAcknowledgeAlert}
              busy={busy}
            />
          )}

          {page === 'analytics' && (
            <AnalyticsPage
              analytics={analytics}
              hours={analyticsHours}
              onChangeHours={setAnalyticsHours}
              onRefresh={loadAnalytics}
            />
          )}

          {page === 'investigation' && (
            <ThreatDetailsPage
              alerts={alerts}
              selectedAlertId={selectedAlertId}
              selectedEvent={selectedEvent}
              onSelectAlert={(id) => {
                setSelectedAlertId(id);
                setExplanation(null);
              }}
              onClearEvent={() => {
                setSelectedEvent(null);
                setExplanation(null);
              }}
              explanation={explanation}
              onGenerateExplanation={handleGenerateExplanation}
              onBlockIp={(ip) => handleBlockIp(ip)}
              onUnblockIp={handleUnblockIp}
              busy={busy}
            />
          )}

          {page === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={updateSettings}
              elastic={elastic}
              aiProvider={aiProvider}
              blockedIps={blockedIps}
              onBlockIp={handleBlockIp}
              onUnblockIp={handleUnblockIp}
              onCheckHealth={async () => {
                setBusy(true);
                try {
                  await Promise.all([loadHealth(), loadCore()]);
                } finally {
                  setBusy(false);
                }
              }}
              busy={busy}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <ToastNotifications
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        onInspect={handleInspectToast}
      />
    </Layout>
  );
}
