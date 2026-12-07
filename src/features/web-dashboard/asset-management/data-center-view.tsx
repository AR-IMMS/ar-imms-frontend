'use client';

import { useCallback, useMemo, useRef, useEffect } from 'react';
import type { ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import { toast } from 'sonner';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useMoveRackMutation } from '@/hooks/asset/use-asset-mutations';
import { useAssetStore } from './hooks/useAssetStore';
import { useAssetPermissions } from './hooks/useAssetPermissions';
import {
  resolveRoomEtag,
  useRoomMapWithEtag,
} from './hooks/useRoomMapWithEtag';
import { CANVAS_ZOOM_CONFIG, RACK_ROTATIONS } from './lib/constant';
import { handleRoomLayoutConflict } from './lib/utils/etag';
import { formatCellLabel, toggleWalkwayCell } from './lib/utils/room-grid';
import { RoomCanvasViewport } from './components/canvas/room-canvas-viewport';
import { SiteDetailPanel } from './components/panel/site-detail-panel';
import { RoomDetailPanel } from './components/panel/room-detail-panel';
import { RackDetailPanel } from './components/panel/rack-detail-panel';
import { NodeDetailPanel } from './components/panel/node-detail-panel';

export function TopologyPage() {
  const {
    selectedSiteId,
    selectedRoomId,
    selectedRackId,
    selectedAssetId,
    selectedNodeCode,
    activePanelType,
    isWalkwayEditMode,
    draftWalkwayCells,
    draggedAsset,
    dragOverGridCell,
    setSelectedRackId,
    setSelectedAssetId,
    setSelectedNodeCode,
    setActivePanelType,
    setIsWalkwayEditMode,
    setDraftWalkwayCells,
    setDraggedAsset,
    setDragOverGridCell,
    setConfirmMoveModalState,
    setCreateEditRackModal,
    setRoomModalState,
  } = useAssetStore();

  const { canManageAssets } = useAssetPermissions();
  const roomId = selectedRoomId ?? '';
  const roomQuery = useRoomQuery(roomId, !!roomId);
  const {
    roomMap,
    isLoading: isMapLoading,
    isError: isMapError,
    refetch: refetchMap,
  } = useRoomMapWithEtag(roomId, !!roomId);

  const moveRackMutation = useMoveRackMutation();
  const transformComponentRef = useRef<ReactZoomPanPinchRef>(null);

  const roomName = roomQuery.data?.data.name ?? 'Room';
  const activeWalkwayCells = useMemo(
    () =>
      isWalkwayEditMode
        ? (draftWalkwayCells ?? roomMap?.walkway_cells ?? [])
        : (roomMap?.walkway_cells ?? []),
    [isWalkwayEditMode, draftWalkwayCells, roomMap?.walkway_cells]
  );

  useEffect(() => {
    if (!transformComponentRef.current || !selectedRackId || !roomMap) return;

    const timer = window.setTimeout(() => {
      transformComponentRef.current?.zoomToElement(
        `rack-card-${selectedRackId}`,
        CANVAS_ZOOM_CONFIG.focusScale,
        CANVAS_ZOOM_CONFIG.focusAnimationMs,
        'easeOut',
        0,
        0
      );
    }, 100);

    return () => window.clearTimeout(timer);
  }, [selectedRackId, roomMap]);

  const handleCloseActivePanel = useCallback(() => {
    if (activePanelType === 'node') {
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
    } else if (activePanelType === 'rack') {
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
      setSelectedRackId(null);
    }
    setActivePanelType(null);
  }, [
    activePanelType,
    setActivePanelType,
    setSelectedAssetId,
    setSelectedNodeCode,
    setSelectedRackId,
  ]);

  useEffect(() => {
    if (!activePanelType) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const state = useAssetStore.getState();
      const hasOpenDialog = Boolean(
        state.siteModalState ||
        state.roomModalState ||
        state.retireRoomModalState ||
        state.createEditRackModal ||
        state.relocateRackModalState ||
        state.assetModalState ||
        state.lifecycleModalState ||
        state.assignNodeModalState ||
        state.confirmMoveModalState ||
        state.pendingLifecycleOpsOpen ||
        state.qrLookupModalOpen ||
        document.querySelector('[role="dialog"]')
      );
      if (hasOpenDialog) return;
      handleCloseActivePanel();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activePanelType, handleCloseActivePanel]);

  const activePanel = useMemo(() => {
    if (activePanelType === 'node' && (selectedAssetId || selectedNodeCode)) {
      return <NodeDetailPanel onClose={handleCloseActivePanel} />;
    }
    if (activePanelType === 'rack' && selectedRackId) {
      return <RackDetailPanel onClose={handleCloseActivePanel} />;
    }
    if (activePanelType === 'room' && selectedRoomId) {
      return <RoomDetailPanel onClose={handleCloseActivePanel} />;
    }
    if (activePanelType === 'site' && selectedSiteId) {
      return <SiteDetailPanel onClose={handleCloseActivePanel} />;
    }
    return null;
  }, [
    activePanelType,
    selectedAssetId,
    selectedNodeCode,
    selectedRackId,
    selectedRoomId,
    selectedSiteId,
    handleCloseActivePanel,
  ]);

  const handleToggleWalkwayCell = (column: number, row: number) => {
    if (!roomMap || roomMap.status === 'RETIRED') return;
    const baseCells = draftWalkwayCells ?? roomMap.walkway_cells;
    setDraftWalkwayCells(toggleWalkwayCell(baseCells, { column, row }));
  };

  const handleCreateRackAtCell = (column: number, row: number) => {
    if (!canManageAssets || !roomMap || roomMap.status === 'RETIRED') return;
    setCreateEditRackModal({
      isOpen: true,
      roomId: roomMap.id,
      defaultCoords: { column, row },
    });
  };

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
    )
      return;

    const rackId = draggedAsset.id;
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

          toast.success(`Rack moved to ${roomName} (${targetLabel}).`);
        } catch (error) {
          handleRoomLayoutConflict(error, [roomMap.id, sourceRoomId]);
        }
      },
    });

    setDraggedAsset(null);
    setDragOverGridCell(null);
  };

  return (
    <div className="relative flex h-full w-full flex-1 min-h-0 overflow-hidden">
      <div className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
        <RoomCanvasViewport
          transformRef={transformComponentRef}
          selectedSiteId={selectedSiteId}
          selectedRoomId={selectedRoomId}
          roomName={roomName}
          roomMap={roomMap}
          isMapLoading={isMapLoading}
          isMapError={isMapError}
          activeWalkwayCells={activeWalkwayCells}
          isWalkwayEditMode={isWalkwayEditMode}
          canManageAssets={canManageAssets}
          canDropRack={canManageAssets && draggedAsset?.type === 'rack'}
          dragOverGridCell={dragOverGridCell}
          onRetryMap={() => refetchMap()}
          onEditRoomDimensions={() =>
            canManageAssets &&
            roomMap &&
            setRoomModalState({
              isOpen: true,
              mode: 'edit',
              siteId: roomQuery.data?.data.site_id ?? selectedSiteId ?? '',
              roomId: roomMap.id,
            })
          }
          onToggleWalkwayMode={() => {
            if (!canManageAssets) return;
            setIsWalkwayEditMode(!isWalkwayEditMode);
          }}
          onToggleWalkwayCell={handleToggleWalkwayCell}
          onCreateRackAtCell={handleCreateRackAtCell}
          onRackDragOver={handleRackDragOver}
          onRackDragLeave={handleRackDragLeave}
          onRackDrop={handleRackDrop}
        />
      </div>

      {activePanel && (
        <button
          type="button"
          aria-label="Close detail panel"
          tabIndex={-1}
          onClick={handleCloseActivePanel}
          className="fixed inset-0 z-20 bg-black/45 light:bg-slate-900/25 xl:hidden"
        />
      )}
      {activePanel}
    </div>
  );
}
