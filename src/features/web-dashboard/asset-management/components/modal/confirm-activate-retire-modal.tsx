'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useRetireAssetMutation,
  useRetireRackApiMutation,
  useUnmapAssetMutation,
  useUnplaceRackMutation,
  useUnretireAssetMutation,
  useUnretireRackApiMutation,
} from '@/hooks/asset/use-asset-mutations';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { useUnretireRoomMutation } from '@/hooks/asset/use-asset-topology-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX } from '../../lib/constant';
import { unmapAllAssetsInRack } from '../../lib/utils/batch-topology-detach';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { getLifecycleCopy } from './lifecycle-modal-copy';
import { AttachedNodesList } from './purge-attached-list';

export default function ConfirmRetireModal() {
  const lifecycleModalState = useAssetStore((s) => s.lifecycleModalState);
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );

  const unplaceRack = useUnplaceRackMutation();
  const retireRack = useRetireRackApiMutation();
  const unretireRack = useUnretireRackApiMutation();
  const unmapAsset = useUnmapAssetMutation();
  const retireAsset = useRetireAssetMutation();
  const unretireAsset = useUnretireAssetMutation();
  const unretireRoom = useUnretireRoomMutation();
  const [isExecuting, setIsExecuting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isRetireRack = lifecycleModalState?.action === 'retire-rack';
  const rackAssetsQuery = useAssetListQuery(
    {
      rack_id: lifecycleModalState?.entityId ?? '',
      page_size: ASSET_PAGE_SIZE_MAX,
    },
    Boolean(isRetireRack && lifecycleModalState?.entityId)
  );

  const mountedNodes = useMemo(() => {
    if (!isRetireRack) return [];
    return [...(rackAssetsQuery.data?.data ?? [])].sort(
      (a, b) =>
        (b.current_placement?.u_position ?? 0) -
        (a.current_placement?.u_position ?? 0)
    );
  }, [isRetireRack, rackAssetsQuery.data]);

  if (!lifecycleModalState) return null;

  const {
    entityType,
    entityId,
    action,
    displayName,
    isPlaced,
    placedNodeCount,
    hasBoundAgent,
    roomId,
    siteId,
  } = lifecycleModalState;
  const isPending =
    isExecuting ||
    unplaceRack.isPending ||
    retireRack.isPending ||
    unretireRack.isPending ||
    unmapAsset.isPending ||
    retireAsset.isPending ||
    unretireAsset.isPending ||
    unretireRoom.isPending;

  const effectiveNodeCount = isRetireRack
    ? rackAssetsQuery.data
      ? mountedNodes.length
      : (placedNodeCount ?? 0)
    : 0;
  const isNodeBlocked = action === 'retire-node' && isPlaced === true;
  const hasNodesInRack = isRetireRack && effectiveNodeCount > 0;
  const isRackUnplaceNeeded =
    isRetireRack && isPlaced === true && !hasNodesInRack;
  const copy = getLifecycleCopy(action, {
    isPlaced,
    placedNodeCount: effectiveNodeCount,
    hasBoundAgent,
  });

  const handleClose = () => {
    if (isPending) return;
    setErrorMessage(null);
    setProgressText(null);
    setLifecycleModalState(null);
  };

  const handleConfirm = async () => {
    if (isPending || (isRetireRack && rackAssetsQuery.isLoading)) return;
    setIsExecuting(true);
    setErrorMessage(null);
    try {
      if (isRetireRack && (hasNodesInRack || isRackUnplaceNeeded)) {
        if (mountedNodes.length > 0) {
          await unmapAllAssetsInRack({
            assets: mountedNodes,
            unmapAsset: unmapAsset.mutateAsync,
            onProgress: setProgressText,
          });
        }
        if (isPlaced) {
          setProgressText('Unplacing rack…');
          const etag = roomId ? await resolveRoomEtag(roomId) : undefined;
          await unplaceRack.mutateAsync({
            rackId: entityId,
            etag,
            roomId: roomId ?? undefined,
          });
        }
        setProgressText('Retiring rack…');
        await retireRack.mutateAsync(entityId);
        toast.success(
          mountedNodes.length > 0
            ? `Unmapped ${mountedNodes.length} node(s) and retired rack "${displayName}".`
            : `Rack "${displayName}" unplaced and retired.`
        );
      } else if (isNodeBlocked) {
        setProgressText('Unmapping node…');
        await unmapAsset.mutateAsync({ assetId: entityId });
        setProgressText('Retiring node…');
        await retireAsset.mutateAsync({ assetId: entityId });
        toast.success(`Node "${displayName}" unmapped and retired.`);
      } else if (action === 'unplace-rack') {
        const etag = roomId ? await resolveRoomEtag(roomId) : undefined;
        await unplaceRack.mutateAsync({
          rackId: entityId,
          etag,
          roomId: roomId ?? undefined,
        });
        toast.success(`Rack "${displayName}" unplaced to Archived Store.`);
      } else if (action === 'retire-rack') {
        await retireRack.mutateAsync(entityId);
        toast.success(`Rack "${displayName}" retired.`);
      } else if (action === 'unretire-rack') {
        await unretireRack.mutateAsync(entityId);
        toast.success(`Rack "${displayName}" restored to ACTIVE.`);
      } else if (action === 'unmap-node') {
        await unmapAsset.mutateAsync({ assetId: entityId });
        toast.success(`Node "${displayName}" unmapped to Archived Store.`);
      } else if (action === 'retire-node') {
        await retireAsset.mutateAsync({ assetId: entityId });
        toast.success(`Node "${displayName}" retired.`);
      } else if (action === 'unretire-node') {
        await unretireAsset.mutateAsync({ assetId: entityId });
        toast.success(`Node "${displayName}" restored to ACTIVE.`);
      } else if (action === 'unretire-room') {
        await unretireRoom.mutateAsync(entityId);
        toast.success(`Room "${displayName}" restored to ACTIVE.`);
        setIsUnmappedDrawerOpen(false);
        setSelectedRoomId(entityId, siteId ?? undefined);
        setActivePanelType('room');
      }
      setLifecycleModalState(null);
    } catch (error) {
      if (action === 'unplace-rack' || isRetireRack) {
        handleRoomLayoutConflict(error, [roomId]);
      }
      if (isRetireRack) {
        void rackAssetsQuery.refetch();
      }
      setErrorMessage(
        isApiError(error)
          ? (error.detail ?? error.message)
          : 'Could not complete lifecycle action.'
      );
    } finally {
      setIsExecuting(false);
      setProgressText(null);
    }
  };

  const titlePrefix =
    entityType === 'room' ? 'ROOM' : entityType === 'rack' ? 'RACK' : 'NODE';
  const boxTone =
    copy.tone === 'critical'
      ? 'border-critical/30 bg-critical/10'
      : copy.tone === 'restore'
        ? 'border-neon-green/30 bg-neon-green/10'
        : 'border-amber/30 bg-amber/10';
  const textTone =
    copy.tone === 'critical'
      ? 'text-critical'
      : copy.tone === 'restore'
        ? 'text-neon-green'
        : 'text-amber';
  const confirmLabel = hasNodesInRack
    ? 'Unplace all & Retire'
    : isRackUnplaceNeeded
      ? 'Unplace & Retire'
      : isNodeBlocked
        ? 'Unmap & Retire'
        : copy.confirmLabel;

  return (
    <ModalLayout
      onClose={handleClose}
      title={`${titlePrefix}: ${displayName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 p-6">
        <div
          className={`flex items-start gap-3 rounded-lg border p-4 ${boxTone}`}
        >
          {copy.tone === 'critical' ? (
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-critical"
              aria-hidden="true"
            />
          ) : copy.tone === 'restore' ? (
            <RotateCcw
              className="mt-0.5 size-5 shrink-0 text-neon-green"
              aria-hidden="true"
            />
          ) : (
            <Unlink
              className="mt-0.5 size-5 shrink-0 text-amber"
              aria-hidden="true"
            />
          )}
          <div className="space-y-1">
            <div
              className={`text-xs font-semibold uppercase tracking-wider ${textTone}`}
            >
              {copy.heading}
            </div>
            <p className="text-xs leading-relaxed text-foreground/85">
              {copy.description}
            </p>
          </div>
        </div>

        {hasNodesInRack ? <AttachedNodesList nodes={mountedNodes} /> : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs leading-relaxed text-critical"
          >
            {errorMessage}
          </div>
        ) : null}

        <dl className="divide-y divide-border rounded-lg border border-border bg-surface-1 text-xs">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Target ID</dt>
            <dd className="max-w-60 truncate font-mono font-semibold text-foreground">
              {entityId}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Operation</dt>
            <dd className={`font-semibold ${textTone}`}>{copy.actionLabel}</dd>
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
            disabled={isPending || (isRetireRack && rackAssetsQuery.isLoading)}
            onClick={handleConfirm}
            className={`min-h-9 cursor-pointer rounded-lg px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
              copy.tone === 'critical'
                ? 'bg-destructive text-destructive-foreground hover:brightness-110'
                : copy.tone === 'restore'
                  ? 'bg-neon-green font-semibold text-slate-950 hover:brightness-110'
                  : 'bg-amber font-semibold text-slate-950 hover:brightness-110'
            }`}
          >
            {isPending ? (progressText ?? 'Processing…') : confirmLabel}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
