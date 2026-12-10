import type {
  FleetComponentKind,
  FleetComposerSchemaVersion,
} from '@/types/fleet-config';
import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentTrustStatus,
  FleetAssociationStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type { FleetAssignmentState } from '@/types/fleet-rollout';

export const FLEET_DEFAULT_PAGE_LIMIT = 20;
export const FLEET_INVENTORY_MAX_PAGE_LIMIT = 50;
export const FLEET_MAX_PAGE_LIMIT = 100;

export const FLEET_IDEMPOTENCY_KEY_MIN_LENGTH = 16;
export const FLEET_IDEMPOTENCY_KEY_MAX_LENGTH = 128;

export const FLEET_SNAPSHOT_DEFAULT_ITEMS = 10;
export const FLEET_SNAPSHOT_MAX_ITEMS = 20;
export const FLEET_SNAPSHOT_DEFAULT_TIMEOUT_MS = 5_000;
export const FLEET_SNAPSHOT_MAX_TIMEOUT_MS = 10_000;

export const FLEET_DIAGNOSTICS_DEFAULT_LOG_LINES = 50;
export const FLEET_DIAGNOSTICS_MAX_LOG_LINES = 200;

export const FLEET_DEFAULT_STALE_TIME_MS = 30_000;
export const FLEET_CATALOG_STALE_TIME_MS = 300_000;
export const FLEET_OPERATION_POLL_INTERVAL_MS = 2_000;
export const FLEET_ASSIGNMENT_POLL_INTERVAL_MS = 2_500;

export const FLEET_COMPOSER_SCHEMA_VERSION: FleetComposerSchemaVersion = 'v1';

export const FLEET_ERROR_CODES = {
  SECRET_LITERAL_REJECTED: 'SECRET_LITERAL_REJECTED',
  CONFLICT: 'CONFLICT',
  OWNED_BY_MANUAL: 'OWNED_BY_MANUAL',
  RESTART_COOLDOWN: 'RESTART_COOLDOWN',
  FALLBACK_RAW_YAML: 'FALLBACK_RAW_YAML',
  FLEET_UNAVAILABLE: 'FLEET_UNAVAILABLE',
} as const;

export const FLEET_TERMINAL_OPERATION_STATUSES: readonly FleetOperationStatus[] =
  ['SUCCEEDED', 'VERIFIED_HEALTHY', 'FAILED'];

export const FLEET_IN_PROGRESS_ASSIGNMENT_STATES: readonly FleetAssignmentState[] =
  ['DESIRED', 'RECEIVED', 'APPLYING', 'APPLIED'];

export const FLEET_TRUST_STATUS_LABEL: Record<FleetAgentTrustStatus, string> = {
  ACTIVE: 'Active',
  REVOKED: 'Revoked',
};

export const FLEET_ASSOCIATION_STATUS_LABEL: Record<
  FleetAssociationStatus,
  string
> = {
  ACTIVE: 'Active',
  REVOKED: 'Revoked',
};

export const FLEET_CONNECTIVITY_LABEL: Record<FleetAgentConnectivity, string> =
  {
    ONLINE: 'Online',
    OFFLINE: 'Offline',
    UNKNOWN: 'Unknown',
  };

export const FLEET_OS_LABEL: Record<FleetAgentOs, string> = {
  linux: 'Linux',
  windows: 'Windows',
};

export const FLEET_ASSIGNMENT_STATE_LABEL: Record<
  FleetAssignmentState,
  string
> = {
  DESIRED: 'Desired',
  RECEIVED: 'Received',
  APPLYING: 'Applying',
  APPLIED: 'Applied',
  EFFECTIVE: 'Effective',
  FAILED: 'Failed',
  CONFLICT: 'Conflict',
  DRIFT_RECONCILE_HALTED: 'Drift Reconcile Halted',
};

export const FLEET_OPERATION_STATUS_LABEL: Record<
  FleetOperationStatus,
  string
> = {
  PENDING: 'Pending',
  SENT: 'Sent',
  IN_PROGRESS: 'In Progress',
  SUCCEEDED: 'Succeeded',
  VERIFIED_HEALTHY: 'Verified Healthy',
  FAILED: 'Failed',
};

export const FLEET_COMPONENT_KIND_LABEL: Record<FleetComponentKind, string> = {
  receiver: 'Receiver',
  processor: 'Processor',
  exporter: 'Exporter',
};
