import type { FleetAssignment, FleetAuditEvent } from '@/types/fleet-rollout';
import {
  buildAgentAssignmentHistory,
  type FleetAssignmentHistoryEntry,
} from './fleet-assignment-history';

export interface FleetRollbackCandidate {
  revisionId: string;
  isPrevious: boolean;
  source: string;
  hashPreview?: string;
  timestamp?: string;
}

/**
 * Derives deduplicated rollback target candidates strictly from this agent's assignment history.
 */
export function buildAgentRollbackCandidates(
  assignment: FleetAssignment | null,
  auditEvents: readonly FleetAuditEvent[]
): FleetRollbackCandidate[] {
  if (!assignment) {
    return [];
  }

  const history = buildAgentAssignmentHistory(assignment, auditEvents);
  const byRevisionId = new Map<string, FleetAssignmentHistoryEntry>();
  for (const entry of history) {
    if (
      entry.status !== 'SUPERSEDED' ||
      !entry.canRollback ||
      entry.revisionId === assignment.desired_revision_id ||
      byRevisionId.has(entry.revisionId)
    ) {
      continue;
    }
    byRevisionId.set(entry.revisionId, entry);
  }

  const candidates: FleetRollbackCandidate[] = [];
  const added = new Set<string>();

  if (
    assignment.previous_revision_id &&
    assignment.previous_revision_id !== assignment.desired_revision_id
  ) {
    const matched = byRevisionId.get(assignment.previous_revision_id);
    candidates.push({
      revisionId: assignment.previous_revision_id,
      isPrevious: true,
      source: matched?.source ?? 'PREVIOUS',
      hashPreview: matched?.hashPreview,
      timestamp: matched?.timestamp,
    });
    added.add(assignment.previous_revision_id);
  }

  for (const entry of byRevisionId.values()) {
    if (added.has(entry.revisionId)) {
      continue;
    }
    candidates.push({
      revisionId: entry.revisionId,
      isPrevious: false,
      source: entry.source,
      hashPreview: entry.hashPreview,
      timestamp: entry.timestamp,
    });
    added.add(entry.revisionId);
  }

  return candidates;
}
