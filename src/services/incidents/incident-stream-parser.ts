import type { IncidentSseEvent } from '../../types/incident';

const ALERT_INVALIDATING_EVENTS = new Set([
  'incident.candidate_created',
  'incident.status_changed',
  'incident.recovery_observed',
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Parses a single SSE frame block into a typed IncidentSseEvent. */
export function parseSseBlock(block: string): IncidentSseEvent | null {
  const lines = block.split(/\r?\n/);
  let id: string | null = null;
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const rawLine of lines) {
    if (!rawLine || rawLine.startsWith(':')) {
      continue;
    }
    const colonIndex = rawLine.indexOf(':');
    const field = colonIndex === -1 ? rawLine : rawLine.slice(0, colonIndex);
    const rawValue =
      colonIndex === -1 ? '' : rawLine.slice(colonIndex + 1).replace(/^ /, '');

    if (field === 'id') {
      id = rawValue;
    } else if (field === 'event') {
      eventName = rawValue || 'message';
    } else if (field === 'data') {
      dataLines.push(rawValue);
    }
  }

  if (dataLines.length === 0 && !id && eventName === 'message') {
    return null;
  }

  const rawData = dataLines.join('\n');
  let parsed: Record<string, unknown> | null = null;
  if (rawData) {
    try {
      const candidate: unknown = JSON.parse(rawData);
      if (isPlainRecord(candidate)) {
        parsed = candidate;
      }
    } catch {
      parsed = null;
    }
  }

  return {
    id,
    event: eventName,
    event_id:
      parsed && typeof parsed.event_id === 'string'
        ? parsed.event_id
        : undefined,
    incident_id:
      parsed && typeof parsed.incident_id === 'string'
        ? parsed.incident_id
        : null,
    investigation_id:
      parsed && typeof parsed.investigation_id === 'string'
        ? parsed.investigation_id
        : undefined,
    failure_code:
      parsed && typeof parsed.failure_code === 'string'
        ? parsed.failure_code
        : undefined,
    previous_status:
      parsed && typeof parsed.previous_status === 'string'
        ? parsed.previous_status
        : undefined,
    status:
      parsed && typeof parsed.status === 'string' ? parsed.status : undefined,
    severity:
      parsed && typeof parsed.severity === 'string'
        ? parsed.severity
        : undefined,
    retry:
      parsed && typeof parsed.retry === 'boolean' ? parsed.retry : undefined,
    model:
      parsed && typeof parsed.model === 'string' ? parsed.model : undefined,
    top_root_asset_ref:
      parsed &&
      (typeof parsed.top_root_asset_ref === 'string' ||
        parsed.top_root_asset_ref === null)
        ? parsed.top_root_asset_ref
        : undefined,
    occurred_at:
      parsed && typeof parsed.occurred_at === 'string'
        ? parsed.occurred_at
        : undefined,
    rawData,
    receivedAt: new Date().toISOString(),
  };
}

/** Returns true for SSE keepalive heartbeat frames that must not trigger cache invalidation. */
export function isHeartbeatSseEvent(
  event: Pick<IncidentSseEvent, 'event'>
): boolean {
  return event.event.trim().toLowerCase() === 'heartbeat';
}

/** Returns true only when an SSE event can affect the normalized alerts list. */
export function shouldInvalidateAlertsForSseEvent(eventName: string): boolean {
  return ALERT_INVALIDATING_EVENTS.has(eventName.trim());
}
