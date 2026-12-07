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
      <div className="space-y-5 p-6">
        <div
          className={`flex items-start gap-3 rounded-lg border p-4 ${
            action === 'retire-node'
              ? 'border-critical/30 bg-critical/10'
              : 'border-amber/30 bg-amber/10'
          }`}
        >
          {action === 'retire-node' ? (
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-critical"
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
              className={`text-xs font-semibold uppercase tracking-wider ${
                action === 'retire-node' ? 'text-critical' : 'text-amber'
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
            <p className="text-xs leading-relaxed text-foreground/85">
              {isRetireBlocked
                ? 'This node is currently placed in a rack. Direct retirement is blocked until it is unmapped, or you can unmap and retire it in one sequence below.'
                : action === 'retire-node'
                  ? 'Retired nodes stay in placement history and cannot be placed back into a rack.'
                  : action === 'unplace-rack'
                    ? 'The rack will be removed from the room floor grid and moved to the Unmapped rail while keeping its location history.'
                    : 'The node will be detached from its rack U-slot and moved to the Unmapped rail while keeping placement history.'}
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
            <dd
              className={
                action === 'retire-node'
                  ? 'font-semibold text-critical'
                  : 'font-semibold text-amber'
              }
            >
              {actionLabel}
            </dd>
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

          {isRetireBlocked ? (
            <>
              <button
                type="button"
                disabled={true}
                className="min-h-9 cursor-not-allowed rounded-lg bg-destructive/40 px-3.5 py-2 text-xs font-medium text-destructive-foreground/70"
              >
                Retire Node
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleUnmapAndRetire}
                className="min-h-9 rounded-lg bg-destructive px-3.5 py-2 text-xs font-medium text-destructive-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                {isPending ? 'Processing…' : 'Unmap & Retire Node Now'}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={handlePrimaryConfirm}
              className={`min-h-9 rounded-lg px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                action === 'retire-node'
                  ? 'bg-destructive text-destructive-foreground hover:brightness-110'
                  : 'bg-amber text-slate-950 light:text-white hover:brightness-110'
              }`}
            >
              {isPending ? 'Processing…' : actionLabel}
            </button>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}
