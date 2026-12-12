'use client';

import { useMemo } from 'react';
import { History, RotateCcw } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import { useInfiniteFleetAgentAuditListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import type { FleetAssignment } from '@/types/fleet-rollout';
import { buildAgentAssignmentHistory } from '../../lib/fleet-assignment-history';
import {
  FLEET_ASSIGNMENT_HISTORY_AUDIT_LIMIT,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetTableSkeleton } from '../shared/fleet-state-views';

interface AgentAssignmentHistoryProps {
  agentId: string;
  assignment: FleetAssignment;
  canExecuteRollout: boolean;
  onRollbackToRevision: (_revisionId: string) => void;
}

export function AgentAssignmentHistory({
  agentId,
  assignment,
  canExecuteRollout,
  onRollbackToRevision,
}: AgentAssignmentHistoryProps) {
  const auditQuery = useInfiniteFleetAgentAuditListQuery(agentId, {
    limit: FLEET_ASSIGNMENT_HISTORY_AUDIT_LIMIT,
  });

  const auditEvents = useMemo(
    () => auditQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [auditQuery.data?.pages]
  );

  const entries = useMemo(
    () => buildAgentAssignmentHistory(assignment, auditEvents),
    [assignment, auditEvents]
  );

  const recordCountLabel = `${entries.length} ${
    entries.length === 1 ? 'record' : 'records'
  }`;

  return (
    <DetailSection
      title="Assignment History"
      icon={<History className="size-3.5 text-primary" strokeWidth={1.8} />}
      rightSlot={
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {recordCountLabel}
        </span>
      }
    >
      {auditQuery.isLoading && entries.length === 0 ? (
        <div className="p-3.5">
          <FleetTableSkeleton rows={2} />
        </div>
      ) : (
        <>
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2/50 font-mono text-xs font-medium text-muted-foreground">
                  <th scope="col" className="px-3.5 py-2">
                    Revision
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Source / Actor
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Status
                  </th>
                  <th scope="col" className="px-3.5 py-2 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((entry) => {
                  const revisionMeta = [
                    entry.hashPreview,
                    entry.timestamp
                      ? formatFleetTimestamp(entry.timestamp)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr key={entry.key}>
                      <td className="px-3.5 py-2.5 align-top">
                        <CopyableUserId value={entry.revisionId} size="xs" />
                        <div className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
                          {revisionMeta || '—'}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <div className="font-mono font-semibold text-foreground">
                          {entry.source}
                        </div>
                        <div className="mt-0.5">
                          {entry.actorOrOwner && entry.isUserActor ? (
                            <FleetActorIdentity
                              actorId={entry.actorOrOwner}
                              layout="stacked"
                            />
                          ) : entry.actorOrOwner ? (
                            <span
                              title={entry.actorOrOwner}
                              className="block max-w-36 truncate font-mono text-muted-foreground"
                            >
                              <CopyableUserId
                                value={entry.actorOrOwner}
                                size="xs"
                              />
                            </span>
                          ) : (
                            <span className="font-mono text-muted-foreground">
                              —
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-middle">
                        {entry.status === 'ACTIVE' ? (
                          <span className="font-mono font-medium text-neon-green">
                            Active
                          </span>
                        ) : (
                          <span className="font-mono text-muted-foreground">
                            Superseded
                          </span>
                        )}
                      </td>

                      <td className="px-3.5 py-2.5 text-right align-middle">
                        {entry.status === 'ACTIVE' ? (
                          <span className="font-mono text-muted-foreground">
                            Current
                          </span>
                        ) : canExecuteRollout && entry.canRollback ? (
                          <button
                            type="button"
                            onClick={() =>
                              onRollbackToRevision(entry.revisionId)
                            }
                            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-amber/50 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <RotateCcw
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <span>Rollback to this Revision</span>
                          </button>
                        ) : (
                          <span className="font-mono text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {auditQuery.hasNextPage ? (
            <div className="border-t border-border bg-surface-1 px-3.5 py-2 text-center">
              <button
                type="button"
                disabled={auditQuery.isFetchingNextPage}
                onClick={() => void auditQuery.fetchNextPage()}
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {auditQuery.isFetchingNextPage
                  ? 'Loading older history…'
                  : 'Load older history'}
              </button>
            </div>
          ) : null}
        </>
      )}
    </DetailSection>
  );
}
