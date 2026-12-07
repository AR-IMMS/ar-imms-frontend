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
      <div className="absolute inset-0 z-10 flex items-center justify-center p-8">
        <div className="panel max-w-sm space-y-2 p-6 text-center">
          <Layers className="mx-auto size-7 text-cyan-ice/80" />
          <div className="title-display text-sm text-foreground">
            {selectedSiteId ? 'Select a room' : 'Nothing selected'}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {selectedSiteId
              ? 'Choose a room from the tree or Site panel to inspect its floor grid and place racks.'
              : 'Pick a site or room from the tree to inspect it. Use the plus button above the tree to add a site.'}
          </p>
        </div>
      </div>
    );
  }

  if (isMapLoading) {
    return (
      <div
        className="grid h-full w-full grid-cols-3 gap-4 p-16"
        aria-busy="true"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border/20 bg-white/5 light:bg-black/5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (isMapError || !roomMap) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center p-8">
        <div className="panel max-w-sm space-y-3 p-6 text-center">
          <AlertTriangle className="mx-auto size-7 text-critical" />
          <div className="title-display text-sm text-foreground">
            Could not load room map
          </div>
          <button
            type="button"
            onClick={onRetryMap}
            className="rounded-lg border border-critical/40 px-3 py-1.5 font-mono text-xs text-foreground hover:border-critical/70 transition"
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
      <div className="absolute inset-0 z-10 flex items-center justify-center p-8">
        <div className="panel max-w-md space-y-3 p-6 text-center">
          <div className="title-display text-sm text-foreground">
            Zero floor grid cells
          </div>
          <p className="text-xs text-muted-foreground">
            Room dimensions ({roomMap.width_mm} × {roomMap.depth_mm} mm) are
            smaller than grid snap ({roomMap.grid_snap_mm} mm). Resize the room
            to place racks.
          </p>
          {!isRoomRetired && canManageAssets && (
            <button
              type="button"
              onClick={onEditRoomDimensions}
              className="rounded-lg bg-cyan px-3.5 py-2 font-mono text-xs font-semibold text-primary-foreground hover:brightness-110 transition"
            >
              Edit room dimensions
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {isRoomRetired && (
        <div className="absolute top-14 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-critical/40 bg-critical/10 px-4 py-2 font-mono text-xs text-critical backdrop-blur-md">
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
          <main className="flex-1 relative overflow-hidden select-none outline-none cursor-grab active:cursor-grabbing w-full h-full">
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

            <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
              <CanvasBtn onClick={() => zoomIn()} I={ZoomIn} label="Zoom In" />
              <CanvasBtn
                onClick={() => zoomOut()}
                I={ZoomOut}
                label="Zoom Out"
              />
              <CanvasBtn
                onClick={() => resetTransform()}
                I={RotateCcw}
                label="Reset Zoom"
              />
              {!isRoomRetired && canManageAssets && (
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
                  className={`glass flex h-10 w-10 items-center justify-center rounded-xl border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan ${
                    isWalkwayEditMode
                      ? 'border-amber bg-amber/20 text-amber'
                      : 'border-cyan/20 bg-background/80 text-cyan-ice hover:border-cyan/50 hover:text-cyan'
                  }`}
                >
                  <Route className="h-4 w-4" />
                </button>
              )}
            </div>
          </main>
        )}
      </TransformWrapper>
    </>
  );
}
