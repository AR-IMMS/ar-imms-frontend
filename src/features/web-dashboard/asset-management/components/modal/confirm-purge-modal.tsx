'use client';

import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  usePurgeAssetMutation,
  usePurgeRackApiMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useAssetQrQuery,
  useRackQrQuery,
} from '@/hooks/asset/use-asset-queries';
import {
  usePurgeRoomMutation,
  usePurgeSiteMutation,
} from '@/hooks/asset/use-asset-topology-mutations';
import {
  useRoomMapQuery,
  useRoomsQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { PurgeModalState } from '../../hooks/asset-store.types';
import { useAssetStore } from '../../hooks/useAssetStore';
import { buildPurgeBlockers, PURGE_ENTITY_META } from './purge-modal-copy';

type ActivePurgeState = NonNullable<PurgeModalState>;

export default function ConfirmPurgeModal() {
  const purgeModalState = useAssetStore((s) => s.purgeModalState);
  const setPurgeModalState = useAssetStore((s) => s.setPurgeModalState);

  if (!purgeModalState) return null;

  return (
    <ConfirmPurgeModalContent
      key={`${purgeModalState.entityType}:${purgeModalState.entityId}`}
      state={purgeModalState}
      onCloseModal={() => setPurgeModalState(null)}
    />
  );
}

function ConfirmPurgeModalContent({
  state,
  onCloseModal,
}: {
  state: ActivePurgeState;
  onCloseModal: () => void;
}) {
  const {
    entityType,
    entityId,
    displayName,
    siteId,
    activeRackCount,
    isPlaced,
    placedNodeCount,
    isMaintenance,
    hasPendingOp,
  } = state;

  const purgeSite = usePurgeSiteMutation();
  const purgeRoom = usePurgeRoomMutation();
  const purgeRack = usePurgeRackApiMutation();
  const purgeAsset = usePurgeAssetMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const isSite = entityType === 'site';
  const isRoom = entityType === 'room';
  const isRack = entityType === 'rack';
  const isNode = entityType === 'node';

  const activeRoomsQuery = useRoomsQuery(entityId, undefined, isSite, 'ACTIVE');
  const retiredRoomsQuery = useRoomsQuery(
    entityId,
    undefined,
    isSite,
    'RETIRED'
  );
  const roomMapQuery = useRoomMapQuery(entityId, isRoom);
  const rackQrQuery = useRackQrQuery(entityId, isRack);
  const assetQrQuery = useAssetQrQuery(entityId, isNode);

  const isChecking =
    (isSite && (activeRoomsQuery.isLoading || retiredRoomsQuery.isLoading)) ||
    (isRoom && roomMapQuery.isLoading) ||
    (isRack && rackQrQuery.isLoading) ||
    (isNode && assetQrQuery.isLoading);

  const isPending =
    purgeSite.isPending ||
    purgeRoom.isPending ||
    purgeRack.isPending ||
    purgeAsset.isPending;

  const blockers = buildPurgeBlockers({
    entityType,
    activeRoomCount: isSite ? (activeRoomsQuery.data?.data.length ?? 0) : 0,
    retiredRoomCount: isSite ? (retiredRoomsQuery.data?.data.length ?? 0) : 0,
    activeRackCount: isRoom
      ? (roomMapQuery.data?.data.capacity.active_rack_count ?? activeRackCount)
      : 0,
    isPlaced,
    placedNodeCount,
    hasActiveQr: isRack
      ? Boolean(rackQrQuery.data?.data)
      : isNode
        ? Boolean(assetQrQuery.data?.data)
        : false,
    isMaintenance,
    hasPendingOp,
  });

  const isBlocked = blockers.length > 0;
  const meta = PURGE_ENTITY_META[entityType];

  const handleClose = () => {
    if (isPending) return;
    onCloseModal();
  };

  const handleConfirm = async () => {
    if (isPending || isChecking || isBlocked) return;
    setServerError(null);

    try {
      if (entityType === 'site') {
        await purgeSite.mutateAsync(entityId);
      } else if (entityType === 'room') {
        await purgeRoom.mutateAsync({ roomId: entityId, siteId });
      } else if (entityType === 'rack') {
        await purgeRack.mutateAsync(entityId);
      } else {
        await purgeAsset.mutateAsync(entityId);
      }

      toast.success(
        `${meta.successLabel} "${displayName}" permanently deleted.`
      );
      onCloseModal();
    } catch (error) {
      const detail = isApiError(error)
        ? (error.detail ?? error.message)
        : 'Could not complete permanent delete.';
      setServerError(detail);
    }
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="PERMANENT DELETE"
      title={`${meta.uppercaseLabel}: ${displayName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-5 p-6">
        <div className="flex items-start gap-3 rounded-lg border border-critical/30 bg-critical/10 p-4">
          {isBlocked ? (
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-critical"
              aria-hidden="true"
            />
          ) : (
            <Trash2
              className="mt-0.5 size-5 shrink-0 text-critical"
              aria-hidden="true"
            />
          )}

          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-critical">
              {isChecking
                ? 'Checking preconditions…'
                : isBlocked
                  ? 'Cannot delete yet'
                  : 'Permanent action — cannot be undone'}
            </div>

            {isBlocked ? (
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/90">
                {blockers.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs leading-relaxed text-foreground/85">
                {meta.warningText}
              </p>
            )}
          </div>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs leading-relaxed text-critical"
          >
            {serverError}
          </div>
        )}

        <dl className="divide-y divide-border rounded-lg border border-border bg-surface-1 text-xs">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Target ID</dt>
            <dd className="max-w-60 truncate font-mono font-semibold text-foreground">
              {entityId}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Operation</dt>
            <dd className="font-semibold text-critical">
              Permanent delete (irreversible)
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="min-h-9 cursor-pointer rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || isChecking || isBlocked}
            onClick={handleConfirm}
            className="min-h-9 cursor-pointer rounded-lg bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isChecking
              ? 'Checking…'
              : isPending
                ? 'Deleting…'
                : 'Delete permanently'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
