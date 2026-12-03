import type {
  AiExplanation,
  AnalyticsResponse,
  BlockedIpRecord,
  DashboardStats,
  ElasticStatus,
  PaginatedEventsResponse,
  SecurityEvent,
  ThreatAlert,
} from '../types/threat';

const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  'https://threatlens-ai-backend-2y0u.onrender.com'
).replace(/\/$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });


  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export interface EventSearchParams {
  q?: string;
  severity?: string;
  event_type?: string;
  source_ip?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface IngestEventPayload {
  source_ip: string;
  destination_ip?: string;
  event_type: string;
  username: string;
  action: string;
  status: string;
  resource: string;
  location: string;
  description: string;
}

export const api = {
  health: () =>
    request<{ status: string; elasticsearch: ElasticStatus; ai_provider: string }>('/health'),

  dashboardStats: () => request<DashboardStats>('/api/dashboard/stats'),

  analytics: (hours = 24) => request<AnalyticsResponse>(`/api/analytics?hours=${hours}`),

  events: (params: EventSearchParams = {}) => {
    const clean: Record<string, string> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        clean[k] = String(v);
      }
    });
    return request<PaginatedEventsResponse>(`/api/events?${new URLSearchParams(clean)}`);
  },

  eventDetail: (id: string) =>
    request<{ event: SecurityEvent; elasticsearch: ElasticStatus }>(
      `/api/events/${encodeURIComponent(id)}`
    ),

  ingestEvent: (payload: IngestEventPayload) =>
    request<{ event: SecurityEvent; elasticsearch: ElasticStatus }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  explainEvent: (id: string) =>
    request<AiExplanation>(`/api/events/${encodeURIComponent(id)}/explain`, {
      method: 'POST',
    }),

  alerts: () =>
    request<{ alerts: ThreatAlert[]; total: number; elasticsearch: ElasticStatus }>('/api/alerts'),

  alertDetail: (id: string) =>
    request<ThreatAlert & { elasticsearch: ElasticStatus }>(
      `/api/alerts/${encodeURIComponent(id)}`
    ),

  explainAlert: (id: string) =>
    request<AiExplanation>(`/api/alerts/${encodeURIComponent(id)}/explain`, {
      method: 'POST',
    }),

  acknowledgeAlert: (id: string) =>
    request<{ id: string; acknowledged: boolean }>(
      `/api/alerts/${encodeURIComponent(id)}/acknowledge`,
      { method: 'POST' }
    ),

  blockedIps: () =>
    request<{ blocked_ips: BlockedIpRecord[]; count: number; elasticsearch: ElasticStatus }>(
      '/api/blocked-ips'
    ),

  blockIp: (ip: string, reason = 'Blocked by ThreatLens SOC console') =>
    request<{ status: string; record: BlockedIpRecord }>('/api/blocked-ips/block', {
      method: 'POST',
      body: JSON.stringify({ ip, reason }),
    }),

  unblockIp: (ip: string) =>
    request<{ status: string }>('/api/blocked-ips/unblock', {
      method: 'POST',
      body: JSON.stringify({ ip }),
    }),

  generateDemo: (count = 35, scenario = 'mixed') =>
    request<{ inserted: number; scenario: string; events: SecurityEvent[]; elasticsearch: ElasticStatus }>(
      '/api/demo/generate',
      {
        method: 'POST',
        body: JSON.stringify({ count, scenario }),
      }
    ),

  loadSamples: () =>
    request<{ inserted: number; events: SecurityEvent[]; elasticsearch: ElasticStatus }>(
      '/api/demo/load-samples',
      { method: 'POST' }
    ),
};
