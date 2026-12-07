'use client';

import type { RefObject } from 'react';
import {
  TransformWrapper,
  TransformComponent,
  ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import {
  AlertTriangle,
  Layers,
  RotateCcw,
  Route,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CanvasBtn } from '@/components/common/canvas-btn';
import type { RoomMap, RoomMapCell } from '@/types/asset-topology';
import { CANVAS_ZOOM_CONFIG } from '../../lib/constant';
import { RoomMapGrid } from './room-map-grid';
import { WalkwayEditToolbar } from './walkway-edit-toolbar';

interface RoomCanvasViewportProps {
  transformRef: RefObject<ReactZoomPanPinchRef | null>;
  selectedSiteId: string | null;
  selectedRoomId: string | null;
  roomName: string;
  roomMap: RoomMap | null;
  isMapLoading: boolean;
  isMapError: boolean;
  activeWalkwayCells: RoomMapCell[];
  isWalkwayEditMode: boolean;
  canManageAssets: boolean;
  canDropRack: boolean;
  dragOverGridCell: { row: number; col: number } | null;
  onRetryMap: () => void;
  onEditRoomDimensions: () => void;
  onToggleWalkwayMode: () => void;
  onToggleWalkwayCell: (_column: number, _row: number) => void;
  onCreateRackAtCell: (_column: number, _row: number) => void;
  onRackDragOver: (_column: number, _row: number) => void;
  onRackDragLeave: (_column: number, _row: number) => void;
  onRackDrop: (_e: React.DragEvent, _column: number, _row: number) => void;
}

export function RoomCanvasViewport({
  transformRef,
  selectedSiteId,
  selectedRoomId,
  roomName,
  roomMap,
  isMapLoading,
  isMapError,
  activeWalkwayCells,
  isWalkwayEditMode,
  canManageAssets,
  canDropRack,
  dragOverGridCell,
  onRetryMap,
  onEditRoomDimensions,
  onToggleWalkwayMode,
  onToggleWalkwayCell,
  onCreateRackAtCell,
  onRackDragOver,
  onRackDragLeave,
  onRackDrop,
}: RoomCanvasViewportProps) {
  if (!selectedRoomId) {
    return (
      <div className="blueprint-grid flex h-full w-full items-center justify-center p-8">
        <div className="panel max-w-sm space-y-2.5 p-6 text-center">
          <Layers
            className="mx-auto size-7 text-entity-room"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-foreground text-balance">
            {selectedSiteId ? 'Select a room' : 'Nothing selected'}
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
            {selectedSiteId
              ? 'Choose a room from the Topology tab or Site panel to inspect its floor grid and place racks.'
              : 'Pick a site or room from the Topology tab to inspect it, or use + above the tree to add a site.'}
          </p>
        </div>
      </div>
    );
  }

  if (isMapLoading) {
    return (
      <div
        className="blueprint-grid grid h-full w-full grid-cols-1 gap-4 p-10 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
        aria-label="Loading room map"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-48 rounded-lg border border-border bg-surface-1 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (isMapError || !roomMap) {
    return (
      <div className="blueprint-grid flex h-full w-full items-center justify-center p-8">
        <div className="panel max-w-sm space-y-3 p-6 text-center">
          <AlertTriangle
            className="mx-auto size-7 text-critical"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-foreground">
            Could not load room map
          </h2>
          <button
            type="button"
            onClick={onRetryMap}
            className="h-9 cursor-pointer rounded-md border border-critical/40 bg-critical/10 px-4 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const isRoomRetired = roomMap.status === 'RETIRED';
  const hasEmptyGrid = roomMap.grid.columns * roomMap.grid.rows === 0;

  if (hasEmptyGrid) {
    return (
      <div className="blueprint-grid flex h-full w-full items-center justify-center p-8">
        <div className="panel max-w-md space-y-3 p-6 text-center">
          <h2 className="text-sm font-semibold text-foreground">
            Zero floor grid cells
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Room dimensions ({roomMap.width_mm} × {roomMap.depth_mm} mm) are
            smaller than grid snap ({roomMap.grid_snap_mm} mm). Resize the room
            to place racks.
          </p>
          {!isRoomRetired && canManageAssets && (
            <button
              type="button"
              onClick={onEditRoomDimensions}
              className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Edit room dimensions
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-hidden">
      {isRoomRetired && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-center border-b border-critical/30 bg-critical/10 px-4 py-2 text-xs font-medium text-critical"
        >
          Retired room — floor map is read-only
        </div>
      )}

      {isWalkwayEditMode && !isRoomRetired && (
        <WalkwayEditToolbar
          roomMap={roomMap}
          activeWalkwayCells={activeWalkwayCells}
        />
      )}

      <TransformWrapper
        ref={transformRef}
        initialScale={CANVAS_ZOOM_CONFIG.initialScale}
        minScale={CANVAS_ZOOM_CONFIG.minScale}
        maxScale={CANVAS_ZOOM_CONFIG.maxScale}
        centerOnInit={false}
        limitToBounds={false}
        doubleClick={{ disabled: true }}
        panning={{
          excluded: ['draggable-rack', 'draggable-node', 'no-pan'],
        }}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <div className="blueprint-grid relative flex-1 h-full w-full overflow-hidden select-none outline-none cursor-grab active:cursor-grabbing">
            <TransformComponent
              wrapperStyle={{
                width: '100%',
                height: '100%',
                overflow: 'hidden',
              }}
              contentStyle={{ width: 'auto', height: 'auto' }}
            >
              <RoomMapGrid
                roomMap={roomMap}
                roomName={roomName}
                activeWalkwayCells={activeWalkwayCells}
                isWalkwayEditMode={isWalkwayEditMode}
                canManageAssets={canManageAssets}
                canDropRack={canDropRack}
                dragOverGridCell={dragOverGridCell}
                onToggleWalkway={onToggleWalkwayCell}
                onCreateRackAtCell={onCreateRackAtCell}
                onRackDragOver={onRackDragOver}
                onRackDragLeave={onRackDragLeave}
                onRackDrop={onRackDrop}
              />
            </TransformComponent>

            <div className="no-pan absolute right-4 bottom-4 z-20 flex items-center gap-1 rounded-lg border border-border bg-surface-1 p-1 shadow-sm">
              <CanvasBtn
                onClick={() => zoomOut()}
                I={ZoomOut}
                label="Zoom Out"
              />
              <CanvasBtn onClick={() => zoomIn()} I={ZoomIn} label="Zoom In" />
              <CanvasBtn
                onClick={() => resetTransform()}
                I={RotateCcw}
                label="Reset Zoom"
              />
              {!isRoomRetired && canManageAssets && (
                <>
                  <span
                    className="mx-0.5 h-5 w-px bg-border"
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={onToggleWalkwayMode}
                    aria-pressed={isWalkwayEditMode}
                    aria-label="Toggle walkway edit mode"
                    title={
                      isWalkwayEditMode
                        ? 'Exit walkway edit mode'
                        : 'Edit walkways'
                    }
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isWalkwayEditMode
                        ? 'border-amber/50 bg-amber/15 text-amber'
                        : 'border-transparent bg-surface-1 text-foreground hover:border-border hover:bg-surface-2'
                    }`}
                  >
                    <Route className="size-3.5" aria-hidden="true" />
                    <span>Walkways</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </TransformWrapper>
    </div>
  );
}
