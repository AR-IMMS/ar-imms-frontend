import type {
  FleetComponentKind,
  FleetComposerSchemaVersion,
} from '@/types/fleet-config';
import type {
  FleetAgentConfigState,
  FleetAgentConnectivity,
  FleetAgentManagedBy,
  FleetAgentOs,
  FleetAgentTrustStatus,
  FleetAssociationStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type {
  FleetAssignmentState,
  FleetAuditExportFormat,
  FleetDeploymentStatus,
  FleetDeploymentTargetState,
  FleetRolloutStrategy,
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
  TEMPLATE_BUNDLE_CONFLICT: 'TEMPLATE_BUNDLE_CONFLICT',
  CONFLICT: 'CONFLICT',
  OWNED_BY_MANUAL: 'OWNED_BY_MANUAL',
  RESTART_COOLDOWN: 'RESTART_COOLDOWN',
  FALLBACK_RAW_YAML: 'FALLBACK_RAW_YAML',
  FLEET_UNAVAILABLE: 'FLEET_UNAVAILABLE',
  INVALID_AUDIT_CURSOR: 'INVALID_AUDIT_CURSOR',
} as const;

export const FLEET_TERMINAL_OPERATION_STATUSES: readonly FleetOperationStatus[] =
  ['VERIFIED_HEALTHY', 'FAILED'];

export const FLEET_IN_PROGRESS_ASSIGNMENT_STATES: readonly FleetAssignmentState[] =
  ['PENDING'];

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

export const FLEET_CONFIG_STATE_LABEL: Record<FleetAgentConfigState, string> = {
  CONVERGED: 'Converged',
  PENDING: 'Pending',
  ERROR: 'Error',
  UNASSIGNED: 'Unassigned',
};

export const FLEET_AGENT_MANAGED_BY_LABEL: Record<FleetAgentManagedBy, string> =
  {
    POLICY: 'Policy',
    MANUAL: 'Manual',
  };

export const FLEET_ASSIGNMENT_STATE_LABEL: Record<
  FleetAssignmentState,
  string
> = {
  PENDING: 'PENDING',
  CONVERGED: 'CONVERGED',
  ERROR: 'ERROR',
  UNSPECIFIED: 'UNSPECIFIED',
};

export const FLEET_OPERATION_STATUS_LABEL: Record<
  FleetOperationStatus,
  string
> = {
  PENDING: 'PENDING',
  VERIFIED_HEALTHY: 'VERIFIED HEALTHY',
  FAILED: 'FAILED',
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
  IN_PROGRESS: 'Rolling out',
  COMPLETED: 'Succeeded',
  COMPLETED_WITH_FAILURES: 'Completed with errors',
  SCHEDULED: 'Scheduled',
  PAUSED: 'Paused',
  ROLLED_BACK: 'Rolled back',
  CANCELLED: 'Cancelled',
  UNSPECIFIED: 'Unspecified',
};

export const FLEET_ROLLOUT_STRATEGY_LABEL: Record<
  FleetRolloutStrategy,
  string
> = {
  immediate: 'Immediate',
  canary: 'Canary',
  rolling: 'Rolling Waves',
};

export const FLEET_AUDIT_EXPORT_FORMATS: readonly FleetAuditExportFormat[] = [
  'ndjson',
  'cef',
];

export const FLEET_DEPLOYMENT_TARGET_STATE_LABEL: Record<
  FleetDeploymentTargetState,
  string
> = {
  QUEUED: 'QUEUED',
  DISPATCHED: 'DISPATCHED',
  SKIPPED: 'SKIPPED',
  UNSPECIFIED: 'UNSPECIFIED',
};

export const FLEET_SKIP_REASON_LABEL: Record<string, string> = {
  OWNED_BY_MANUAL: 'Manual lock',
  AGENT_NOT_FOUND_OR_REVOKED: 'Agent not found or revoked',
  INCOMPATIBLE_RUNTIME: 'Incompatible runtime',
  DEPLOYMENT_CANCELLED: 'Deployment cancelled',
  MISSING_ENV_VARS: 'Missing required env vars',
  SUPERSEDED_BY_NEWER_DEPLOYMENT: 'Superseded by newer deployment',
  AUTO_ROLLBACK: 'Auto-rollback triggered',
  CANARY_HELD: 'Held at canary gate',
};

export const FLEET_PACKAGE_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  DOWNLOADING: 'Downloading',
  INSTALLING: 'Installing',
  INSTALLED: 'Installed',
  INSTALL_FAILED: 'Install Failed',
};

export const FLEET_AUDIT_KNOWN_ACTIONS = [
  'agent_management.fleet_invitation.created',
  'agent_management.fleet_invitation.cancelled',
  'agent_management.fleet_enrollment.synchronized',
  'agent_management.fleet_binding.revoked',
  'fleet.revision.created',
  'fleet.revision.composed',
  'fleet.assignment.updated',
  'fleet.assignment.rolled_back',
  'fleet.assignment.manual_released',
  'fleet.deployment.created',
  'fleet.deployment.resumed',
  'fleet.deployment.cancelled',
  'fleet.deployment.target_rolled_back',
  'fleet.policy.created',
  'fleet.policy.updated',
  'fleet.policy.deleted',
  'fleet.preview.executed',
  'fleet.snapshot.captured',
  'fleet.collector.restart_requested',
  'fleet.binary_upgrade.requested',
  'fleet.binary_upgrade.completed',
  'fleet.binary_upgrade.failed',
  'fleet.drift.healed',
  'fleet.otlp.credential_rotated',
] as const;
