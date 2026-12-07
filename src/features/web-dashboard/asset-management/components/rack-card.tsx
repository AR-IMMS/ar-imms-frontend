'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Pencil, RotateCw, Server } from 'lucide-react';
import { toast } from 'sonner';
import { useMoveRackMutation } from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import type { RoomMapRack } from '@/types/asset-topology';
import { useAssetStore } from '../hooks/useAssetStore';
import { resolveRoomEtag } from '../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX, RACK_ROTATION_LABEL } from '../lib/constant';
import { handleRoomLayoutConflict } from '../lib/utils/etag';
import { getNextRackRotation } from '../lib/utils/room-grid';
import { RackNodeList } from './canvas/rack-node-list';

interface RackCardProps {
  rack: RoomMapRack;
  roomId: string;
  roomName: string;
  isRoomRetired: boolean;
  isWalkwayEditMode: boolean;
}

export function RackCard({
  rack,
  roomId,
  roomName,
  isRoomRetired,
  isWalkwayEditMode,
}: RackCardProps) {
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);
  const draggedAsset = useAssetStore((s) => s.draggedAsset);
  const dragOverRackId = useAssetStore((s) => s.dragOverRackId);

  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setDraggedAsset = useAssetStore((s) => s.setDraggedAsset);
  const setDragOverGridCell = useAssetStore((s) => s.setDragOverGridCell);
  const setDragOverRackId = useAssetStore((s) => s.setDragOverRackId);
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );

  const assetsQuery = useAssetListQuery({
    rack_id: rack.rack_id,
    page_size: ASSET_PAGE_SIZE_MAX,
  });
  const racksQuery = useRackListQuery();

  const rackDetail = useMemo(
    () => racksQuery.data?.data.find((item) => item.id === rack.rack_id),
    [racksQuery.data, rack.rack_id]
  );
  const displayName = rackDetail?.name ?? rack.name;
  const displayCapacity = rackDetail?.u_capacity ?? rack.u_capacity;

  const moveRackMutation = useMoveRackMutation();
  const [isResolvingRotate, setIsResolvingRotate] = useState(false);

  const nodes = useMemo(() => {
    const items = assetsQuery.data?.data ?? [];
    return [...items].sort((a, b) => {
      const posA = a.current_placement?.u_position ?? 0;
      const posB = b.current_placement?.u_position ?? 0;
      return posB - posA;
    });
  }, [assetsQuery.data]);

  const isSelectedRack = selectedRackId === rack.rack_id;
  const isDragOver = dragOverRackId === rack.rack_id;
  const isRotating = moveRackMutation.isPending || isResolvingRotate;
  const isInteractive = !isRoomRetired && !isWalkwayEditMode;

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
        onSuccess: () => {
          toast.success(`Rotated ${displayName} to ${nextRotation}°.`);
        },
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

    setAssignNodeModalState({
      nodeId: draggedAsset.id,
      rackId: rack.rack_id,
      isMove: draggedAsset.origin === 'canvas',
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

  return (
    <div
      id={`rack-card-${rack.rack_id}`}
      draggable={isInteractive}
      onDragStart={handleRackDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={(e) => {
        if (isInteractive && draggedAsset?.type === 'node') {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverRackId !== rack.rack_id) {
            setDragOverRackId(rack.rack_id);
          }
        }
      }}
      onDragLeave={() => {
        if (dragOverRackId === rack.rack_id) {
          setDragOverRackId(null);
        }
      }}
      onDrop={handleNodeDrop}
      onClick={() => {
        if (isWalkwayEditMode) return;
        if (isSelectedRack && !selectedAssetId && !selectedNodeCode) {
          setSelectedRackId(null);
          setActivePanelType('room');
        } else {
          setSelectedRackId(rack.rack_id);
          setSelectedAssetId(null);
          setSelectedNodeCode(null);
          setActivePanelType('rack');
          setIsUnmappedDrawerOpen(false);
        }
      }}
      className={`draggable-rack group/rack relative w-full rounded-2xl border p-3 flex flex-col justify-between transition-colors duration-150 ${
        isWalkwayEditMode
          ? 'cursor-not-allowed opacity-50 border-border/30 bg-surface-1/40'
          : isDragOver
            ? 'cursor-pointer border-cyan bg-cyan/10'
            : isSelectedRack
              ? 'cursor-pointer border-cyan/60 bg-accent/60 light:bg-primary/25 light:border-cyan/70 shadow-md'
              : 'cursor-pointer border-cyan/20 bg-accent/30 light:bg-accent/80 hover:border-cyan/50'
      }`}
    >
      <div>
        <div className="flex items-start justify-between mb-3 gap-2 select-none">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-foreground truncate uppercase">
              {displayName}
            </div>
            <div className="text-[9px] font-mono tabular-nums text-muted-foreground light:text-foreground/80">
              Capacity:{' '}
              <span className="text-cyan-ice font-bold">
                {nodes.length}/{displayCapacity}U
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isInteractive && (
              <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/rack:opacity-100 group-focus-within/rack:opacity-100">
                <button
                  type="button"
                  onClick={handleQuickRotate}
                  disabled={isRotating}
                  aria-label={`Rotate ${displayName} 90 degrees`}
                  title="Rotate +90°"
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-40"
                >
                  <RotateCw
                    className={`size-3 ${isRotating ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCreateEditRackModal({
                      isOpen: true,
                      rackId: rack.rack_id,
                    });
                  }}
                  aria-label={`Edit ${displayName}`}
                  title="Edit rack"
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                >
                  <Pencil className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRelocateRackModalState({
                      isOpen: true,
                      rackId: rack.rack_id,
                    });
                  }}
                  aria-label={`Relocate ${displayName}`}
                  title="Relocate rack"
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                >
                  <ArrowLeftRight className="size-3" />
                </button>
              </div>
            )}
            <Server className="size-3.5 text-cyan-ice/75" />
          </div>
        </div>

        <RackNodeList
          nodes={nodes}
          isLoading={assetsQuery.isLoading}
          isInteractive={isInteractive}
          isWalkwayEditMode={isWalkwayEditMode}
          selectedAssetId={selectedAssetId}
          selectedNodeCode={selectedNodeCode}
          onSelectNode={(nodeId, isSelected) => {
            if (isSelected) {
              setSelectedAssetId(null);
              setSelectedNodeCode(null);
              setActivePanelType('rack');
            } else {
              setSelectedRackId(rack.rack_id);
              setSelectedAssetId(nodeId);
              setSelectedNodeCode(nodeId);
              setActivePanelType('node');
              setIsUnmappedDrawerOpen(false);
            }
          }}
          onDragNodeStart={handleNodeDragStart}
          onDragEnd={handleDragEnd}
        />
      </div>

      <div className="font-mono mt-3 border-t border-border/20 pt-2 flex items-center justify-between gap-2 select-none">
        <span className="truncate text-[8.5px] text-muted-foreground/80">
          {rack.location_label} · {roomName}
        </span>
        <span className="shrink-0 rounded border border-cyan/25 bg-cyan/5 px-1.5 py-0.5 text-[8px] font-bold tabular-nums text-cyan-ice">
          {RACK_ROTATION_LABEL[rack.rotation]}
        </span>
      </div>
    </div>
  );
}
