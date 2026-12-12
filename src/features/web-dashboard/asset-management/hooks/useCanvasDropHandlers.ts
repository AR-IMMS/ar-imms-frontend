'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useMoveRackMutation,
  useUnretireRackApiMutation,
} from '@/hooks/asset/use-asset-mutations';
import type { RoomMap } from '@/types/asset-topology';
import { RACK_ROTATIONS } from '../lib/constant';
import { handleRoomLayoutConflict } from '../lib/utils/etag';
import { formatCellLabel } from '../lib/utils/room-grid';
import { useAssetStore } from './useAssetStore';
import { resolveRoomEtag } from './useRoomMapWithEtag';

export function useCanvasDropHandlers({
  roomMap,
  roomName,
  canManageAssets,
}: {
  roomMap: RoomMap | null;
  roomName: string;
  canManageAssets: boolean;
}) {
  const draggedAsset = useAssetStore((s) => s.draggedAsset);
  const dragOverGridCell = useAssetStore((s) => s.dragOverGridCell);
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setDragOverGridCell = useAssetStore((s) => s.setDragOverGridCell);
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);

  const moveRackMutation = useMoveRackMutation();
  const unretireRackMutation = useUnretireRackApiMutation();
  const [isRoomDragOver, setIsRoomDragOver] = useState(false);

  useEffect(() => {
    const clear = () => setIsRoomDragOver(false);
    window.addEventListener('dragend', clear);
    return () => window.removeEventListener('dragend', clear);
  }, []);

  const handleRackDragOver = (column: number, row: number) => {
    if (dragOverGridCell?.row !== row || dragOverGridCell?.col !== column) {
      setDragOverGridCell({ row, col: column });
    }
  };

  const handleRackDragLeave = (column: number, row: number) => {
    if (dragOverGridCell?.row === row && dragOverGridCell?.col === column) {
      setDragOverGridCell(null);
    }
  };

  const handleRackDrop = (e: React.DragEvent, column: number, row: number) => {
    e.preventDefault();
    if (
      !canManageAssets ||
      !draggedAsset ||
      draggedAsset.type !== 'rack' ||
      !roomMap
    ) {
      return;
    }

    const rackId = draggedAsset.id;
    const isRetiredRack = Boolean(draggedAsset.isRetired);
    const sourceRoomId = draggedAsset.sourceRoomId ?? null;
    const rotation = draggedAsset.currentRotation ?? RACK_ROTATIONS[0];
    const targetLabel = formatCellLabel(column, row);

    setConfirmMoveModalState({
      assetType: 'rack',
      assetId: rackId,
      targetCoords: {
        siteCode: null,
        roomCode: roomName,
        rowCode: `R${row}`,
        positionCode: `C${column}`,
        roomId: roomMap.id,
        roomName,
        column,
        row,
        rotation,
      },
      onConfirm: async () => {
        try {
          if (isRetiredRack) await unretireRackMutation.mutateAsync(rackId);
          const destEtag = await resolveRoomEtag(roomMap.id);
          const sourceEtag =
            sourceRoomId && sourceRoomId !== roomMap.id
              ? await resolveRoomEtag(sourceRoomId)
              : undefined;
          await moveRackMutation.mutateAsync({
            rackId,
            etag: destEtag,
            sourceEtag,
            sourceRoomId: sourceRoomId ?? undefined,
            payload: { room_id: roomMap.id, column, row, rotation },
          });
          toast.success(
            isRetiredRack
              ? `Rack restored and placed in ${roomName} (${targetLabel}).`
              : `Rack moved to ${roomName} (${targetLabel}).`
          );
        } catch (error) {
          handleRoomLayoutConflict(error, [roomMap.id, sourceRoomId]);
        }
      },
    });
    setDraggedAsset(null);
    setDragOverGridCell(null);
  };

  const canDropRetiredRoom = canManageAssets && draggedAsset?.type === 'room';
  const handleCanvasRoomDrop = (e: React.DragEvent) => {
    if (!canDropRetiredRoom || !draggedAsset) return;
    e.preventDefault();
    setIsRoomDragOver(false);
    setLifecycleModalState({
      entityType: 'room',
      entityId: draggedAsset.id,
      action: 'unretire-room',
      displayName: draggedAsset.roomName ?? 'Room',
      siteId: draggedAsset.sourceSiteId ?? null,
    });
    setDraggedAsset(null);
  };

  return {
    draggedAsset,
    dragOverGridCell,
    isRoomDragOver,
    canDropRetiredRoom,
    setIsRoomDragOver,
    handleRackDragOver,
    handleRackDragLeave,
    handleRackDrop,
    handleCanvasRoomDrop,
  };
}
