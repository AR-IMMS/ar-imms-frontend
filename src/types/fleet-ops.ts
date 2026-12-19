import type {
  FleetCursorParams,
  FleetOperationStatus,
  FleetOperationType,
  FleetPackageStatus,
} from './fleet-inventory';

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

export interface FleetRestartAgentRequest {
  upgrade_binary?: boolean;
  target_version?: string;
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
  operation_type?: FleetOperationType | (string & {});
  package_name?: string;
  previous_version?: string;
  target_version?: string;
  new_version?: string;
  package_status?: FleetPackageStatus;
  rolled_back?: boolean;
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

export type FleetAuditExportFormat = 'ndjson' | 'cef';

export interface FleetAuditHashChainVerificationResult {
  valid: boolean;
  checked_count: number;
  broken_at_seq?: number;
  broken_event_id?: string;
  latest_seq?: number;
  latest_hash?: string;
}

export interface FleetAuditListParams extends FleetCursorParams {
  agent_id?: string;
  actor_id?: string;
  action?: string;
  revision_id?: string;
  from?: string;
  to?: string;
  export?: FleetAuditExportFormat;
  verify_hash_chain?: 'true' | 'false';
}

export interface FleetAgentAuditListParams extends FleetCursorParams {
  action?: string;
  from?: string;
  to?: string;
}
