'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useAssetStore } from './hooks/useAssetStore';
import { useAssetPermissions } from './hooks/useAssetPermissions';
import { useCanvasDropHandlers } from './hooks/useCanvasDropHandlers';
import { WorkspaceBreadcrumbBar } from '@/components/common/workspace-breadcrumbs';
import { useRoomMapWithEtag } from './hooks/useRoomMapWithEtag';
import { CANVAS_ZOOM_CONFIG } from './lib/constant';
import { toggleWalkwayCell } from './lib/utils/room-grid';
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
    setSelectedRackId,
    setSelectedAssetId,
    setSelectedNodeCode,
    setActivePanelType,
    setIsWalkwayEditMode,
    setDraftWalkwayCells,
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

  const transformComponentRef = useRef<ReactZoomPanPinchRef>(null);
  const roomName = roomQuery.data?.data.name ?? 'Room';
  const {
    draggedAsset,
    dragOverGridCell,
    isRoomDragOver,
    canDropRetiredRoom,
    setIsRoomDragOver,
    handleRackDragOver,
    handleRackDragLeave,
    handleRackDrop,
    handleCanvasRoomDrop,
  } = useCanvasDropHandlers({ roomMap, roomName, canManageAssets });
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
        state.purgeModalState ||
        state.assignNodeModalState ||
        state.confirmMoveModalState ||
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

  return (
    <div className="relative flex h-full w-full flex-1 min-h-0 overflow-hidden">
      <div
        onDragOver={(e) => {
          if (canDropRetiredRoom) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setIsRoomDragOver(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsRoomDragOver(false);
          }
        }}
        onDrop={handleCanvasRoomDrop}
        className="relative flex flex-1 min-w-0 flex-col overflow-hidden"
      >
        <WorkspaceBreadcrumbBar />
        <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden">
          {isRoomDragOver && (
            <div className="pointer-events-none absolute inset-4 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary/10 backdrop-blur-[2px]">
              <span className="rounded-lg border border-primary/40 bg-background/95 px-4 py-2 text-xs font-semibold text-primary shadow-sm">
                Drop to restore room &ldquo;{draggedAsset?.roomName ?? 'Room'}
                &rdquo;
              </span>
            </div>
          )}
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
      </div>

      {activePanel && (
        <button
          type="button"
          aria-label="Close detail panel"
          tabIndex={-1}
          onClick={handleCloseActivePanel}
          className="absolute inset-0 z-20 bg-black/45 light:bg-slate-900/25 xl:hidden"
        />
      )}
      {activePanel}
    </div>
  );
}
