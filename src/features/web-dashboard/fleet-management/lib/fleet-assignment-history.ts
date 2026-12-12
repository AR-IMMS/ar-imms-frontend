import type { FleetAssignment, FleetAuditEvent } from '@/types/fleet-rollout';
import { formatAuditActor } from './fleet-utils';

export type FleetAssignmentHistoryStatus = 'ACTIVE' | 'SUPERSEDED';

export interface FleetAssignmentHistoryEntry {
  key: string;
  revisionId: string;
  hashPreview?: string;
  source: string;
  actorOrOwner?: string;
  isUserActor: boolean;
  timestamp?: string;
  status: FleetAssignmentHistoryStatus;
  canRollback: boolean;
}

const REVISION_CHANGE_FIELDS = [
  'revision_id',
  'desired_revision_id',
  'target_revision_id',
] as const;

const PREVIOUS_REVISION_CHANGE_FIELDS = ['previous_revision_id'] as const;

const HASH_CHANGE_FIELDS = ['desired_hash', 'revision_hash', 'sha256'] as const;

const ASSIGNMENT_ACTION_KEYWORDS = [
  'assign',
  'rollback',
  'manual',
  'deployment',
  'policy',
] as const;

function readNonEmptyString(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function readChangeField(
  event: FleetAuditEvent,
  fields: readonly string[],
  edge: 'after-or-before' | 'before-only' = 'after-or-before'
): string | null {
  const { changes } = event;
  if (Array.isArray(changes)) {
    for (const fieldName of fields) {
      const matched = changes.find((item) => item.field === fieldName);
      if (matched) {
        const candidate =
          edge === 'before-only'
            ? readNonEmptyString(matched.before)
            : (readNonEmptyString(matched.after) ??
              readNonEmptyString(matched.before));
        if (candidate) {
          return candidate;
        }
      }
    }
  } else if (changes && typeof changes === 'object' && edge !== 'before-only') {
    for (const fieldName of fields) {
      const candidate = readNonEmptyString(changes[fieldName]);
      if (candidate) {
        return candidate;
      }
    }
  }
  return null;
}

function extractPriorRevisionIdFromAuditEvent(
  event: FleetAuditEvent
): string | null {
  return (
    readChangeField(event, PREVIOUS_REVISION_CHANGE_FIELDS) ??
    readChangeField(event, REVISION_CHANGE_FIELDS, 'before-only')
  );
}

/**
 * Extracts the affected config revision ID from a Fleet audit event.
 */
export function extractRevisionIdFromAuditEvent(
  event: FleetAuditEvent
): string | null {
  const fromChanges = readChangeField(event, REVISION_CHANGE_FIELDS);
  if (fromChanges) {
    return fromChanges;
  }

  const { resource } = event;
  if (resource && typeof resource === 'object') {
    const resourceType = readNonEmptyString(resource.type)?.toLowerCase() ?? '';
    if (resourceType.includes('revision')) {
      return readNonEmptyString(resource.id);
    }
  }

  return null;
}

function resolveAuditSource(event: FleetAuditEvent): string {
  const raw = `${event.action ?? ''} ${event.event_type ?? ''}`.toLowerCase();
  if (raw.includes('rollback')) {
    return 'ROLLBACK';
  }
  if (raw.includes('policy')) {
    return 'POLICY';
  }
  if (raw.includes('deployment')) {
    return 'DEPLOYMENT';
  }
  if (raw.includes('assign') || raw.includes('manual')) {
    return 'MANUAL';
  }
  return (event.action ?? event.event_type ?? 'AUDIT').toUpperCase();
}

function resolveAuditActorInfo(actor: FleetAuditEvent['actor']): {
  actorId: string;
  isUserActor: boolean;
} {
  if (actor && typeof actor === 'object') {
    const isService = actor.type === 'service';
    const rawId =
      readNonEmptyString(actor.id) ??
      readNonEmptyString(actor.actor_id) ??
      formatAuditActor(actor);
    return { actorId: rawId, isUserActor: !isService };
  }
  return {
    actorId: formatAuditActor(actor),
    isUserActor: true,
  };
}

function isAssignmentAuditEvent(event: FleetAuditEvent): boolean {
  const combined =
    `${event.action ?? ''} ${event.event_type ?? ''}`.toLowerCase();
  if (combined.includes('revision.created')) {
    return false;
  }
  return (
    ASSIGNMENT_ACTION_KEYWORDS.some((kw) => combined.includes(kw)) ||
    extractRevisionIdFromAuditEvent(event) !== null
  );
}

/**
 * Builds a deduplicated assignment timeline from the live assignment state and per-agent audit trail.
 */
export function buildAgentAssignmentHistory(
  assignment: FleetAssignment,
  auditEvents: readonly FleetAuditEvent[]
): FleetAssignmentHistoryEntry[] {
  const isManualOrNoOwner =
    assignment.managed_by === 'MANUAL' || !assignment.owner_id;

  const entries: FleetAssignmentHistoryEntry[] = [
    {
      key: `current-${assignment.desired_revision_id}`,
      revisionId: assignment.desired_revision_id,
      ...(assignment.desired_hash
        ? { hashPreview: assignment.desired_hash.slice(0, 12) }
        : {}),
      source: assignment.managed_by,
      actorOrOwner:
        assignment.managed_by === 'MANUAL'
          ? assignment.updated_by || assignment.owner_id
          : assignment.owner_id || assignment.updated_by,
      isUserActor: isManualOrNoOwner,
      timestamp: assignment.updated_at ?? assignment.effective_at,
      status: 'ACTIVE',
      canRollback: false,
    },
  ];

  const seenAuditSignatures = new Set<string>();
  const representedRevisions = new Set<string>([
    assignment.desired_revision_id,
  ]);
  const fallbackPriorRevisions: Array<{
    revisionId: string;
    timestamp?: string;
  }> = [];

  auditEvents.forEach((evt, index) => {
    if (!isAssignmentAuditEvent(evt)) {
      return;
    }

    const timestamp = evt.occurred_at ?? evt.recorded_at;
    const priorRevisionId = extractPriorRevisionIdFromAuditEvent(evt);
    if (priorRevisionId) {
      fallbackPriorRevisions.push({
        revisionId: priorRevisionId,
        timestamp,
      });
    }

    const revisionId = extractRevisionIdFromAuditEvent(evt);
    if (!revisionId) {
      return;
    }

    const isCurrentAudit =
      revisionId === assignment.desired_revision_id &&
      (index === 0 ||
        (Boolean(timestamp) && timestamp === assignment.updated_at));
    if (isCurrentAudit) {
      return;
    }

    const signature = evt.event_id || `${revisionId}-${timestamp ?? index}`;
    if (seenAuditSignatures.has(signature)) {
      return;
    }
    seenAuditSignatures.add(signature);
    representedRevisions.add(revisionId);

    const hashRaw = readChangeField(evt, HASH_CHANGE_FIELDS);
    const { actorId, isUserActor } = resolveAuditActorInfo(evt.actor);

    entries.push({
      key: `audit-${signature}`,
      revisionId,
      ...(hashRaw ? { hashPreview: hashRaw.slice(0, 12) } : {}),
      source: resolveAuditSource(evt),
      actorOrOwner: actorId,
      isUserActor,
      timestamp,
      status: 'SUPERSEDED',
      canRollback: revisionId !== assignment.desired_revision_id,
    });
  });

  if (
    assignment.previous_revision_id &&
    !representedRevisions.has(assignment.previous_revision_id)
  ) {
    representedRevisions.add(assignment.previous_revision_id);
    entries.push({
      key: `previous-${assignment.previous_revision_id}`,
      revisionId: assignment.previous_revision_id,
      source: 'PREVIOUS',
      isUserActor: false,
      status: 'SUPERSEDED',
      canRollback:
        assignment.previous_revision_id !== assignment.desired_revision_id,
    });
  }

  for (const prior of fallbackPriorRevisions) {
    if (representedRevisions.has(prior.revisionId)) {
      continue;
    }
    representedRevisions.add(prior.revisionId);
    entries.push({
      key: `prior-${prior.revisionId}`,
      revisionId: prior.revisionId,
      source: 'PREVIOUS',
      isUserActor: false,
      timestamp: prior.timestamp,
      status: 'SUPERSEDED',
      canRollback: prior.revisionId !== assignment.desired_revision_id,
    });
  }

  return entries;
}
