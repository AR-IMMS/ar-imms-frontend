import type {
  FleetCursorParams,
  FleetOperationStatus,
} from './fleet-inventory';

export type FleetManagedBy = 'MANUAL' | 'POLICY' | 'UNSPECIFIED';

export type FleetAssignmentState =
  'PENDING' | 'CONVERGED' | 'ERROR' | 'UNSPECIFIED';

export interface FleetAssignment {
  agent_id: string;
  enrollment_id?: string;
  managed_by: FleetManagedBy;
  owner_id?: string;
  desired_revision_id: string;
  desired_hash: string;
  previous_revision_id?: string;
  reported_hash?: string;
  effective_hash?: string;
  state: FleetAssignmentState;
  last_error?: string;
  updated_by?: string;
  updated_at?: string;
  effective_at?: string;
}

export interface FleetAssignRevisionRequest {
  revision_id: string;
}

export interface FleetRollbackAssignmentRequest {
  target_revision_id?: string;
}

export interface FleetCreateDeploymentRequest {
  revision_id: string;
  target_agent_ids: string[];
  force_override?: boolean;
}

export type FleetDeploymentStatus =
  'IN_PROGRESS' | 'COMPLETED' | 'COMPLETED_WITH_FAILURES' | 'UNSPECIFIED';

export type FleetDeploymentTargetState =
  'QUEUED' | 'DISPATCHED' | 'SKIPPED' | 'UNSPECIFIED';

export type FleetDeploymentTargetAssignmentState =
  'PENDING' | 'CONVERGED' | 'ERROR';

export interface FleetDeploymentSummaryCounts {
  total: number;
  queued: number;
  dispatched: number;
  skipped: number;
  pending: number;
  converged: number;
  error: number;
}

export interface FleetDeploymentListParams extends FleetCursorParams {
  status?: FleetDeploymentStatus | (string & {});
}

export interface FleetDeploymentSummary {
  deployment_id: string;
  revision_id: string;
  revision_hash?: string;
  force_override?: boolean;
  total_targets: number;
  status: FleetDeploymentStatus | (string & {});
  summary?: Partial<FleetDeploymentSummaryCounts>;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  deduplicated?: boolean;
}

export interface FleetDeploymentTarget {
  agent_id: string;
  managed_by?: FleetManagedBy | (string & {});
  state: FleetDeploymentTargetState | (string & {});
  assignment_state?: FleetDeploymentTargetAssignmentState | (string & {});
  skip_reason?: string;
  previous_revision_id?: string;
  last_error?: string;
  updated_at?: string;
}

export interface FleetDeploymentDetail {
  deployment_id: string;
  revision_id: string;
  revision_hash?: string;
  force_override?: boolean;
  status: FleetDeploymentStatus | (string & {});
  summary?: Partial<FleetDeploymentSummaryCounts>;
  targets: FleetDeploymentTarget[];
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FleetDeploymentTargetRollbackResponse {
  deployment_id: string;
  agent_id: string;
  target_state: FleetDeploymentTargetState | (string & {});
  assignment?: FleetAssignment;
}

/** Flat exact-match selector map (e.g. `{ os: 'linux', env: 'prod', rack: 'r01' }`). */
export type FleetPolicySelector = Record<string, string>;

export interface FleetCreatePolicyRequest {
  name: string;
  selector: FleetPolicySelector;
  desired_revision_id: string;
  enabled?: boolean;
}

export interface FleetUpdatePolicyRequest {
  name?: string;
  selector?: FleetPolicySelector;
  clear_selector?: boolean;
  desired_revision_id?: string;
  enabled?: boolean;
}

export interface FleetPolicyListParams extends FleetCursorParams {
  enabled?: boolean;
}

export interface FleetPolicyView {
  policy_id: string;
  name: string;
  selector: FleetPolicySelector;
  desired_revision_id: string;
  enabled: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FleetPolicyOverrideWarning {
  agent_id: string;
  winning_policy_id: string;
  winning_policy_name: string;
}

export interface FleetPolicySummaryItem {
  policy: FleetPolicyView;
  matched_count: number;
  overridden_warning_count: number;
  overridden_manual_count: number;
}

export interface FleetPolicyDetail extends FleetPolicyView {
  matched_agents: string[];
  overridden_warnings: FleetPolicyOverrideWarning[];
  overridden_manual_agents: string[];
}

export interface FleetPolicyUpdateResponse {
  policy: FleetPolicyView;
  matched_agents: string[];
  overridden_warnings: FleetPolicyOverrideWarning[];
  overridden_manual_agents: string[];
}

export interface FleetCaptureSnapshotRequest {
  pipeline?: string;
  max_items?: number;
  timeout_ms?: number;
}

export interface FleetSnapshotResult {
  snapshot_id: string;
  signal?: string;
  items: Record<string, unknown>[];
  truncated: boolean;
  captured_at: string;
}

export interface FleetPreviewProcessorRequest {
  signal?: string;
  snapshot_items: Record<string, unknown>[];
  draft_processor_yaml: string;
}

export interface FleetPreviewProcessorResult {
  before?: Record<string, unknown>[];
  after?: Record<string, unknown>[];
  warnings?: string[];
}

export interface FleetComponentHealth {
  component_id: string;
  kind?: string;
  pipeline?: string;
  status: string;
  healthy?: boolean;
  last_error?: string;
  status_time_unix_nano?: string | number;
}

export interface FleetAgentDiagnostics {
  agent_id?: string;
  overall_healthy?: boolean;
  start_time_unix_nano?: string | number;
  components_health?: FleetComponentHealth[];
  error_logs?: string[];
  truncated?: boolean;
  redacted?: boolean;
  captured_at?: string;
}

export interface FleetDiagnosticsParams {
  max_log_lines?: number;
  timeout_ms?: number;
}

export interface FleetRestartAccepted {
  operation_id: string;
  agent_id: string;
  status: FleetOperationStatus;
  previous_start_time_unix_nano?: string | number;
  new_start_time_unix_nano?: string | number;
  requested_at?: string;
  verified_at?: string;
  last_error?: string;
}

export interface FleetAuditChangeEntry {
  field: string;
  before?: unknown;
  after?: unknown;
}

export interface FleetAuditEvent {
  event_id?: string;
  event_type?: string;
  event_schema_version?: string | number;
  occurred_at?: string;
  recorded_at?: string;
  actor?: string | Record<string, unknown>;
  action?: string;
  resource?: Record<string, unknown>;
  changes?: FleetAuditChangeEntry[] | Record<string, unknown>;
  context?: Record<string, unknown>;
}

export interface FleetAuditListParams extends FleetCursorParams {
  agent_id?: string;
  actor_id?: string;
  action?: string;
  revision_id?: string;
  from?: string;
  to?: string;
}

export interface FleetAgentAuditListParams extends FleetCursorParams {
  action?: string;
  from?: string;
  to?: string;
}
