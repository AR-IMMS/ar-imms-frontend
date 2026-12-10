import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type { FleetAssignmentState } from '@/types/fleet-rollout';
import {
  FLEET_AGENT_STATUS_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OS_LABEL,
} from './fleet-constants';

export const FLEET_SEARCH_DEBOUNCE_MS = 300;
export const FLEET_SEARCH_MIN_LENGTH = 2;
export const FLEET_SEARCH_MAX_LENGTH = 254;
export const FLEET_INVENTORY_AUTO_REFRESH_MS = 30_000;
export const FLEET_ASSET_NODES_PAGE_SIZE = 100;
export const FLEET_MAX_VISIBLE_HOST_TAGS = 2;

export const FLEET_LIST_SEARCH_HINTS = {
  tooShort: 'Enter at least 2 characters to search.',
  tooLong: 'Search can be at most 254 characters.',
  debouncing: 'Applying search…',
} as const;

export const FLEET_LIST_RESULT_MESSAGES = {
  tooShort:
    'Enter at least 2 characters to search by hostname, agent ID, or tags.',
  tooLong: 'Search can be at most 254 characters.',
  debouncing: 'Updating search results…',
} as const;

export function getFleetSearchResultMessage(
  status: 'ready' | 'debouncing' | 'too-short' | 'too-long'
): string | null {
  if (status === 'too-short') return FLEET_LIST_RESULT_MESSAGES.tooShort;
  if (status === 'too-long') return FLEET_LIST_RESULT_MESSAGES.tooLong;
  if (status === 'debouncing') return FLEET_LIST_RESULT_MESSAGES.debouncing;
  return null;
}

export const FLEET_AGENT_STATUS_STYLES: Record<FleetAgentStatus, string> = {
  ACTIVE: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  REVOKED: 'border-critical/35 bg-critical/10 text-critical',
  UNLINKED: 'border-border bg-surface-2 text-muted-foreground',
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

export const FLEET_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentStatus;
  label: string;
}> = (['ACTIVE', 'REVOKED', 'UNLINKED'] as const).map((value) => ({
  value,
  label: FLEET_AGENT_STATUS_LABEL[value],
}));

export const FLEET_CONNECTIVITY_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentConnectivity;
  label: string;
}> = (['ONLINE', 'OFFLINE', 'UNKNOWN'] as const).map((value) => ({
  value,
  label: FLEET_CONNECTIVITY_LABEL[value],
}));

export const FLEET_OS_FILTER_OPTIONS: ReadonlyArray<{
  value: FleetAgentOs;
  label: string;
}> = (['linux', 'windows'] as const).map((value) => ({
  value,
  label: FLEET_OS_LABEL[value],
}));

export function buildEnrollCliCommand(
  os: FleetAgentOs,
  token: string,
  agentId?: string
): string {
  const cleanToken = token.trim();
  const cleanAgentId = agentId?.trim();
  const agentFlag = cleanAgentId ? ` --agent-id "${cleanAgentId}"` : '';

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
