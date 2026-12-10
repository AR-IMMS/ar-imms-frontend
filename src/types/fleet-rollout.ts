import type {
  FleetAgentOs,
  FleetCursorParams,
  FleetOperationStatus,
} from './fleet-inventory';

export type FleetManagedBy = 'MANUAL' | 'DEPLOYMENT' | 'POLICY';

export type FleetAssignmentState =
  | 'DESIRED'
  | 'RECEIVED'
  | 'APPLYING'
  | 'APPLIED'
  | 'EFFECTIVE'
  | 'FAILED'
  | 'CONFLICT'
  | 'DRIFT_RECONCILE_HALTED';

export interface FleetAssignment {
  agent_id: string;
  managed_by: FleetManagedBy;
  owner_id?: string;
  desired_revision_id: string;
  desired_hash: string;
  reported_hash?: string;
  effective_hash?: string;
  state: FleetAssignmentState;
  previous_revision_id?: string;
  last_error?: string;
}

export interface FleetAssignRevisionRequest {
  revision_id: string;
}

export interface FleetRollbackAssignmentRequest {
  target_revision_id?: string;
}

export interface FleetAssignmentMutationResponse {
  assignment: FleetAssignment;
}

export interface FleetCreateDeploymentRequest {
  revision_id: string;
  target_agent_ids: string[];
  force_override?: boolean;
}

export interface FleetDeploymentListParams extends FleetCursorParams {
  status?: string;
}

export interface FleetDeploymentSummary {
  deployment_id?: string;
  revision_id?: string;
  total_targets?: number;
  status?: string;
}

export interface FleetDeploymentTarget {
  agent_id?: string;
  managed_by?: FleetManagedBy | (string & {});
  state?: FleetAssignmentState | (string & {});
  skip_reason?: string;
  last_error?: string;
}

export interface FleetDeploymentDetail {
  deployment_id?: string;
  revision_id?: string;
  summary?: Record<string, number>;
  targets?: FleetDeploymentTarget[];
}

export interface FleetDeploymentTargetRollbackResponse {
  deployment_id?: string;
  agent_id?: string;
  state?: string;
}

export interface FleetPolicySelector {
  os?: FleetAgentOs;
  env?: string;
  host_tags?: Record<string, string>;
}

export interface FleetCreatePolicyRequest {
  name: string;
  selector: FleetPolicySelector;
  desired_revision_id: string;
  enabled: boolean;
}

export interface FleetUpdatePolicyRequest {
  selector?: FleetPolicySelector;
  desired_revision_id?: string;
  enabled?: boolean;
}

export interface FleetPolicyListParams extends FleetCursorParams {
  enabled?: boolean;
}

export interface FleetPolicy {
  policy_id?: string;
  name?: string;
  selector?: FleetPolicySelector;
  desired_revision_id?: string;
  enabled?: boolean;
  matched_agents?: string[];
  conflict_agents?: string[];
  overridden_manual_agents?: string[];
  updated_at?: string;
}

export interface FleetCaptureSnapshotRequest {
  pipeline: string;
  max_items?: number;
  timeout_ms?: number;
}

export interface FleetSnapshotResult {
  snapshot_id?: string;
  items?: Record<string, unknown>[];
  truncated?: boolean;
  captured_at?: string;
}

export interface FleetPreviewProcessorRequest {
  snapshot_items: Record<string, unknown>[];
  draft_processor_yaml: string;
}

export interface FleetPreviewProcessorResult {
  before?: Record<string, unknown>[];
  after?: Record<string, unknown>[];
  warnings?: string[];
}

export type FleetComponentHealth = Record<string, unknown>;

export interface FleetAgentDiagnostics {
  components_health?: FleetComponentHealth[];
  error_logs?: string[];
  redacted?: boolean;
}

export interface FleetDiagnosticsParams {
  max_log_lines?: number;
}

export interface FleetRestartAccepted {
  operation_id: string;
  agent_id: string;
  status: Extract<
    FleetOperationStatus,
    'PENDING' | 'SENT' | 'VERIFIED_HEALTHY' | 'FAILED'
  >;
}

export interface FleetAuditEvent extends Record<string, unknown> {
  event_id?: string;
  agent_id?: string;
  actor_id?: string;
  action?: string;
  revision_id?: string;
  created_at?: string;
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
}
