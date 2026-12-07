'use client';

import { useMemo } from 'react';
import type { RoomMap, RoomMapCell } from '@/types/asset-topology';
import { ROOM_GRID_LAYOUT } from '../../lib/constant';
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

  return (
    <div
      className="p-20 origin-center"
      style={{
        display: 'grid',
        gridTemplateRows: `repeat(${rows}, minmax(${ROOM_GRID_LAYOUT.minCellHeightPx}px, auto)) auto`,
        gridTemplateColumns: `auto repeat(${columns}, minmax(${ROOM_GRID_LAYOUT.minCellWidthPx}px, auto))`,
        gap: `${ROOM_GRID_LAYOUT.gapRem}rem`,
      }}
    >
      {visualRows.map((rowIdx) => (
        <div key={`row-${rowIdx}`} style={{ display: 'contents' }}>
          <div className="flex items-center justify-center rounded border border-border/25 bg-background/50 light:bg-secondary/20 px-2.5 font-mono text-[10px] tabular-nums tracking-widest text-cyan-ice/75 select-none">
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
                  roomName={roomName}
                  isRoomRetired={isRoomRetired}
                  isWalkwayEditMode={isWalkwayEditMode}
                  canManageAssets={canManageAssets}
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
      <div className="flex items-center justify-center rounded border border-cyan/25 bg-cyan/5 px-2 py-2 font-mono text-[9px] text-cyan-ice select-none">
        ORIGIN (0,0)
      </div>
      {Array.from({ length: columns }, (_, colIdx) => (
        <div
          key={`col-head-${colIdx}`}
          className="flex items-center justify-center rounded border border-border/25 bg-background/50 light:bg-secondary/20 px-4 py-2 font-mono text-[10px] tabular-nums tracking-widest text-cyan-ice/75 select-none"
        >
          C{colIdx}
        </div>
      ))}
    </div>
  );
}
