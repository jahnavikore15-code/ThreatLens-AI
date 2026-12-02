export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface ElasticStatus {
  configured: boolean;
  connected: boolean;
  mode: 'elasticsearch' | 'demo-memory' | 'disconnected';
  index: string;
  message: string;
}

export interface RuleContribution {
  rule: string;
  points: number;
  detail: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  source_ip: string;
  destination_ip: string;
  event_type: string;
  severity: Severity;
  username: string;
  action: string;
  status: string;
  resource: string;
  location: string;
  lat?: number;
  lon?: number;
  risk_score: number;
  description: string;
  detection_reason: string;
  threat_tags: string[];
  rule_breakdown?: RuleContribution[];
  blocked: boolean;
  user_agent?: string;
  data_source: 'elasticsearch' | 'demo-memory';
}

export interface GlobeThreatNode {
  ip: string;
  location: string;
  lat: number;
  lon: number;
  count: number;
  risk_score: number;
  severity: Severity;
  blocked: boolean;
}

export interface DashboardStats {
  total_events: number;
  critical_threats: number;
  high_risk_activities: number;
  blocked_ips_count: number;
  threat_detection_percentage: number;
  total_alerts: number;
  critical_alerts: number;
  severity_breakdown: Record<Severity, number>;
  recent_events: SecurityEvent[];
  globe_threats: GlobeThreatNode[];
  data_source: 'elasticsearch' | 'demo-memory';
  elasticsearch: ElasticStatus;
}

export interface PaginatedEventsResponse {
  events: SecurityEvent[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  data_source: 'elasticsearch' | 'demo-memory';
  elasticsearch: ElasticStatus;
}

export interface ThreatAlert {
  id: string;
  source_ip: string;
  destination_ip: string;
  username: string;
  count: number;
  risk_score: number;
  severity: 'high' | 'critical';
  latest_timestamp: string;
  title: string;
  description: string;
  threat_tags: string[];
  location: string;
  lat: number;
  lon: number;
  is_blocked: boolean;
  acknowledged: boolean;
  data_source: 'elasticsearch' | 'demo-memory';
  evidence: SecurityEvent[];
}

export interface AiExplanation {
  provider: string;
  summary: string;
  risk_assessment: string;
  explanation: string;
  indicators: string[];
  recommendations: string[];
}

export interface AnalyticsResponse {
  hours: number;
  timeline: Array<{
    time: string;
    timestamp: string;
    events: number;
    threats: number;
    critical: number;
  }>;
  event_types: Array<{ name: string; count: number }>;
  threat_vectors: Array<{ tag: string; count: number }>;
  top_source_ips: Array<{
    ip: string;
    count: number;
    max_risk: number;
    avg_risk: number;
    blocked: boolean;
  }>;
  risk_distribution: Array<{ range: string; count: number }>;
  data_source: 'elasticsearch' | 'demo-memory';
  elasticsearch: ElasticStatus;
}

export interface BlockedIpRecord {
  ip: string;
  reason: string;
  blocked_at: string;
}

export interface ToastAlert {
  id: string;
  title: string;
  severity: Severity;
  source_ip: string;
  risk_score: number;
  message: string;
  targetType: 'alert' | 'event';
  targetId: string;
}
