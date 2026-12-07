'use client';

import { useRef, useState } from 'react';
import { AlertTriangle, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useRetireAssetMutation,
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../../lib/utils/etag';

export default function ConfirmRetireModal() {
  const lifecycleModalState = useAssetStore((s) => s.lifecycleModalState);
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const unplaceRack = useUnplaceRackMutation();
  const unmapAsset = useUnmapAssetMutation();
  const retireAsset = useRetireAssetMutation();
  const [isExecuting, setIsExecuting] = useState(false);
  const idempotencyKeysRef = useRef<{
    scope: string;
    primary: string;
    retire: string;
  } | null>(null);

  if (!lifecycleModalState) return null;

  const { entityType, entityId, action, displayName, isPlaced, roomId } =
    lifecycleModalState;
  const scopeKey = `${entityId}:${action}`;
  const getStableKeys = () => {
    if (idempotencyKeysRef.current?.scope !== scopeKey) {
      idempotencyKeysRef.current = {
        scope: scopeKey,
        primary: crypto.randomUUID(),
        retire: crypto.randomUUID(),
      };
    }
    return idempotencyKeysRef.current;
  };
  const showPendingToast = (message: string, error: unknown) => {
    const operationId = isApiError(error) ? error.operationId : undefined;
    toast.warning(
      operationId ? `${message} (Operation ID: ${operationId})` : message,
      {
        action: {
          label: 'Open Pending Ops',
          onClick: () => setPendingLifecycleOpsOpen(true),
        },
      }
    );
  };
  const isPending =
    isExecuting ||
    unplaceRack.isPending ||
    unmapAsset.isPending ||
    retireAsset.isPending;

  const isRetireBlocked = action === 'retire-node' && isPlaced === true;

  const handleClose = () => {
    if (isPending) return;
    idempotencyKeysRef.current = null;
    setLifecycleModalState(null);
  };

  const handlePrimaryConfirm = async () => {
    if (isPending || isRetireBlocked) return;
    setIsExecuting(true);

    try {
      if (action === 'unplace-rack') {
        const etag = roomId ? await resolveRoomEtag(roomId) : undefined;
        await unplaceRack.mutateAsync({
          rackId: entityId,
          etag,
          roomId: roomId ?? undefined,
        });
        toast.success(`Rack "${displayName}" unplaced and moved to drawer.`);
        setLifecycleModalState(null);
        return;
      }

      if (action === 'unmap-node') {
        await unmapAsset.mutateAsync({
          assetId: entityId,
          idempotencyKey: getStableKeys().primary,
        });
        toast.success(`Node "${displayName}" unmapped and moved to drawer.`);
        idempotencyKeysRef.current = null;
        setLifecycleModalState(null);
        return;
      }

      if (action === 'retire-node') {
        await retireAsset.mutateAsync({
          assetId: entityId,
          idempotencyKey: getStableKeys().retire,
        });
        toast.success(`Node "${displayName}" retired.`);
        idempotencyKeysRef.current = null;
        setLifecycleModalState(null);
      }
    } catch (error) {
      if (action === 'unplace-rack') {
        handleRoomLayoutConflict(error, [roomId]);
      } else if (isNodeLifecyclePendingError(error)) {
        showPendingToast(
          'Operation is pending in Fleet gate. Retry it from Pending Ops.',
          error
        );
        idempotencyKeysRef.current = null;
        setLifecycleModalState(null);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const handleUnmapAndRetire = async () => {
    if (isPending || !isRetireBlocked) return;
    setIsExecuting(true);
    let unmapped = false;

    try {
      const keys = getStableKeys();
      await unmapAsset.mutateAsync({
        assetId: entityId,
        idempotencyKey: keys.primary,
      });
      unmapped = true;

      await retireAsset.mutateAsync({
        assetId: entityId,
        idempotencyKey: keys.retire,
      });
      toast.success(`Node "${displayName}" unmapped and retired.`);
      idempotencyKeysRef.current = null;
      setLifecycleModalState(null);
    } catch (error) {
      if (isNodeLifecyclePendingError(error)) {
        showPendingToast(
          unmapped
            ? 'Node was unmapped, but retirement is pending in Pending Ops.'
            : 'Unmap is pending in Fleet gate. Retry it from Pending Ops before retiring.',
          error
        );
        idempotencyKeysRef.current = null;
        setLifecycleModalState(null);
      } else if (unmapped) {
        setLifecycleModalState({
          ...lifecycleModalState,
          isPlaced: false,
        });
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const titlePrefix = entityType === 'rack' ? 'RACK' : 'NODE';
  const actionLabel =
    action === 'unplace-rack'
      ? 'UNPLACE RACK'
      : action === 'unmap-node'
        ? 'UNMAP NODE'
        : 'RETIRE NODE';

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ASSET LIFECYCLE ACTION"
      title={`${titlePrefix}: ${displayName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="p-6 space-y-5">
        <div
          className={`rounded-lg border p-4 flex items-start gap-3 ${
            action === 'retire-node'
              ? 'bg-red-500/10 border-red-500/25'
              : 'bg-amber/10 border-amber/25'
          }`}
        >
          {action === 'retire-node' ? (
            <AlertTriangle className="size-5 text-red-500 shrink-0 mt-0.5" />
          ) : (
            <Unlink className="size-5 text-amber shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div
              className={`text-xs font-mono font-bold uppercase tracking-wider ${
                action === 'retire-node' ? 'text-red-400' : 'text-amber'
              }`}
            >
              {isRetireBlocked
                ? 'Unmap required before retiring'
                : action === 'retire-node'
                  ? 'Retire this node?'
                  : action === 'unplace-rack'
                    ? 'Unplace this rack?'
                    : 'Unmap this node?'}
            </div>
            <p className="text-[11px] font-mono text-foreground/75 leading-relaxed">
              {isRetireBlocked
                ? 'This node is currently placed in a rack. Direct retirement is blocked until it is unmapped, or you can unmap and retire it in one sequence below.'
                : action === 'retire-node'
                  ? 'Retired nodes stay in placement history and cannot be placed back into a rack.'
                  : action === 'unplace-rack'
                    ? 'The rack will be removed from the room floor grid and moved to the Unmapped Drawer while keeping its location history.'
                    : 'The node will be detached from its rack U-slot and moved to the Unmapped Drawer while keeping placement history.'}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs font-mono">
          <div className="flex justify-between border-b border-[#25304A]/60 pb-1.5 text-foreground/60">
            <span>TARGET ID:</span>
            <span className="text-foreground font-bold truncate max-w-60">
              {entityId}
            </span>
          </div>
          <div className="flex justify-between text-foreground/60">
            <span>OPERATION:</span>
            <span
              className={
                action === 'retire-node'
                  ? 'text-red-400 font-bold'
                  : 'text-amber font-bold'
              }
            >
              {actionLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#25304A] pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="px-3.5 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition disabled:opacity-40"
          >
            CANCEL
          </button>

          {isRetireBlocked ? (
            <>
              <button
                type="button"
                disabled={true}
                className="px-3.5 py-2 text-xs font-mono rounded-lg bg-red-500/30 text-white/60 font-semibold cursor-not-allowed"
              >
                RETIRE NODE
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleUnmapAndRetire}
                className="px-3.5 py-2 text-xs font-mono rounded-lg bg-red-500 text-white font-semibold hover:brightness-110 transition disabled:opacity-40"
              >
                {isPending ? 'PROCESSING...' : 'Unmap & Retire Node Now'}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={handlePrimaryConfirm}
              className={`px-4 py-2 text-xs font-mono rounded-lg font-semibold transition disabled:opacity-40 ${
                action === 'retire-node'
                  ? 'bg-red-500 text-white hover:brightness-110'
                  : 'bg-amber text-slate-950 hover:brightness-110'
              }`}
            >
              {isPending ? 'PROCESSING...' : actionLabel}
            </button>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}
