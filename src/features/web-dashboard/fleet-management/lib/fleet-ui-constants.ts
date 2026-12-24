import { formatDistanceToNowStrict } from 'date-fns';
import { FLEET_BOOTSTRAP_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import type { FleetComponentKind } from '@/types/fleet-config';
import type {
  FleetAgentConfigState,
  FleetAgentConnectivity,
  FleetAgentConnectivityFilter,
  FleetAgentManagedBy,
  FleetAgentOs,
  FleetAgentTrustFilter,
  FleetAgentTrustStatus,
  FleetAssociationStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type {
  FleetAssignmentState,
  FleetDeploymentStatus,
  FleetDeploymentTargetAssignmentState,
  FleetDeploymentTargetState,
  FleetManagedBy,
} from '@/types/fleet-rollout';
import {
  FLEET_AGENT_MANAGED_BY_LABEL,
  FLEET_CONFIG_STATE_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_DEPLOYMENT_STATUS_LABEL,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_LABEL,
} from './fleet-constants';

export const FLEET_ROUTES = {
  inventory: '/fleet',
  configurations: '/fleet/configurations',
  configurationNew: (opts?: {
    mode?: 'templates' | 'visual' | 'yaml';
    cloneFrom?: string;
  }) => {
    const params = new URLSearchParams();
    if (opts?.mode) {
      params.set('mode', opts.mode);
    }
    if (opts?.cloneFrom) {
      params.set('cloneFrom', opts.cloneFrom);
    }
    const qs = params.toString();
    return qs ? `/fleet/configurations/new?${qs}` : '/fleet/configurations/new';
  },
  configurationDetail: (configId: string, revisionId?: string) =>
    `/fleet/configurations/${encodeURIComponent(configId)}${
      revisionId ? `?revision=${encodeURIComponent(revisionId)}` : ''
    }`,
  configurationEdit: (configId: string) =>
    `/fleet/configurations/${encodeURIComponent(configId)}/edit`,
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
  'PENDING',
  'CONVERGED',
];

export const FLEET_MANAGED_BY_LABEL: Record<FleetManagedBy, string> = {
  MANUAL: 'Manual',
  POLICY: 'Policy',
  UNSPECIFIED: 'Unspecified',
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
  PENDING: 'border-amber/35 bg-amber/10 text-amber',
  CONVERGED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  ERROR: 'border-critical/35 bg-critical/10 text-critical',
  UNSPECIFIED: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_OPERATION_STATUS_STYLES: Record<
  FleetOperationStatus,
  string
> = {
  PENDING: 'border-amber/35 bg-amber/10 text-amber',
  VERIFIED_HEALTHY: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  FAILED: 'border-critical/35 bg-critical/10 text-critical',
};

export const FLEET_TRUST_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentTrustFilter;
  label: string;
}> = (['ACTIVE', 'REVOKED'] as const).map((value) => ({
  value,
  label: FLEET_TRUST_STATUS_LABEL[value],
}));

export const FLEET_CONFIG_STATE_STYLES: Record<FleetAgentConfigState, string> =
  {
    CONVERGED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
    PENDING: 'border-amber/35 bg-amber/10 text-amber',
    ERROR: 'border-critical/35 bg-critical/10 text-critical',
    UNASSIGNED: 'border-border bg-surface-2 text-muted-foreground',
  };

export const FLEET_CONNECTIVITY_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentConnectivityFilter;
  label: string;
}> = [
  { value: 'ONLINE', label: 'Online' },
  { value: 'OFFLINE', label: 'Offline' },
];

export const FLEET_CONFIG_STATE_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentConfigState;
  label: string;
}> = (['CONVERGED', 'PENDING', 'ERROR', 'UNASSIGNED'] as const).map(
  (value) => ({
    value,
    label: FLEET_CONFIG_STATE_LABEL[value],
  })
);

export const FLEET_MANAGED_BY_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentManagedBy;
  label: string;
}> = (['POLICY', 'MANUAL'] as const).map((value) => ({
  value,
  label: FLEET_AGENT_MANAGED_BY_LABEL[value],
}));

export const FLEET_OS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentOs;
  label: string;
}> = (['linux', 'windows'] as const).map((value) => ({
  value,
  label: FLEET_OS_LABEL[value],
}));

export const FLEET_DEPLOYMENT_STATUS_STYLES: Record<
  FleetDeploymentStatus,
  string
> = {
  IN_PROGRESS: 'border-amber/35 bg-amber/10 text-amber',
  COMPLETED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  COMPLETED_WITH_FAILURES: 'border-critical/35 bg-critical/10 text-critical',
  SCHEDULED: 'border-sky-500/35 bg-sky-500/10 text-sky-400 light:text-sky-700',
  PAUSED: 'border-amber/35 bg-amber/10 text-amber',
  ROLLED_BACK: 'border-critical/35 bg-critical/10 text-critical',
  CANCELLED: 'border-border bg-surface-2 text-muted-foreground',
  UNSPECIFIED: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_DEPLOYMENT_STATUS_DOT_STYLES: Record<
  FleetDeploymentStatus,
  string
> = {
  IN_PROGRESS: 'bg-amber',
  COMPLETED: 'bg-neon-green',
  COMPLETED_WITH_FAILURES: 'bg-critical',
  SCHEDULED: 'bg-sky-400 light:bg-sky-600',
  PAUSED: 'bg-amber',
  ROLLED_BACK: 'bg-critical',
  CANCELLED: 'bg-muted-foreground',
  UNSPECIFIED: 'bg-muted-foreground',
};

export const FLEET_DEPLOYMENT_TARGET_STATE_STYLES: Record<
  FleetDeploymentTargetState,
  string
> = {
  QUEUED: 'border-border bg-surface-2 text-muted-foreground',
  DISPATCHED: 'border-primary/35 bg-primary/10 text-primary',
  SKIPPED: 'border-amber/35 bg-amber/10 text-amber',
  UNSPECIFIED: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_DEPLOYMENT_TARGET_ASSIGNMENT_STATE_STYLES: Record<
  FleetDeploymentTargetAssignmentState,
  string
> = {
  PENDING: 'border-amber/35 bg-amber/10 text-amber',
  CONVERGED: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  ERROR: 'border-critical/35 bg-critical/10 text-critical',
};

export const FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetDeploymentStatus;
  label: string;
}> = (
  [
    'IN_PROGRESS',
    'SCHEDULED',
    'PAUSED',
    'COMPLETED',
    'COMPLETED_WITH_FAILURES',
    'ROLLED_BACK',
    'CANCELLED',
  ] as const
).map((value) => ({
  value,
  label: FLEET_DEPLOYMENT_STATUS_LABEL[value],
}));

export const FLEET_DEPLOYMENT_TARGET_STATE_OPTIONS: ReadonlyArray<{
  value: FleetDeploymentTargetState;
  label: string;
}> = [
  { value: 'QUEUED', label: 'Queued' },
  { value: 'DISPATCHED', label: 'Dispatched' },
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

export const FLEET_REENROLL_CLI_COMMAND = 'agentctl enroll';

export function buildEnrollCliCommand(
  os: FleetAgentOs,
  token: string,
  origin?: string
): string {
  const cleanToken = token.trim();
  const resolvedOrigin =
    origin?.trim() ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  if (os === 'windows') {
    const scriptUrl = `${resolvedOrigin}${FLEET_BOOTSTRAP_ENDPOINTS.INSTALL_PS1}`;
    return `$env:AR_IMMS_FLEET_INVITATION_TOKEN = "${cleanToken}"\nirm "${scriptUrl}" | iex`;
  }

  const scriptUrl = `${resolvedOrigin}${FLEET_BOOTSTRAP_ENDPOINTS.INSTALL_SH}`;
  return `export AR_IMMS_FLEET_INVITATION_TOKEN="${cleanToken}"\ncurl -fsSL "${scriptUrl}" | sudo -E bash`;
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

export function formatFleetShortTimestamp(value?: string | null): string {
  if (!value) {
    return '—';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function formatFleetRelativeTime(value?: string | null): string {
  if (!value) {
    return 'Never connected';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  const diffMs = Date.now() - parsed.getTime();
  if (diffMs >= 0 && diffMs < 45_000) {
    return 'just now';
  }
  return formatDistanceToNowStrict(parsed, { addSuffix: true });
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
