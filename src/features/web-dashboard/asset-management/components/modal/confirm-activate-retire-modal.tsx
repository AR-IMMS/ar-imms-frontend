'use client';

import { useRef, useState } from 'react';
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
import { useUnretireRoomMutation } from '@/hooks/asset/use-asset-topology-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../../lib/utils/etag';
import { getLifecycleCopy } from './lifecycle-modal-copy';

export default function ConfirmRetireModal() {
  const lifecycleModalState = useAssetStore((s) => s.lifecycleModalState);
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );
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
  const keysRef = useRef<{
    scope: string;
    primary: string;
    retire: string;
  } | null>(null);

  if (!lifecycleModalState) return null;

  const {
    entityType,
    entityId,
    action,
    displayName,
    isPlaced,
    placedNodeCount,
    roomId,
    siteId,
  } = lifecycleModalState;
  const scopeKey = `${entityId}:${action}`;
  const getStableKeys = () => {
    if (keysRef.current?.scope !== scopeKey) {
      keysRef.current = {
        scope: scopeKey,
        primary: crypto.randomUUID(),
        retire: crypto.randomUUID(),
      };
    }
    return keysRef.current;
  };
  const showPendingToast = (message: string, error: unknown) => {
    const opId = isApiError(error) ? error.operationId : undefined;
    toast.warning(opId ? `${message} (Operation ID: ${opId})` : message, {
      action: {
        label: 'Open Pending Ops',
        onClick: () => setPendingLifecycleOpsOpen(true),
      },
    });
  };
  const isPending =
    isExecuting ||
    unplaceRack.isPending ||
    retireRack.isPending ||
    unretireRack.isPending ||
    unmapAsset.isPending ||
    retireAsset.isPending ||
    unretireAsset.isPending ||
    unretireRoom.isPending;

  const isNodeBlocked = action === 'retire-node' && isPlaced === true;
  const hasNodesInRack = action === 'retire-rack' && (placedNodeCount ?? 0) > 0;
  const isRackUnplaceNeeded =
    action === 'retire-rack' && isPlaced === true && !hasNodesInRack;
  const copy = getLifecycleCopy(action, { isPlaced, placedNodeCount });

  const handleClose = () => {
    if (isPending) return;
    keysRef.current = null;
    setLifecycleModalState(null);
  };

  const handlePrimaryConfirm = async () => {
    if (isPending || isNodeBlocked || hasNodesInRack || isRackUnplaceNeeded)
      return;
    setIsExecuting(true);
    try {
      if (action === 'unplace-rack') {
        const etag = roomId ? await resolveRoomEtag(roomId) : undefined;
        await unplaceRack.mutateAsync({
          rackId: entityId,
          etag,
          roomId: roomId ?? undefined,
        });
        toast.success(`Rack "${displayName}" unplaced and moved to Unmapped.`);
      } else if (action === 'retire-rack') {
        await retireRack.mutateAsync(entityId);
        toast.success(`Rack "${displayName}" retired.`);
      } else if (action === 'unretire-rack') {
        await unretireRack.mutateAsync(entityId);
        toast.success(`Rack "${displayName}" restored to ACTIVE.`);
      } else if (action === 'unmap-node') {
        await unmapAsset.mutateAsync({
          assetId: entityId,
          idempotencyKey: getStableKeys().primary,
        });
        toast.success(`Node "${displayName}" unmapped to Unmapped.`);
      } else if (action === 'retire-node') {
        await retireAsset.mutateAsync({
          assetId: entityId,
          idempotencyKey: getStableKeys().retire,
        });
        toast.success(`Node "${displayName}" retired.`);
      } else if (action === 'unretire-node') {
        await unretireAsset.mutateAsync({
          assetId: entityId,
          idempotencyKey: getStableKeys().primary,
        });
        toast.success(`Node "${displayName}" restored to ACTIVE.`);
      } else if (action === 'unretire-room') {
        await unretireRoom.mutateAsync(entityId);
        toast.success(`Room "${displayName}" restored to ACTIVE.`);
        setIsUnmappedDrawerOpen(false);
        setSelectedRoomId(entityId, siteId ?? undefined);
        setActivePanelType('room');
      }
      keysRef.current = null;
      setLifecycleModalState(null);
    } catch (error) {
      if (action === 'unplace-rack') {
        handleRoomLayoutConflict(error, [roomId]);
      } else if (isNodeLifecyclePendingError(error)) {
        showPendingToast(
          'Operation is pending in Fleet gate. Retry it from Pending Ops.',
          error
        );
        keysRef.current = null;
        setLifecycleModalState(null);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const handleUnmapOrUnplaceAndRetire = async () => {
    if (isPending || (!isNodeBlocked && !isRackUnplaceNeeded)) return;
    setIsExecuting(true);
    let detached = false;
    try {
      if (isRackUnplaceNeeded) {
        const etag = roomId ? await resolveRoomEtag(roomId) : undefined;
        await unplaceRack.mutateAsync({
          rackId: entityId,
          etag,
          roomId: roomId ?? undefined,
        });
        detached = true;
        await retireRack.mutateAsync(entityId);
        toast.success(`Rack "${displayName}" unplaced and retired.`);
        keysRef.current = null;
        setLifecycleModalState(null);
        return;
      }

      const keys = getStableKeys();
      await unmapAsset.mutateAsync({
        assetId: entityId,
        idempotencyKey: keys.primary,
      });
      detached = true;
      await retireAsset.mutateAsync({
        assetId: entityId,
        idempotencyKey: keys.retire,
      });
      toast.success(`Node "${displayName}" unmapped and retired.`);
      keysRef.current = null;
      setLifecycleModalState(null);
    } catch (error) {
      if (isRackUnplaceNeeded) {
        if (!detached) handleRoomLayoutConflict(error, [roomId]);
        if (detached) {
          setLifecycleModalState({ ...lifecycleModalState, isPlaced: false });
        }
      } else if (isNodeLifecyclePendingError(error)) {
        showPendingToast(
          detached
            ? 'Node was unmapped, but retirement is pending in Pending Ops.'
            : 'Unmap is pending in Fleet gate. Retry it from Pending Ops before retiring.',
          error
        );
        keysRef.current = null;
        setLifecycleModalState(null);
      } else if (detached) {
        setLifecycleModalState({ ...lifecycleModalState, isPlaced: false });
      }
    } finally {
      setIsExecuting(false);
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

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ASSET LIFECYCLE ACTION"
      title={`${titlePrefix}: ${displayName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-5 p-6">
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

        <dl className="divide-y divide-border rounded-lg border border-border bg-surface-1 text-xs">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Target ID</dt>
            <dd className="max-w-60 truncate font-semibold text-foreground">
              {entityId}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Operation</dt>
            <dd className={`font-semibold ${textTone}`}>{copy.actionLabel}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="min-h-9 rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>

          {isNodeBlocked || isRackUnplaceNeeded ? (
            <>
              <button
                type="button"
                disabled={true}
                className="min-h-9 cursor-not-allowed rounded-lg bg-destructive/40 px-3.5 py-2 text-xs font-medium text-destructive-foreground/70"
              >
                {isRackUnplaceNeeded ? 'Retire Rack' : 'Retire Node'}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleUnmapOrUnplaceAndRetire}
                className="min-h-9 rounded-lg bg-destructive px-3.5 py-2 text-xs font-medium text-destructive-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                {isPending
                  ? 'Processing…'
                  : isRackUnplaceNeeded
                    ? 'Unplace & Retire Rack Now'
                    : 'Unmap & Retire Node Now'}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isPending || hasNodesInRack}
              onClick={handlePrimaryConfirm}
              className={`min-h-9 rounded-lg px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${copy.tone === 'critical' ? 'bg-destructive text-destructive-foreground hover:brightness-110' : copy.tone === 'restore' ? 'bg-neon-green text-slate-950 font-semibold hover:brightness-110' : 'bg-amber text-slate-950 font-semibold hover:brightness-110'}`}
            >
              {isPending ? 'Processing…' : copy.confirmLabel}
            </button>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}
