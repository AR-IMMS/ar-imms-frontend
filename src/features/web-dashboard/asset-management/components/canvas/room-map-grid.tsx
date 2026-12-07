'use client';

import { useMemo } from 'react';
import {
  useAssetListQuery,
  useRackListQuery,
} from '@/hooks/asset/use-asset-queries';
import type { RoomMap, RoomMapCell } from '@/types/asset-topology';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { ASSET_PAGE_SIZE_MAX, ROOM_GRID_LAYOUT } from '../../lib/constant';
import {
  buildRackPositionMap,
  buildWalkwaySet,
  cellKey,
  getVisualRowsDescending,
} from '../../lib/utils/room-grid';
import { RackCard } from '../rack-card';
import { RoomGridCell } from './room-grid-cell';

interface RoomMapGridProps {
  roomMap: RoomMap;
  roomName: string;
  activeWalkwayCells: RoomMapCell[];
  isWalkwayEditMode: boolean;
  canManageAssets: boolean;
  canDropRack: boolean;
  dragOverGridCell: { row: number; col: number } | null;
  onToggleWalkway: (_column: number, _row: number) => void;
  onCreateRackAtCell: (_column: number, _row: number) => void;
  onRackDragOver: (_column: number, _row: number) => void;
  onRackDragLeave: (_column: number, _row: number) => void;
  onRackDrop: (_e: React.DragEvent, _column: number, _row: number) => void;
}

export function RoomMapGrid({
  roomMap,
  roomName,
  activeWalkwayCells,
  isWalkwayEditMode,
  canManageAssets,
  canDropRack,
  dragOverGridCell,
  onToggleWalkway,
  onCreateRackAtCell,
  onRackDragOver,
  onRackDragLeave,
  onRackDrop,
}: RoomMapGridProps) {
  const { columns, rows } = roomMap.grid;
  const isRoomRetired = roomMap.status === 'RETIRED';

  const visualRows = useMemo(() => getVisualRowsDescending(rows), [rows]);
  const walkwaySet = useMemo(
    () => buildWalkwaySet(activeWalkwayCells),
    [activeWalkwayCells]
  );
  const rackPositionMap = useMemo(
    () => buildRackPositionMap(roomMap.racks),
    [roomMap.racks]
  );

  const hasRacks = roomMap.racks.length > 0;
  const placedAssetsQuery = useAssetListQuery(
    { is_placed: true, page_size: ASSET_PAGE_SIZE_MAX },
    hasRacks
  );
  const racksQuery = useRackListQuery({}, hasRacks);

  const hasAllPlacedAssets =
    placedAssetsQuery.isSuccess &&
    !placedAssetsQuery.data.pagination?.next_cursor;

  const nodesByRack = useMemo(() => {
    const map = new Map<string, AssetApiAsset[]>();
    if (!hasAllPlacedAssets) return map;
    for (const asset of placedAssetsQuery.data.data) {
      const targetRackId = asset.current_placement?.rack_id;
      if (!targetRackId) continue;
      const list = map.get(targetRackId);
      if (list) list.push(asset);
      else map.set(targetRackId, [asset]);
    }
    return map;
  }, [hasAllPlacedAssets, placedAssetsQuery.data]);

  const racksById = useMemo(() => {
    const map = new Map<string, AssetApiRack>();
    for (const item of racksQuery.data?.data ?? []) {
      map.set(item.id, item);
    }
    return map;
  }, [racksQuery.data]);

  return (
    <div
      className="origin-center p-10"
      style={{
        display: 'grid',
        gridTemplateRows: `repeat(${rows}, minmax(${ROOM_GRID_LAYOUT.minCellHeightPx}px, auto)) auto`,
        gridTemplateColumns: `auto repeat(${columns}, minmax(${ROOM_GRID_LAYOUT.minCellWidthPx}px, auto))`,
        gap: `${ROOM_GRID_LAYOUT.gapRem}rem`,
      }}
    >
      {visualRows.map((rowIdx) => (
        <div key={`row-${rowIdx}`} style={{ display: 'contents' }}>
          <div className="flex items-center justify-center rounded-md border border-border bg-surface-1 px-2.5 font-mono text-xs tabular-nums text-muted-foreground select-none">
            R{rowIdx}
          </div>

          {Array.from({ length: columns }, (_, colIdx) => {
            const key = cellKey(colIdx, rowIdx);
            const rack = rackPositionMap.get(key);

            if (rack) {
              return (
                <RackCard
                  key={rack.rack_id}
                  rack={rack}
                  roomId={roomMap.id}
                  // roomName={roomName}
                  isRoomRetired={isRoomRetired}
                  isWalkwayEditMode={isWalkwayEditMode}
                  canManageAssets={canManageAssets}
                  prefetchedNodes={
                    hasAllPlacedAssets
                      ? (nodesByRack.get(rack.rack_id) ?? [])
                      : undefined
                  }
                  isPrefetchedNodesLoading={placedAssetsQuery.isLoading}
                  prefetchedRackDetail={racksById.get(rack.rack_id)}
                />
              );
            }

            const isDragOver =
              dragOverGridCell?.row === rowIdx &&
              dragOverGridCell?.col === colIdx;

            return (
              <RoomGridCell
                key={key}
                column={colIdx}
                row={rowIdx}
                isWalkway={walkwaySet.has(key)}
                isWalkwayEditMode={isWalkwayEditMode}
                isRoomRetired={isRoomRetired}
                canManageAssets={canManageAssets}
                isDragOver={isDragOver}
                canDropRack={canDropRack}
                onToggleWalkway={onToggleWalkway}
                onCreateRackAtCell={onCreateRackAtCell}
                onRackDragOver={onRackDragOver}
                onRackDragLeave={onRackDragLeave}
                onRackDrop={onRackDrop}
              />
            );
          })}
        </div>
      ))}

      {/* Lower-left origin corner + column headers at bottom */}
      <div className="flex items-center justify-center rounded-md border border-primary/30 bg-primary/10 px-2 py-2 font-mono text-xs font-medium tabular-nums text-primary select-none">
        0,0
      </div>
      {Array.from({ length: columns }, (_, colIdx) => (
        <div
          key={`col-head-${colIdx}`}
          className="flex items-center justify-center rounded-md border border-border bg-surface-1 px-4 py-2 font-mono text-xs tabular-nums text-muted-foreground select-none"
        >
          C{colIdx}
        </div>
      ))}
    </div>
  );
}
