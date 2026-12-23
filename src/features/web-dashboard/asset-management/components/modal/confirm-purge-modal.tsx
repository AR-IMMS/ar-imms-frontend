'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useDeactivateAssetQrMutation,
  useDeactivateRackQrMutation,
  usePurgeAssetMutation,
  usePurgeRackApiMutation,
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useAssetQrQuery,
  useRackQrQuery,
  useRackQuery,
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
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX } from '../../lib/constant';
import {
  unmapAllAssetsInRack,
  unplaceAllRacksInRoom,
} from '../../lib/utils/batch-topology-detach';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { AttachedNodesList, AttachedRacksList } from './purge-attached-list';
import { buildPurgeActionPlan, PURGE_ENTITY_META } from './purge-modal-copy';
import { PurgeNoticeBox } from './purge-notice-box';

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
  const { entityType, entityId, displayName, siteId, isMaintenance } = state;

  const purgeSite = usePurgeSiteMutation();
  const purgeRoom = usePurgeRoomMutation();
  const purgeRack = usePurgeRackApiMutation();
  const purgeAsset = usePurgeAssetMutation();
  const unplaceRack = useUnplaceRackMutation();
  const unmapAsset = useUnmapAssetMutation();
  const deactivateRackQr = useDeactivateRackQrMutation();
  const deactivateAssetQr = useDeactivateAssetQrMutation();
  const [isExecuting, setIsExecuting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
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
  const rackDetailQuery = useRackQuery(entityId, isRack && !state.roomId);
  const rackAssetsQuery = useAssetListQuery(
    { rack_id: entityId, page_size: ASSET_PAGE_SIZE_MAX },
    isRack
  );
  const rackQrQuery = useRackQrQuery(entityId, isRack);
  const assetQrQuery = useAssetQrQuery(entityId, isNode);

  const placedRacks = useMemo(
    () => (isRoom ? (roomMapQuery.data?.data.racks ?? []) : []),
    [isRoom, roomMapQuery.data]
  );
  const mountedNodes = useMemo(
    () => (isRack ? (rackAssetsQuery.data?.data ?? []) : []),
    [isRack, rackAssetsQuery.data]
  );

  const resolvedRackRoomId =
    state.roomId ??
    rackDetailQuery.data?.data.current_location?.room_id ??
    null;
  const resolvedIsPlaced = isRack
    ? Boolean(
        state.isPlaced ??
        (rackDetailQuery.data?.data.current_location || resolvedRackRoomId)
      )
    : Boolean(state.isPlaced);
  const hasActiveQr = isRack
    ? Boolean(rackQrQuery.data?.data)
    : isNode
      ? Boolean(assetQrQuery.data?.data)
      : false;

  const isChecking =
    (isSite && (activeRoomsQuery.isLoading || retiredRoomsQuery.isLoading)) ||
    (isRoom && roomMapQuery.isLoading) ||
    (isRack && (rackQrQuery.isLoading || rackAssetsQuery.isLoading)) ||
    (isNode && assetQrQuery.isLoading);

  const isPending =
    isExecuting ||
    purgeSite.isPending ||
    purgeRoom.isPending ||
    purgeRack.isPending ||
    purgeAsset.isPending;

  const plan = buildPurgeActionPlan({
    entityType,
    activeRoomCount: isSite ? (activeRoomsQuery.data?.data.length ?? 0) : 0,
    retiredRoomCount: isSite ? (retiredRoomsQuery.data?.data.length ?? 0) : 0,
    activeRackCount: isRoom
      ? (roomMapQuery.data?.data.capacity.active_rack_count ??
        placedRacks.length)
      : 0,
    isPlaced: resolvedIsPlaced,
    placedNodeCount: isRack
      ? rackAssetsQuery.data
        ? mountedNodes.length
        : (state.placedNodeCount ?? 0)
      : 0,
    hasActiveQr,
    hasBoundAgent: state.hasBoundAgent,
    isMaintenance,
  });

  const isHardBlocked = plan.hardBlockers.length > 0;
  const meta = PURGE_ENTITY_META[entityType];

  const handleClose = () => {
    if (isPending) return;
    onCloseModal();
  };

  const handleConfirm = async () => {
    if (isPending || isChecking || isHardBlocked) return;
    setIsExecuting(true);
    setServerError(null);

    try {
      if (entityType === 'site') {
        await purgeSite.mutateAsync(entityId);
      } else if (entityType === 'room') {
        if (placedRacks.length > 0) {
          await unplaceAllRacksInRoom({
            roomId: entityId,
            racks: placedRacks,
            resolveInitialEtag: resolveRoomEtag,
            unplaceRack: ({ rackId, etag, roomId }) =>
              unplaceRack.mutateAsync({ rackId, etag, roomId }),
            onProgress: setProgressText,
          });
        }
        setProgressText('Deleting room…');
        await purgeRoom.mutateAsync({ roomId: entityId, siteId });
      } else if (entityType === 'rack') {
        if (mountedNodes.length > 0) {
          await unmapAllAssetsInRack({
            assets: mountedNodes,
            unmapAsset: unmapAsset.mutateAsync,
            onProgress: setProgressText,
          });
        }
        if (plan.needsUnplaceSelf) {
          setProgressText('Unplacing rack…');
          const etag = resolvedRackRoomId
            ? await resolveRoomEtag(resolvedRackRoomId)
            : undefined;
          await unplaceRack.mutateAsync({
            rackId: entityId,
            etag,
            roomId: resolvedRackRoomId ?? undefined,
          });
        }
        if (plan.needsDeactivateQr) {
          setProgressText('Deactivating QR…');
          await deactivateRackQr.mutateAsync(entityId);
        }
        setProgressText('Deleting rack…');
        await purgeRack.mutateAsync(entityId);
      } else {
        if (plan.needsUnplaceSelf) {
          setProgressText('Unmapping node…');
          await unmapAsset.mutateAsync({ assetId: entityId });
        }
        if (plan.needsDeactivateQr) {
          setProgressText('Deactivating QR…');
          await deactivateAssetQr.mutateAsync(entityId);
        }
        setProgressText('Deleting node…');
        await purgeAsset.mutateAsync(entityId);
      }

      toast.success(
        `${meta.successLabel} "${displayName}" permanently deleted.`
      );
      onCloseModal();
    } catch (error) {
      if (isRoom) {
        handleRoomLayoutConflict(error, [entityId]);
        void roomMapQuery.refetch();
      } else if (isRack) {
        handleRoomLayoutConflict(error, [resolvedRackRoomId]);
        void rackAssetsQuery.refetch();
        void rackQrQuery.refetch();
      } else if (isNode) {
        void assetQrQuery.refetch();
      }
      setServerError(
        isApiError(error)
          ? (error.detail ?? error.message)
          : 'Could not complete permanent delete.'
      );
    } finally {
      setIsExecuting(false);
      setProgressText(null);
    }
  };

  return (
    <ModalLayout
      onClose={handleClose}
      title={`${meta.uppercaseLabel}: ${displayName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 p-6">
        <PurgeNoticeBox
          isChecking={isChecking}
          plan={plan}
          warningText={meta.warningText}
        />

        {isRoom ? <AttachedRacksList racks={placedRacks} /> : null}
        {isRack ? <AttachedNodesList nodes={mountedNodes} /> : null}

        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs leading-relaxed text-critical"
          >
            {serverError}
          </div>
        )}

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
            disabled={isPending || isChecking || isHardBlocked}
            onClick={handleConfirm}
            className="min-h-9 cursor-pointer rounded-lg bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isChecking
              ? 'Checking…'
              : isPending
                ? (progressText ?? 'Deleting…')
                : plan.confirmLabel}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
