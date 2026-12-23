'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, KeyRound, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useCancelFleetInvitationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetInvitationSummaryItem } from '@/types/fleet-inventory';
import {
  formatFleetRelativeTime,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import type { MappedNodeInfo } from './fleet-inventory-table';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface FleetPendingInvitationsTableProps {
  invitations: FleetInvitationSummaryItem[];
  nodeLookup: Map<string, MappedNodeInfo>;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canManageEnrollment: boolean;
  onRetry: () => void;
  onOpenEnroll: () => void;
}

export function FleetPendingInvitationsTable({
  invitations,
  nodeLookup,
  isLoading,
  isError,
  error,
  isFetching,
  canManageEnrollment,
  onRetry,
  onOpenEnroll,
}: FleetPendingInvitationsTableProps) {
  const cancelInvitation = useCancelFleetInvitationMutation();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (invitation: FleetInvitationSummaryItem) => {
    setCancellingId(invitation.invitation_id);
    try {
      await cancelInvitation.mutateAsync(invitation.invitation_id);
      toast.success(
        `Cancelled pending invitation for ${invitation.node.name ?? invitation.node.id}.`
      );
    } catch (err) {
      const message = isApiError(err)
        ? err.message
        : 'Unable to cancel enrollment invitation.';
      toast.error(message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load pending invitations. Check your permissions and try again."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={4} />
      ) : invitations.length === 0 ? (
        <FleetEmptyState
          icon={KeyRound}
          title="No pending invitations"
          description="Generate an enrollment invitation to onboard a new or revoked host into the Fleet."
          action={
            canManageEnrollment ? (
              <button
                type="button"
                onClick={onOpenEnroll}
                className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Enroll Agent
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                <th scope="col" className="px-4 py-3">
                  Node
                </th>
                <th scope="col" className="px-4 py-3">
                  Invitation ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Created By
                </th>
                <th scope="col" className="px-4 py-3">
                  Expires At
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {invitations.map((invitation) => {
                const nodeId = invitation.node.id;
                const lookupInfo = nodeLookup.get(nodeId);
                const nodeName =
                  invitation.node.name ?? lookupInfo?.name ?? 'Unnamed node';
                const nodeHref = lookupInfo?.rackId
                  ? `/monitoring/${encodeURIComponent(lookupInfo.rackId)}/${encodeURIComponent(nodeId)}`
                  : '/assets';
                const isCancelling =
                  cancellingId === invitation.invitation_id &&
                  cancelInvitation.isPending;

                return (
                  <tr
                    key={invitation.invitation_id}
                    className="transition-colors hover:bg-surface-2/70"
                  >
                    <td className="px-4 py-3 align-middle">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="max-w-56 truncate text-sm font-semibold text-foreground">
                            {nodeName}
                          </span>
                          <Link
                            href={nodeHref}
                            title={
                              lookupInfo?.rackId
                                ? 'Open node in Monitoring'
                                : 'Open Asset Management'
                            }
                            aria-label={`Open ${nodeName}`}
                            className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ArrowUpRight
                              className="size-3.5"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                        <div
                          title={nodeId}
                          className="max-w-56 truncate font-mono text-xs tabular-nums text-muted-foreground"
                        >
                          {nodeId}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <CopyableUserId value={invitation.invitation_id} />
                    </td>

                    <td className="px-4 py-3 align-middle font-mono text-xs text-foreground">
                      {invitation.created_by}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="space-y-0.5">
                        <div className="font-mono text-xs tabular-nums text-foreground">
                          {formatFleetTimestamp(invitation.expires_at)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatFleetRelativeTime(invitation.expires_at)}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right align-middle">
                      {canManageEnrollment ? (
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => void handleCancel(invitation)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <XCircle
                            className="size-3.5"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          <span>{isCancelling ? 'Cancelling…' : 'Cancel'}</span>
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
      )}
    </div>
  );
}
