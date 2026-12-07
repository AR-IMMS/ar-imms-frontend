'use client';

import { useMemo, useState } from 'react';
import { Server } from 'lucide-react';
import { toast } from 'sonner';
import { useMoveRackMutation } from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import type { RoomMapRack } from '@/types/asset-topology';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { useAssetStore } from '../hooks/useAssetStore';
import { resolveRoomEtag } from '../hooks/useRoomMapWithEtag';
import { ASSET_PAGE_SIZE_MAX, RACK_ROTATION_LABEL } from '../lib/constant';
import { handleRoomLayoutConflict } from '../lib/utils/etag';
import { getNextRackRotation } from '../lib/utils/room-grid';
import { RackNodeList } from './canvas/rack-node-list';
import { RackCardActions } from './rack-card-actions';

interface RackCardProps {
  rack: RoomMapRack;
  roomId: string;
  // roomName: string;
  isRoomRetired: boolean;
  isWalkwayEditMode: boolean;
  canManageAssets: boolean;
  prefetchedNodes?: AssetApiAsset[];
  isPrefetchedNodesLoading?: boolean;
  prefetchedRackDetail?: AssetApiRack;
}

export function RackCard({
  rack,
  roomId,
  // roomName,
  isRoomRetired,
  isWalkwayEditMode,
  canManageAssets,
  prefetchedNodes,
  isPrefetchedNodesLoading,
  prefetchedRackDetail,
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

  const shouldFetchPerRackNodes = prefetchedNodes === undefined;
  const assetsQuery = useAssetListQuery(
    {
      rack_id: rack.rack_id,
      page_size: ASSET_PAGE_SIZE_MAX,
    },
    shouldFetchPerRackNodes
  );
  const racksQuery = useRackListQuery({}, prefetchedRackDetail === undefined);

  const rackDetail = useMemo(
    () =>
      prefetchedRackDetail ??
      racksQuery.data?.data.find((item) => item.id === rack.rack_id),
    [prefetchedRackDetail, racksQuery.data, rack.rack_id]
  );
  const displayName = rackDetail?.name ?? rack.name;
  const displayCapacity = rackDetail?.u_capacity ?? rack.u_capacity;

  const moveRackMutation = useMoveRackMutation();
  const [isResolvingRotate, setIsResolvingRotate] = useState(false);

  const nodes = useMemo(() => {
    const items = prefetchedNodes ?? assetsQuery.data?.data ?? [];
    return [...items].sort((a, b) => {
      const posA = a.current_placement?.u_position ?? 0;
      const posB = b.current_placement?.u_position ?? 0;
      return posB - posA;
    });
  }, [prefetchedNodes, assetsQuery.data]);
  const isNodesLoading = shouldFetchPerRackNodes
    ? assetsQuery.isLoading
    : Boolean(isPrefetchedNodesLoading);

  const isSelectedRack = selectedRackId === rack.rack_id;
  const isDragOver = dragOverRackId === rack.rack_id;
  const isRotating = moveRackMutation.isPending || isResolvingRotate;
  const isInteractive = !isRoomRetired && !isWalkwayEditMode && canManageAssets;
  const occupancyPercent =
    displayCapacity > 0
      ? Math.min(100, Math.round((nodes.length / displayCapacity) * 100))
      : 0;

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

  const handleToggleRackSelection = () => {
    if (isWalkwayEditMode) return;
    if (isSelectedRack && !selectedAssetId && !selectedNodeCode) {
      setSelectedRackId(null);
      setActivePanelType(null);
    } else {
      setSelectedRackId(rack.rack_id);
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
      setActivePanelType('rack');
    }
  };

  return (
    <div
      id={`rack-card-${rack.rack_id}`}
      role="button"
      tabIndex={isWalkwayEditMode ? -1 : 0}
      aria-pressed={isSelectedRack}
      aria-label={`Rack ${displayName}, ${nodes.length} of ${displayCapacity}U occupied`}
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
      onClick={handleToggleRackSelection}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleToggleRackSelection();
        }
      }}
      className={`draggable-rack group/rack relative flex w-full min-h-80 h-full flex-col justify-between gap-2.5 rounded-lg p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isWalkwayEditMode
          ? 'cursor-not-allowed border border-border bg-surface-1/60 opacity-50'
          : isDragOver
            ? 'cursor-pointer border-2 border-primary bg-primary/10'
            : isSelectedRack
              ? 'cursor-pointer border-2 border-primary bg-surface-1 shadow-sm'
              : 'cursor-pointer border border-border bg-surface-1 hover:border-primary/60'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2 select-none">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Server
                className="size-3.5 shrink-0 text-entity-rack"
                aria-hidden="true"
              />
              <span className="truncate max-w-25 text-[13px] font-semibold text-foreground">
                {displayName}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              <span className="font-semibold text-entity-rack">
                {nodes.length}
              </span>
              /{displayCapacity}U
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isInteractive && (
              <RackCardActions
                displayName={displayName}
                isRotating={isRotating}
                onQuickRotate={handleQuickRotate}
                onEdit={() =>
                  setCreateEditRackModal({
                    isOpen: true,
                    rackId: rack.rack_id,
                  })
                }
                onRelocate={() =>
                  setRelocateRackModalState({
                    isOpen: true,
                    rackId: rack.rack_id,
                  })
                }
              />
            )}
          </div>
        </div>

        {/* CAD U-slot Elevation Occupancy Bar */}
        <div
          className="h-1.5 w-full overflow-hidden rounded-sm border border-border bg-surface-2"
          role="progressbar"
          aria-valuenow={occupancyPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${displayName} U-slot occupancy`}
        >
          <div
            className="h-full w-full origin-left bg-entity-rack transition-transform duration-200"
            style={{
              transform: `scaleX(${
                (nodes.length > 0 ? Math.max(6, occupancyPercent) : 0) / 100
              })`,
            }}
          />
        </div>

        <RackNodeList
          nodes={nodes}
          isLoading={isNodesLoading}
          isInteractive={isInteractive}
          isWalkwayEditMode={isWalkwayEditMode}
          selectedAssetId={selectedAssetId}
          selectedNodeCode={selectedNodeCode}
          onSelectNode={(nodeId, isSelected) => {
            if (isSelected) {
              setSelectedAssetId(null);
              setSelectedNodeCode(null);
              setActivePanelType(null);
            } else {
              setSelectedRackId(rack.rack_id);
              setSelectedAssetId(nodeId);
              setSelectedNodeCode(nodeId);
              setActivePanelType('node');
            }
          }}
          onDragNodeStart={handleNodeDragStart}
          onDragEnd={handleDragEnd}
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs tabular-nums text-muted-foreground select-none">
        <span className="truncate">{rack.location_label}</span>
        <span className="shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-foreground">
          {RACK_ROTATION_LABEL[rack.rotation]}
        </span>
      </div>
    </div>
  );
}
