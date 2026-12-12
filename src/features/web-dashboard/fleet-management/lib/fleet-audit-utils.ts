import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAuditEvent } from '@/types/fleet-rollout';
import { FLEET_ERROR_CODES } from './fleet-constants';
import { FLEET_ROUTES } from './fleet-ui-constants';
import { formatAuditActor } from './fleet-utils';
import { isFleetUuid } from '../components/shared/fleet-actor-identity';

export interface NormalizedAuditActor {
  id: string;
  kind: 'user' | 'service' | 'system';
}

export interface NormalizedAuditResource {
  type: string;
  id: string;
  routeTarget?: 'configurations' | 'deployments' | 'policies' | 'inventory';
  routeHref?: string;
}

export interface NormalizedAuditChangeRow {
  field: string;
  beforeText: string;
  afterText: string;
}

export function normalizeAuditActor(
  actor: FleetAuditEvent['actor']
): NormalizedAuditActor {
  if (actor && typeof actor === 'object') {
    const rawType =
      typeof actor.type === 'string' ? actor.type.toLowerCase() : '';
    const id =
      (typeof actor.id === 'string' && actor.id.trim()) ||
      (typeof actor.actor_id === 'string' && actor.actor_id.trim()) ||
      formatAuditActor(actor);

    if (rawType === 'service') {
      return { id, kind: 'service' };
    }
    if (isFleetUuid(id)) {
      return { id, kind: 'user' };
    }
    return { id, kind: rawType === 'user' ? 'user' : 'system' };
  }

  const label = formatAuditActor(actor);
  return {
    id: label,
    kind: isFleetUuid(label) ? 'user' : 'system',
  };
}

export function extractAuditResource(
  event: FleetAuditEvent
): NormalizedAuditResource | null {
  const { resource } = event;
  if (!resource || typeof resource !== 'object') {
    return null;
  }
  const type = typeof resource.type === 'string' ? resource.type.trim() : '';
  const id = typeof resource.id === 'string' ? resource.id.trim() : '';
  if (!type && !id) {
    return null;
  }

  const lower = type.toLowerCase();
  if (lower.includes('revision')) {
    return {
      type,
      id,
      routeTarget: 'configurations',
      routeHref: FLEET_ROUTES.configurations,
    };
  }
  if (lower.includes('deployment')) {
    return {
      type,
      id,
      routeTarget: 'deployments',
      routeHref: FLEET_ROUTES.deployments,
    };
  }
  if (lower.includes('policy')) {
    return {
      type,
      id,
      routeTarget: 'policies',
      routeHref: FLEET_ROUTES.policies,
    };
  }
  if (lower.includes('agent')) {
    return {
      type,
      id,
      routeTarget: 'inventory',
      routeHref: FLEET_ROUTES.inventory,
    };
  }

  return { type: type || 'resource', id };
}

function formatChangeValue(value: unknown): string {
  if (value === undefined || value === null) {
    return '—';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function normalizeAuditChanges(
  changes: FleetAuditEvent['changes']
): NormalizedAuditChangeRow[] {
  if (!changes) {
    return [];
  }
  if (Array.isArray(changes)) {
    return changes.map((entry) => ({
      field: entry.field,
      beforeText: formatChangeValue(entry.before),
      afterText: formatChangeValue(entry.after),
    }));
  }
  if (typeof changes === 'object') {
    return Object.entries(changes).map(([field, val]) => ({
      field,
      beforeText: '—',
      afterText: formatChangeValue(val),
    }));
  }
  return [];
}

export function extractAuditContextIds(context: FleetAuditEvent['context']): {
  requestId: string | null;
  traceId: string | null;
} {
  if (!context || typeof context !== 'object') {
    return { requestId: null, traceId: null };
  }
  const requestId =
    typeof context.request_id === 'string' && context.request_id.trim()
      ? context.request_id.trim()
      : null;
  const traceId =
    typeof context.trace_id === 'string' && context.trace_id.trim()
      ? context.trace_id.trim()
      : null;
  return { requestId, traceId };
}

export function toIsoDateTimeOrUndefined(
  localValue: string
): string | undefined {
  const trimmed = localValue.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString();
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function computeAuditPresetRange(hours: number): {
  fromLocal: string;
  toLocal: string;
} {
  const now = new Date();
  const from = new Date(now.getTime() - hours * 3_600_000);
  return {
    fromLocal: toLocalDateTimeInput(from),
    toLocal: toLocalDateTimeInput(now),
  };
}

export function isInvalidAuditCursorError(error: unknown): boolean {
  return (
    isApiError(error) &&
    error.status === 400 &&
    error.code === FLEET_ERROR_CODES.INVALID_AUDIT_CURSOR
  );
}
