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
import type {
  FleetAssignmentState,
  FleetDeploymentStatus,
  FleetDeploymentTargetState,
} from '@/types/fleet-rollout';

export const FLEET_DEFAULT_PAGE_LIMIT = 20;
export const FLEET_DEPLOYMENTS_PAGE_LIMIT = 20;
export const FLEET_POLICIES_PAGE_LIMIT = 20;
export const FLEET_INVENTORY_MAX_PAGE_LIMIT = 50;
export const FLEET_MAX_PAGE_LIMIT = 100;
export const FLEET_DEPLOYMENT_MAX_TARGETS = 1_000;
export const FLEET_PREFLIGHT_CONCURRENCY = 6;
export const FLEET_POLICY_MAX_SELECTOR_KEYS = 16;
export const FLEET_POLICY_RUNTIME_PREVIEW_LIMIT =
  FLEET_INVENTORY_MAX_PAGE_LIMIT;
export const FLEET_AUDIT_PAGE_SIZE_OPTIONS = [20, 50, 100] as const;

export const FLEET_IDEMPOTENCY_KEY_MIN_LENGTH = 16;
export const FLEET_IDEMPOTENCY_KEY_MAX_LENGTH = 128;

export const FLEET_SNAPSHOT_DEFAULT_ITEMS = 20;
export const FLEET_SNAPSHOT_MAX_ITEMS = 100;
export const FLEET_PREVIEW_MAX_ITEMS = 20;
export const FLEET_SNAPSHOT_DEFAULT_TIMEOUT_MS = 5_000;
export const FLEET_SNAPSHOT_MAX_TIMEOUT_MS = 30_000;

export const FLEET_DIAGNOSTICS_DEFAULT_LOG_LINES = 100;
export const FLEET_DIAGNOSTICS_MAX_LOG_LINES = 1_000;

export const FLEET_DEFAULT_STALE_TIME_MS = 30_000;
export const FLEET_CATALOG_STALE_TIME_MS = 300_000;
export const FLEET_OPERATION_POLL_INTERVAL_MS = 2_000;
export const FLEET_ASSIGNMENT_POLL_INTERVAL_MS = 2_500;
export const FLEET_DEPLOYMENT_POLL_INTERVAL_MS = 2_500;

export const FLEET_COMPOSER_SCHEMA_VERSION: FleetComposerSchemaVersion = 'v1';

export const FLEET_ERROR_CODES = {
  SECRET_LITERAL_REJECTED: 'SECRET_LITERAL_REJECTED',
  CONFLICT: 'CONFLICT',
  OWNED_BY_MANUAL: 'OWNED_BY_MANUAL',
  RESTART_COOLDOWN: 'RESTART_COOLDOWN',
  FALLBACK_RAW_YAML: 'FALLBACK_RAW_YAML',
  FLEET_UNAVAILABLE: 'FLEET_UNAVAILABLE',
  INVALID_AUDIT_CURSOR: 'INVALID_AUDIT_CURSOR',
} as const;

export const FLEET_TERMINAL_OPERATION_STATUSES: readonly FleetOperationStatus[] =
  [
    'SUCCEEDED',
    'VERIFIED_HEALTHY',
    'FAILED',
    'COMPLETED',
    'REJECTED',
    'REQUIRES_ATTENTION',
  ];

export const FLEET_IN_PROGRESS_ASSIGNMENT_STATES: readonly FleetAssignmentState[] =
  ['DESIRED', 'RECEIVED', 'APPLYING', 'APPLIED'];

export const FLEET_TRUST_STATUS_LABEL: Record<FleetAgentTrustStatus, string> = {
  ACTIVE: 'Active',
  REVOKED: 'Revoked',
  UNKNOWN: 'Unknown',
};

export const FLEET_TRUST_STATUS_TONE: Record<FleetAgentTrustStatus, string> = {
  ACTIVE: 'text-neon-green',
  REVOKED: 'text-critical',
  UNKNOWN: 'text-amber',
};

export const FLEET_ASSOCIATION_STATUS_LABEL: Record<
  FleetAssociationStatus,
  string
> = {
  ACTIVE: 'Active',
  REVOKED: 'Revoked',
};

export const FLEET_ASSOCIATION_STATUS_TONE: Record<
  FleetAssociationStatus,
  string
> = {
  ACTIVE: 'text-neon-green',
  REVOKED: 'text-critical',
};

export const FLEET_CONNECTIVITY_LABEL: Record<FleetAgentConnectivity, string> =
  {
    ONLINE: 'Online',
    OFFLINE: 'Offline',
    UNKNOWN: 'Unknown',
  };

export const FLEET_CONNECTIVITY_TONE: Record<FleetAgentConnectivity, string> = {
  ONLINE: 'text-neon-green',
  OFFLINE: 'text-critical',
  UNKNOWN: 'text-gray-500',
};

export const FLEET_OS_LABEL: Record<FleetAgentOs, string> = {
  linux: 'Linux',
  windows: 'Windows',
};

export const FLEET_ASSIGNMENT_STATE_LABEL: Record<
  FleetAssignmentState,
  string
> = {
  DESIRED: 'DESIRED',
  RECEIVED: 'RECEIVED',
  APPLYING: 'APPLYING',
  APPLIED: 'APPLIED',
  EFFECTIVE: 'EFFECTIVE',
  FAILED: 'FAILED',
  CONFLICT: 'CONFLICT',
  DRIFT_RECONCILE_HALTED: 'DRIFT RECONCILE HALTED',
};

export const FLEET_OPERATION_STATUS_LABEL: Record<
  FleetOperationStatus,
  string
> = {
  PENDING: 'PENDING',
  SENT: 'SENT',
  IN_PROGRESS: 'IN PROGRESS',
  SUCCEEDED: 'SUCCEEDED',
  VERIFIED_HEALTHY: 'VERIFIED HEALTHY',
  FAILED: 'FAILED',
  ACCEPTED: 'ACCEPTED',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  REQUIRES_ATTENTION: 'REQUIRES ATTENTION',
};

export const FLEET_COMPONENT_KIND_LABEL: Record<FleetComponentKind, string> = {
  receiver: 'RECEIVER',
  processor: 'PROCESSOR',
  exporter: 'EXPORTER',
  connector: 'CONNECTOR',
  extension: 'EXTENSION',
};

export const FLEET_REVISIONS_PAGE_LIMIT = 20;
export const FLEET_TEMPLATES_PAGE_LIMIT = 50;
export const FLEET_COMPOSER_PREVIEW_PLACEHOLDER =
  'Run Validate (Dry Run) to compile the draft into Native OTel YAML.';

export const FLEET_DEPLOYMENT_STATUS_LABEL: Record<
  FleetDeploymentStatus,
  string
> = {
  IN_PROGRESS: 'IN PROGRESS',
  COMPLETED: 'COMPLETED',
  COMPLETED_WITH_FAILURES: 'COMPLETED WITH FAILURES',
  SCHEDULED: 'SCHEDULED',
  PAUSED: 'PAUSED',
  ROLLED_BACK: 'ROLLED BACK',
};

export const FLEET_DEPLOYMENT_TARGET_STATE_LABEL: Record<
  FleetDeploymentTargetState,
  string
> = {
  PENDING_OFFLINE: 'PENDING OFFLINE',
  IN_PROGRESS: 'IN PROGRESS',
  EFFECTIVE: 'EFFECTIVE',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
  UNSPECIFIED: 'UNSPECIFIED',
};

export const FLEET_SKIP_REASON_LABEL: Record<string, string> = {
  OWNED_BY_MANUAL: 'Manual lock',
  SUPERSEDED_BY_NEWER_DEPLOYMENT: 'Superseded by newer deployment',
};

export const FLEET_AUDIT_KNOWN_ACTIONS = [
  'fleet.revision.created',
  'fleet.revision.composed',
  'fleet.assignment.updated',
  'fleet.assignment.rolled_back',
  'fleet.assignment.manual_lock_released',
  'fleet.deployment.created',
  'fleet.deployment.target_rolled_back',
  'fleet.policy.created',
  'fleet.policy.updated',
  'fleet.policy.deleted',
  'fleet.preview.executed',
  'fleet.snapshot.captured',
  'fleet.collector.restarted',
  'agent_management.fleet_invitation.created',
  'agent_management.fleet_enrollment.synchronized',
  'agent_management.fleet_association.unlinked',
] as const;
