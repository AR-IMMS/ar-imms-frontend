export const INCIDENT_STATUSES = [
  'CANDIDATE',
  'DISMISSED',
  'OPEN',
  'INVESTIGATING',
  'REMEDIATING',
  'VERIFYING',
  'RESOLVED',
  'CLOSED',
] as const;

export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const INCIDENT_SEVERITIES = [
  'CRITICAL',
  'HIGH',
  'MEDIUM',
  'LOW',
] as const;

export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];

export const SIGNAL_CLASSES = [
  'metric',
  'log',
  'trace',
  'availability',
  'anomaly',
] as const;

export type SignalClass = (typeof SIGNAL_CLASSES)[number];

export const LINK_STATUSES = ['LINKED', 'UNRESOLVED'] as const;

export type LinkStatus = (typeof LINK_STATUSES)[number];

export const ALERT_STATUSES = ['firing', 'resolved'] as const;

export type AlertStatus = (typeof ALERT_STATUSES)[number];

export const COVERAGE_STATUSES = [
  'ok',
  'partial',
  'stale',
  'missing_data',
] as const;

export type CoverageStatus = (typeof COVERAGE_STATUSES)[number];

export const CHECKLIST_RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;

export type ChecklistRisk = (typeof CHECKLIST_RISK_LEVELS)[number];

export const INVESTIGATION_RUN_STATUSES = [
  'REQUESTED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'TIMED_OUT',
] as const;

export type InvestigationRunStatus =
  (typeof INVESTIGATION_RUN_STATUSES)[number];

export const INVESTIGATION_REPORT_STATUSES = [
  'ok',
  'degraded',
  'abstain',
] as const;

export type InvestigationReportStatus =
  (typeof INVESTIGATION_REPORT_STATUSES)[number];

export * from './incident-feedback';
export const TIMELINE_SIGNAL_TYPES = [
  'metric',
  'log',
  'trace',
  'event',
] as const;
export type TimelineSignalType = (typeof TIMELINE_SIGNAL_TYPES)[number];

export interface InvestigationRun {
  investigation_id: string;
  status: InvestigationRunStatus;
  requested_at: string;
  completed_at?: string | null;
  failure_code?: string | null;
}

export const AI_SRE_GUARDRAILS = {
  READ_ONLY: true,
  MAX_TOOL_CALLS: 12,
  MAX_WALL_CLOCK_S: 60,
  MAX_WALL_CLOCK_MS: 60_000,
  STALE_THRESHOLD_S: 90,
} as const;

export interface NormalizedAlert {
  alert_id: string;
  fingerprint: string;
  rule_uid: string;
  signal_class: SignalClass;
  asset_ref: string | null;
  link_status: LinkStatus;
  incident_id: string | null;
  severity: IncidentSeverity;
  status: AlertStatus;
  starts_at: string;
  ends_at: string | null;
  last_seen_at: string;
  occurrence_count: number;
  labels: Record<string, string>;
}

export interface IncidentSummary {
  incident_id: string;
  title: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  derived_severity: IncidentSeverity;
  site_id: string | null;
  room_id: string | null;
  rack_id?: string | null;
  root_asset_ref: string | null;
  asset_refs: string[];
  alert_count: number;
  recovery_observed: boolean;
  ticket_id: number | null;
  opened_at: string;
  updated_at: string;
}

export interface InvestigationHypothesis {
  root_asset_ref: string;
  confidence: number;
  summary: string;
  evidence_refs: string[];
}

export interface InvestigationMissingData {
  asset_ref: string;
  signal: string;
  status: 'stale' | 'missing_data' | 'partial';
  staleness_s?: number | null;
}

export interface InvestigationChecklistDraftItem {
  step_id: string;
  title: string;
  runbook_ref?: string | null;
  risk: ChecklistRisk;
}

export interface InvestigationCost {
  tool_calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  wall_clock_ms: number;
}

export interface InvestigationTimelineEntry {
  asset_ref: string;
  signal_type: TimelineSignalType;
  signal_name: string;
  onset_at: string;
  score: number;
  deviation: string;
}

export interface InvestigationCitation {
  doc_id: string;
  title?: string | null;
  source_uri?: string | null;
  score?: number | null;
}

export interface InvestigationReport {
  investigation_id: string;
  model: string;
  graph_version?: string | null;
  status?: InvestigationReportStatus;
  snapshot_id?: string | null;
  onset_at?: string | null;
  timeline?: InvestigationTimelineEntry[];
  rag_abstained?: boolean;
  abstain_reason?: string | null;
  citations?: InvestigationCitation[];
  summary?: string | null;
  worklog_draft?: string | null;
  release_id?: string | null;
  hypotheses: InvestigationHypothesis[];
  missing_data: InvestigationMissingData[];
  checklist_draft: InvestigationChecklistDraftItem[];
  cost: InvestigationCost;
  generated_at: string;
}

export interface IncidentDetail extends IncidentSummary {
  severity_overridden?: boolean;
  dismiss_reason?: string | null;
  resolution_summary?: string | null;
  closure_note?: string | null;
  last_alert_at?: string;
  alerts: NormalizedAlert[];
  blast_radius_asset_refs: string[];
  investigations: InvestigationReport[];
  investigation_runs?: InvestigationRun[];
  maintenance_activity_ids: string[];
}

export interface IncidentTicketDraft {
  draft_id: string;
  revision: string;
  incident_id: string;
  title: string;
  description: string;
  asset_ids: string[];
  created_at: string;
}

export type IncidentSortOption =
  | 'severity_desc'
  | 'opened_at_desc'
  | 'opened_at_asc'
  | 'updated_at_desc'
  | 'incident_id_asc';

export interface ListIncidentsParams {
  cursor?: string | null;
  page_size?: number | null;
  status?: IncidentStatus | null;
  severity?: IncidentSeverity | null;
  site_id?: string | null;
  rack_id?: string | null;
  asset_ref?: string | null;
  sort?: IncidentSortOption | null;
}

export interface ListNormalizedAlertsParams {
  cursor?: string | null;
  page_size?: number | null;
  incident_id?: string | null;
  status?: AlertStatus | null;
  link_status?: LinkStatus | null;
  signal_class?: SignalClass | null;
  asset_ref?: string | null;
}

export interface ConfirmIncidentRequest {
  reason?: string;
}

export interface DismissIncidentRequest {
  reason: string;
}

export interface BulkDismissIncidentsRequest {
  incident_ids: string[];
  reason: string;
}

export interface BulkDismissSkippedItem {
  incident_id: string;
  code: 'NOT_FOUND' | 'STATE_CONFLICT';
  message: string;
}

export interface BulkDismissIncidentsResponse {
  dismissed_incident_ids: string[];
  dismissed_count: number;
  skipped_count: number;
  skipped: BulkDismissSkippedItem[];
}

export interface OverrideIncidentSeverityRequest {
  severity: IncidentSeverity;
  reason: string;
}

export interface PrepareTicketDraftRequest {
  title: string;
  description: string;
  asset_ids?: string[];
}

export interface ResolveIncidentRequest {
  resolution_summary: string;
}

export interface CloseIncidentRequest {
  closure_note?: string;
}

export const INCIDENT_SSE_HEARTBEAT_EVENT = 'heartbeat' as const;

export const INCIDENT_SSE_EVENT_TYPES = [
  'incident.candidate_created',
  'incident.status_changed',
  'incident.investigation_requested',
  'incident.investigation_started',
  'incident.investigation_ready',
  'incident.investigation_failed',
  'incident.recovery_observed',
] as const;

export type IncidentSseEventType = (typeof INCIDENT_SSE_EVENT_TYPES)[number];

export interface IncidentSseEvent {
  id: string | null;
  event: IncidentSseEventType | typeof INCIDENT_SSE_HEARTBEAT_EVENT | string;
  event_id?: string;
  incident_id: string | null;
  investigation_id?: string;
  failure_code?: string;
  previous_status?: IncidentStatus | string;
  status?: IncidentStatus | string;
  severity?: IncidentSeverity | string;
  retry?: boolean;
  model?: string;
  top_root_asset_ref?: string | null;
  occurred_at?: string;
  rawData: string;
  receivedAt: string;
}

export type IncidentStreamConnectionState =
  'connecting' | 'live' | 'reconnecting' | 'fallback' | 'closed';
