import type { FleetCursorParams } from './fleet-inventory';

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

export type FleetRolloutStrategy = 'immediate' | 'canary' | 'rolling';

export interface FleetCreateDeploymentRequest {
  revision_id: string;
  target_agent_ids: string[];
  force_override?: boolean;
  strategy?: FleetRolloutStrategy;
  canary_percent?: number;
  wave_size?: number;
  failure_threshold_percent?: number;
  auto_rollback?: boolean;
  scheduled_at?: string;
}

export type FleetDeploymentStatus =
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'COMPLETED_WITH_FAILURES'
  | 'SCHEDULED'
  | 'PAUSED'
  | 'ROLLED_BACK'
  | 'CANCELLED'
  | 'UNSPECIFIED';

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
  config_id?: string;
  revision_id?: string;
}

export interface FleetDeploymentTargetListParams extends FleetCursorParams {
  wave_index?: number;
  state?: FleetDeploymentTargetState | (string & {});
  assignment_state?: FleetDeploymentTargetAssignmentState | (string & {});
}

export interface FleetDeploymentSummary {
  deployment_id: string;
  config_id?: string | null;
  revision_id: string;
  revision_version?: number | null;
  revision_hash?: string;
  force_override?: boolean;
  strategy?: FleetRolloutStrategy | (string & {});
  canary_percent?: number | null;
  scheduled_at?: string | null;
  current_wave?: number;
  total_waves?: number;
  auto_rollback?: boolean;
  paused_reason?: string | null;
  total_targets?: number;
  status: FleetDeploymentStatus | (string & {});
  summary?: Partial<FleetDeploymentSummaryCounts>;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  deduplicated?: boolean;
}

export interface FleetDeploymentTarget {
  agent_id: string;
  hostname?: string | null;
  managed_by?: FleetManagedBy | (string & {});
  state: FleetDeploymentTargetState | (string & {});
  assignment_state?:
    FleetDeploymentTargetAssignmentState | (string & {}) | null;
  skip_reason?: string | null;
  can_rollback?: boolean;
  previous_revision_id?: string;
  last_error?: string | null;
  wave_index?: number;
  updated_at?: string;
}

export interface FleetDeploymentDetail {
  deployment_id: string;
  config_id?: string | null;
  revision_id: string;
  revision_version?: number | null;
  revision_hash?: string;
  force_override?: boolean;
  strategy?: FleetRolloutStrategy | (string & {});
  canary_percent?: number | null;
  scheduled_at?: string | null;
  current_wave?: number;
  total_waves?: number;
  auto_rollback?: boolean;
  paused_reason?: string | null;
  status: FleetDeploymentStatus | (string & {});
  summary?: Partial<FleetDeploymentSummaryCounts>;
  targets?: FleetDeploymentTarget[];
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
  selector_cel?: string;
  priority?: number;
  desired_revision_id: string;
  enabled?: boolean;
}

export interface FleetUpdatePolicyRequest {
  name?: string;
  selector?: FleetPolicySelector;
  clear_selector?: boolean;
  selector_cel?: string;
  clear_selector_cel?: boolean;
  priority?: number;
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
  selector_cel?: string;
  priority?: number;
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

export * from './fleet-ops';
