import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentTrustStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type { FleetAssignmentState } from '@/types/fleet-rollout';
import {
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_LABEL,
} from './fleet-constants';

export const FLEET_SEARCH_DEBOUNCE_MS = 300;
export const FLEET_INVENTORY_REFETCH_INTERVAL_MS = 30_000;
export const FLEET_ASSET_NODES_PAGE_SIZE = 100;
export const FLEET_MAX_VISIBLE_HOST_TAGS = 2;

export type FleetSearchFilterStatus = 'ready' | 'debouncing' | 'invalid-uuid';

export const FLEET_LIST_SEARCH_HINTS = {
  invalidUuid:
    'Enter a valid Node UUID (e.g. 550e8400-e29b-41d4-a716-446655440000).',
  debouncing: 'Applying Node ID filter…',
} as const;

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
};

export const FLEET_TRUST_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentTrustStatus;
  label: string;
}> = (['ACTIVE', 'REVOKED'] as const).map((value) => ({
  value,
  label: FLEET_TRUST_STATUS_LABEL[value],
}));

export const FLEET_CONNECTIVITY_LABEL_MAP = FLEET_CONNECTIVITY_LABEL;
export const FLEET_OS_LABEL_MAP = FLEET_OS_LABEL;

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
