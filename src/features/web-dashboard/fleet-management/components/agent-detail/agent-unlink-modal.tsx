'use client';

import { AlertTriangle, Unlink } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import { useUnlinkFleetAssetAssociationMutation } from '@/hooks/fleet/use-fleet-inventory-mutations';
import { useFleetAssetAssociationListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgent } from '@/types/fleet-inventory';
import { FLEET_ASSOCIATION_STATUS_LABEL } from '../../lib/fleet-constants';
import {
  FLEET_ASSOCIATION_LIST_LIMIT,
  FLEET_ASSOCIATION_STATUS_STYLES,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { extractOperationIdFromLocation } from '../../lib/fleet-utils';
import { useFleetStore } from '../../hooks/useFleetStore';

interface AgentUnlinkModalProps {
  agent: FleetAgent;
  nodeName?: string;
  onClose: () => void;
}

export function AgentUnlinkModal({
  agent,
  nodeName,
  onClose,
}: AgentUnlinkModalProps) {
  const setActiveOperation = useFleetStore((s) => s.setActiveOperation);
  const associationId = agent.asset_association?.asset_association_id ?? '';
  const associationsQuery = useFleetAssetAssociationListQuery({
    agent_id: agent.agent_id,
    limit: FLEET_ASSOCIATION_LIST_LIMIT,
  });
  const unlinkMutation = useUnlinkFleetAssetAssociationMutation();

  const detailRecord =
    associationsQuery.data?.data.find(
      (item) => item.asset_association_id === associationId
    ) ??
    associationsQuery.data?.data.find(
      (item) => item.association_status === 'ACTIVE'
    );

  const effectiveAssocId = detailRecord?.asset_association_id || associationId;
  const effectiveStatus =
    detailRecord?.association_status ??
    agent.asset_association?.association_status;
  const effectiveNodeId = detailRecord?.node_id ?? agent.node?.id;

  function handleConfirmUnlink() {
    if (!effectiveAssocId) {
      return;
    }
    unlinkMutation.mutate(effectiveAssocId, {
      onSuccess: (result) => {
        const operationId =
          result.data.operation_id ||
          extractOperationIdFromLocation(result.headers);
        if (operationId) {
          setActiveOperation({
            operationId,
            type: 'UNLINK',
            agentId: agent.agent_id,
          });
        }
        onClose();
      },
    });
  }

  const errorMessage = unlinkMutation.isError
    ? isApiError(unlinkMutation.error)
      ? unlinkMutation.error.message
      : 'Failed to submit unlink operation.'
    : null;

  return (
    <ModalLayout
      title="Unlink Agent from Asset"
      maxWidth="max-w-lg"
      isPending={unlinkMutation.isPending}
      onClose={onClose}
    >
      <div className="custom-scrollbar space-y-4 overflow-y-auto p-6">
        <div className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs text-critical">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Unlinking revokes this asset association, closes the live OpAMP
            session, and invalidates the agent credential for the bound node.
          </p>
        </div>

        <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Target Asset / Node</dt>
            <dd className="font-mono font-semibold text-foreground">
              {nodeName || agent.node?.name || 'Mapped Node'}
            </dd>
          </div>
          {effectiveNodeId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground">Node ID</dt>
              <dd>
                <CopyableUserId value={effectiveNodeId} />
              </dd>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Agent ID</dt>
            <dd>
              <CopyableUserId value={agent.agent_id} />
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Association ID</dt>
            <dd>
              {effectiveAssocId ? (
                <CopyableUserId value={effectiveAssocId} />
              ) : (
                <span className="font-mono text-muted-foreground">—</span>
              )}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Association Status</dt>
            <dd>
              {effectiveStatus ? (
                <span
                  className={`rounded border px-2 py-0.5 font-mono font-medium ${FLEET_ASSOCIATION_STATUS_STYLES[effectiveStatus]}`}
                >
                  {FLEET_ASSOCIATION_STATUS_LABEL[effectiveStatus]}
                </span>
              ) : (
                <span className="font-mono text-muted-foreground">—</span>
              )}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Created At</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {associationsQuery.isLoading
                ? 'Loading…'
                : formatFleetTimestamp(detailRecord?.created_at)}
            </dd>
          </div>
          {detailRecord?.invitation_id ? (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground">Invitation ID</dt>
              <dd>
                <CopyableUserId value={detailRecord.invitation_id} />
              </dd>
            </div>
          ) : null}
        </dl>

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={unlinkMutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmUnlink}
            disabled={!effectiveAssocId || unlinkMutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-destructive px-4 text-xs font-semibold text-destructive-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Unlink className="size-3.5" aria-hidden="true" />
            <span>
              {unlinkMutation.isPending ? 'Unlinking…' : 'Confirm Unlink'}
            </span>
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
