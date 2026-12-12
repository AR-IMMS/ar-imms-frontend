'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useMoveRackMutation } from '@/hooks/asset/use-asset-mutations';
import type { RoomMapRack } from '@/types/asset-topology';
import { handleRoomLayoutConflict } from '../lib/utils/etag';
import { getNextRackRotation } from '../lib/utils/room-grid';
import { useAssetStore } from './useAssetStore';
import { resolveRoomEtag } from './useRoomMapWithEtag';

export function useRackCardDrag({
  rack,
  roomId,
  displayName,
  isInteractive,
  pendingNodeIds,
}: {
  rack: RoomMapRack;
  roomId: string;
  displayName: string;
  isInteractive: boolean;
  pendingNodeIds: ReadonlySet<string>;
}) {
  const draggedAsset = useAssetStore((s) => s.draggedAsset);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setDragOverGridCell = useAssetStore((s) => s.setDragOverGridCell);
  const setDragOverRackId = useAssetStore((s) => s.setDragOverRackId);
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const showPendingNodeToast = () => {
    toast.warning(
      'This node has a pending Fleet gate operation. Resolve it in Pending Ops first.',
      {
        action: {
          label: 'Open Pending Ops',
          onClick: () => setPendingLifecycleOpsOpen(true),
        },
      }
    );
  };

  const moveRackMutation = useMoveRackMutation();
  const [isResolvingRotate, setIsResolvingRotate] = useState(false);
  const isRotating = moveRackMutation.isPending || isResolvingRotate;

  const handleQuickRotate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isInteractive || isRotating) return;

    const nextRotation = getNextRackRotation(rack.rotation);
    setIsResolvingRotate(true);
    let etag: string;
    try {
      etag = await resolveRoomEtag(roomId);
    } catch {
      toast.error('Could not resolve room layout ETag.');
      setIsResolvingRotate(false);
      return;
    }
    setIsResolvingRotate(false);

    moveRackMutation.mutate(
      {
        rackId: rack.rack_id,
        etag,
        payload: {
          room_id: roomId,
          column: rack.column,
          row: rack.row,
          rotation: nextRotation,
        },
      },
      {
        onSuccess: () =>
          toast.success(`Rotated ${displayName} to ${nextRotation}°.`),
        onError: (error) => {
          handleRoomLayoutConflict(error, [roomId]);
        },
      }
    );
  };

  const handleRackDragStart = (e: React.DragEvent) => {
    if (!isInteractive) {
      e.preventDefault();
      return;
    }
    setDraggedAsset({
      type: 'rack',
      id: rack.rack_id,
      origin: 'canvas',
      sourceRoomId: roomId,
      currentRotation: rack.rotation,
    });
    e.dataTransfer.setData(
      'application/react-dnd',
      JSON.stringify({ type: 'rack', id: rack.rack_id })
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleNodeDragStart = (
    e: React.DragEvent,
    assetId: string,
    uPosition: number | null
  ) => {
    if (!isInteractive) {
      e.preventDefault();
      return;
    }
    if (pendingNodeIds.has(assetId)) {
      e.preventDefault();
      showPendingNodeToast();
      return;
    }
    e.stopPropagation();
    setDraggedAsset({
      type: 'node',
      id: assetId,
      origin: 'canvas',
      sourceRoomId: roomId,
      sourceRackId: rack.rack_id,
      currentUPosition: uPosition,
    });
    e.dataTransfer.setData(
      'application/react-dnd',
      JSON.stringify({ type: 'node', id: assetId })
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedAsset(null);
    setDragOverGridCell(null);
    setDragOverRackId(null);
  };

  const handleNodeDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isInteractive || !draggedAsset || draggedAsset.type !== 'node') return;

    if (pendingNodeIds.has(draggedAsset.id)) {
      showPendingNodeToast();
      setDraggedAsset(null);
      setDragOverRackId(null);
      return;
    }

    setAssignNodeModalState({
      nodeId: draggedAsset.id,
      rackId: rack.rack_id,
      isMove: draggedAsset.origin === 'canvas',
      isRetired: draggedAsset.isRetired,
      currentPlacement:
        draggedAsset.sourceRackId && draggedAsset.currentUPosition
          ? {
              rackId: draggedAsset.sourceRackId,
              uPosition: draggedAsset.currentUPosition,
            }
          : null,
    });

    setDraggedAsset(null);
    setDragOverRackId(null);
  };

  return {
    isRotating,
    handleQuickRotate,
    handleRackDragStart,
    handleNodeDragStart,
    handleDragEnd,
    handleNodeDrop,
  };
}
