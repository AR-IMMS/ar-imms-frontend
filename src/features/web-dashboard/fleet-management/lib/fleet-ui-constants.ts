import type { FleetComponentKind } from '@/types/fleet-config';
import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentTrustFilter,
  FleetAgentTrustStatus,
  FleetAssociationStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type {
  FleetAssignmentState,
  FleetDeploymentStatus,
  FleetDeploymentTargetState,
  FleetManagedBy,
} from '@/types/fleet-rollout';
import {
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_LABEL,
} from './fleet-constants';

export const FLEET_ROUTES = {
  inventory: '/fleet',
  configurations: '/fleet/configurations',
  deployments: '/fleet/deployments',
  policies: '/fleet/policies',
  audit: '/fleet/audit',
} as const;

export const FLEET_SEARCH_DEBOUNCE_MS = 300;
export const FLEET_INVENTORY_REFETCH_INTERVAL_MS = 30_000;
export const FLEET_ASSET_NODES_PAGE_SIZE = 100;
export const FLEET_MAX_VISIBLE_HOST_TAGS = 2;
export const FLEET_REVISION_PICKER_LIMIT = 50;
export const FLEET_ASSOCIATION_LIST_LIMIT = 50;
export const FLEET_AUDIT_LIST_LIMIT = 20;
export const FLEET_ASSIGNMENT_HISTORY_AUDIT_LIMIT = 100;
export const FLEET_DEFAULT_PREVIEW_PIPELINE = 'traces';
export const FLEET_DIAGNOSTICS_LINE_OPTIONS = [
  50, 100, 200, 500, 1000,
] as const;

export const FLEET_DIAGNOSTICS_TIMEOUT_OPTIONS = [
  5_000, 10_000, 15_000, 30_000,
] as const;

export const FLEET_CONVERGENCE_STEPS: readonly FleetAssignmentState[] = [
  'DESIRED',
  'RECEIVED',
  'APPLYING',
  'APPLIED',
  'EFFECTIVE',
];

export const FLEET_MANAGED_BY_LABEL: Record<FleetManagedBy, string> = {
  MANUAL: 'Manual',
  DEPLOYMENT: 'Deployment',
  POLICY: 'Policy',
};

export const FLEET_ASSOCIATION_STATUS_STYLES: Record<
  FleetAssociationStatus,
  string
> = {
  ACTIVE: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  REVOKED: 'border-critical/35 bg-critical/10 text-critical',
};

export type FleetSearchFilterStatus = 'ready' | 'debouncing' | 'invalid-uuid';

export const FLEET_LIST_RESULT_MESSAGES = {
  invalidUuid: 'Enter a complete valid Node UUID to filter agents.',
  debouncing: 'Updating search results…',
} as const;

export function getFleetSearchResultMessage(
  status: FleetSearchFilterStatus
): string | null {
  if (status === 'invalid-uuid') return FLEET_LIST_RESULT_MESSAGES.invalidUuid;
  if (status === 'debouncing') return FLEET_LIST_RESULT_MESSAGES.debouncing;
  return null;
}

export const FLEET_TRUST_STATUS_STYLES: Record<FleetAgentTrustStatus, string> =
  {
    ACTIVE: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
    REVOKED: 'border-critical/35 bg-critical/10 text-critical',
    UNKNOWN: 'border-border bg-surface-2 text-muted-foreground',
  };

export const FLEET_CONNECTIVITY_STYLES: Record<
  FleetAgentConnectivity,
  { badge: string; dot: string }
> = {
  ONLINE: {
    badge: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
    dot: 'bg-neon-green',
  },
  OFFLINE: {
    badge: 'border-critical/35 bg-critical/10 text-critical',
    dot: 'bg-critical',
  },
  UNKNOWN: {
    badge: 'border-border bg-surface-2 text-muted-foreground',
    dot: 'bg-muted-foreground',
  },
};

export const FLEET_OS_STYLES: Record<FleetAgentOs, string> = {
  linux: 'border-primary/35 bg-primary/10 text-primary',
  windows: 'border-entity-node/35 bg-entity-node/10 text-entity-node',
};

export const FLEET_ASSIGNMENT_STATE_STYLES: Record<
  FleetAssignmentState,
  string
> = {
  DESIRED: 'border-border bg-surface-2 text-muted-foreground',
  RECEIVED: 'border-primary/35 bg-primary/10 text-primary',
  APPLYING: 'border-amber/35 bg-amber/10 text-amber',
  APPLIED: 'border-primary/35 bg-primary/10 text-primary',
  EFFECTIVE: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  FAILED: 'border-critical/35 bg-critical/10 text-critical',
  CONFLICT: 'border-critical/35 bg-critical/10 text-critical',
  DRIFT_RECONCILE_HALTED: 'border-amber/35 bg-amber/10 text-amber',
};

export const FLEET_OPERATION_STATUS_STYLES: Record<
  FleetOperationStatus,
  string
> = {
  PENDING: 'border-border bg-surface-2 text-muted-foreground',
  SENT: 'border-primary/35 bg-primary/10 text-primary',
  IN_PROGRESS: 'border-amber/35 bg-amber/10 text-amber',
  SUCCEEDED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  VERIFIED_HEALTHY: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  FAILED: 'border-critical/35 bg-critical/10 text-critical',
  ACCEPTED: 'border-primary/35 bg-primary/10 text-primary',
  RUNNING: 'border-amber/35 bg-amber/10 text-amber',
  COMPLETED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  REJECTED: 'border-critical/35 bg-critical/10 text-critical',
  REQUIRES_ATTENTION: 'border-amber/35 bg-amber/10 text-amber',
};

export const FLEET_TRUST_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentTrustFilter;
  label: string;
}> = (['ACTIVE', 'REVOKED'] as const).map((value) => ({
  value,
  label: FLEET_TRUST_STATUS_LABEL[value],
}));

export const FLEET_DEPLOYMENT_STATUS_STYLES: Record<
  FleetDeploymentStatus,
  string
> = {
  IN_PROGRESS: 'border-amber/35 bg-amber/10 text-amber',
  COMPLETED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  COMPLETED_WITH_FAILURES: 'border-critical/35 bg-critical/10 text-critical',
  SCHEDULED: 'border-primary/35 bg-primary/10 text-primary',
  PAUSED: 'border-amber/40 bg-amber/10 text-amber',
  ROLLED_BACK: 'border-critical/40 bg-critical/10 text-critical',
};

export const FLEET_DEPLOYMENT_TARGET_STATE_STYLES: Record<
  FleetDeploymentTargetState,
  string
> = {
  PENDING_OFFLINE: 'border-border bg-surface-2 text-muted-foreground',
  IN_PROGRESS: 'border-primary/35 bg-primary/10 text-primary',
  EFFECTIVE: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  FAILED: 'border-critical/35 bg-critical/10 text-critical',
  SKIPPED: 'border-amber/35 bg-amber/10 text-amber',
  UNSPECIFIED: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetDeploymentStatus;
  label: string;
}> = [
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'PAUSED', label: 'Paused' },
  { value: 'ROLLED_BACK', label: 'Rolled Back' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'COMPLETED_WITH_FAILURES', label: 'Completed with Failures' },
];

export const FLEET_DEPLOYMENT_TARGET_STATE_OPTIONS: ReadonlyArray<{
  value: FleetDeploymentTargetState;
  label: string;
}> = [
  { value: 'EFFECTIVE', label: 'Effective' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'PENDING_OFFLINE', label: 'Pending Offline' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'SKIPPED', label: 'Skipped' },
];

export type FleetPolicyEnabledFilter = 'ENABLED' | 'DISABLED';

export const FLEET_POLICY_ENABLED_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetPolicyEnabledFilter;
  label: string;
}> = [
  { value: 'ENABLED', label: 'Enabled' },
  { value: 'DISABLED', label: 'Disabled' },
];

export const FLEET_AUDIT_TIME_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  hours: number;
}> = [
  { id: '1h', label: 'Last 1h', hours: 1 },
  { id: '24h', label: 'Last 24h', hours: 24 },
  { id: '7d', label: 'Last 7d', hours: 168 },
  { id: '30d', label: 'Last 30d', hours: 720 },
];

export const FLEET_CONNECTIVITY_LABEL_MAP = FLEET_CONNECTIVITY_LABEL;
export const FLEET_OS_LABEL_MAP = FLEET_OS_LABEL;

export const FLEET_COMPONENT_KIND_ORDER: readonly FleetComponentKind[] = [
  'receiver',
  'processor',
  'exporter',
  'extension',
  'connector',
];

export const FLEET_CAPABILITY_LABELS: Record<string, string> = {
  AcceptsRemoteConfig: 'Remote Config',
  AcceptsRestartCommand: 'Restart Command',
  ReportsAvailableComponents: 'Available Components',
  ReportsEffectiveConfig: 'Effective Config',
  ReportsHealth: 'Health Reporting',
  ReportsHeartbeat: 'Heartbeat',
  ReportsStatus: 'Status Reporting',
};

export function buildEnrollCliCommand(
  os: FleetAgentOs,
  token: string,
  targetAgentId?: string
): string {
  const cleanToken = token.trim();
  const cleanTargetAgentId = targetAgentId?.trim();
  const agentFlag = cleanTargetAgentId
    ? ` --agent-id "${cleanTargetAgentId}"`
    : '';

  if (os === 'windows') {
    return `& agentctl.exe enroll --token "${cleanToken}"${agentFlag}`;
  }

  return `sudo agentctl enroll --token "${cleanToken}"${agentFlag}`;
}

export function formatFleetTimestamp(value?: string | null): string {
  if (!value) {
    return '—';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}

export function readRecordString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}
