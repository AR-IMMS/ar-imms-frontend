'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useUnmapAssetMutation,
  useUnplaceRackMutation,
} from '@/hooks/asset/use-asset-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import {
  handleRoomLayoutConflict,
  isNodeLifecyclePendingError,
} from '../lib/utils/etag';
import { useActivePendingOps } from './useActivePendingOps';
import { useAssetStore } from './useAssetStore';
import { resolveRoomEtag } from './useRoomMapWithEtag';

export function useRailDropHandler(canManageAssets: boolean) {
  const { pendingNodeIds } = useActivePendingOps(canManageAssets);
  const draggedAsset = useAssetStore((s) => s.draggedAsset);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const unplaceRackMutation = useUnplaceRackMutation();
  const unmapAssetMutation = useUnmapAssetMutation();
  const [isDragOverRail, setIsDragOverRail] = useState(false);

  useEffect(() => {
    const clearDragOver = () => setIsDragOverRail(false);
    window.addEventListener('dragend', clearDragOver);
    return () => window.removeEventListener('dragend', clearDragOver);
  }, []);

  const canDropCanvasAsset =
    canManageAssets && draggedAsset?.origin === 'canvas';

  const handleDragOverRail = (e: React.DragEvent) => {
    if (!canDropCanvasAsset) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOverRail(true);
  };

  const handleDropOnRail = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverRail(false);
    if (!canManageAssets || !draggedAsset || draggedAsset.origin !== 'canvas') {
      return;
    }

    const assetId = draggedAsset.id;
    const assetType = draggedAsset.type;

    if (assetType === 'rack') {
      const sourceRoomId = draggedAsset.sourceRoomId ?? null;
      setConfirmMoveModalState({
        assetType: 'rack',
        assetId,
        targetCoords: {
          siteCode: null,
          roomCode: null,
          rowCode: null,
          positionCode: null,
          isUnplace: true,
        },
        onConfirm: async () => {
          try {
            const etag = sourceRoomId
              ? await resolveRoomEtag(sourceRoomId)
              : undefined;
            await unplaceRackMutation.mutateAsync({
              rackId: assetId,
              etag,
              roomId: sourceRoomId ?? undefined,
            });
            toast.success('Rack unplaced and moved to Unmapped.');
          } catch (error) {
            handleRoomLayoutConflict(error, [sourceRoomId]);
          }
        },
      });
    } else if (assetType === 'node') {
      if (pendingNodeIds.has(assetId)) {
        toast.warning(
          'This node has a pending Fleet gate operation. Resolve it in Pending Ops first.',
          {
            action: {
              label: 'Open Pending Ops',
              onClick: () => setPendingLifecycleOpsOpen(true),
            },
          }
        );
        setDraggedAsset(null);
        return;
      }
      const idempotencyKey = crypto.randomUUID();
      setConfirmMoveModalState({
        assetType: 'node',
        assetId,
        targetCoords: {
          siteCode: null,
          roomCode: null,
          rowCode: null,
          positionCode: null,
          rackId: null,
          isUnmap: true,
        },
        onConfirm: async () => {
          try {
            await unmapAssetMutation.mutateAsync({
              assetId,
              idempotencyKey,
            });
            toast.success('Node unmapped and moved to Unmapped.');
          } catch (error) {
            if (isNodeLifecyclePendingError(error)) {
              const opSuffix =
                isApiError(error) && error.operationId
                  ? ` (Operation ID: ${error.operationId})`
                  : '';
              toast.warning(
                `Unmap operation is pending in Fleet gate${opSuffix}. Retry it from Pending Ops.`
              );
            }
          }
        },
      });
    }

    setDraggedAsset(null);
  };

  return {
    isDragOverRail,
    canDropCanvasAsset,
    setIsDragOverRail,
    handleDragOverRail,
    handleDropOnRail,
  };
}
