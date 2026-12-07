'use client';

import { useMemo } from 'react';
import type { RoomMap, RoomMapCell } from '@/types/asset-topology';
import {
  buildRackPositionMap,
  buildWalkwaySet,
  cellKey,
  formatCellLabel,
  getVisualRowsDescending,
} from '../../lib/utils/room-grid';

interface RoomCellPickerProps {
  roomMap: RoomMap | null;
  isLoading: boolean;
  selectedCell: RoomMapCell | null;
  onSelectCell: (_cell: RoomMapCell) => void;
  currentRackId?: string | null;
}

export function RoomCellPicker({
  roomMap,
  isLoading,
  selectedCell,
  onSelectCell,
  currentRackId = null,
}: RoomCellPickerProps) {
  const walkwaySet = useMemo(
    () => buildWalkwaySet(roomMap?.walkway_cells ?? []),
    [roomMap?.walkway_cells]
  );

  const rackMap = useMemo(
    () => buildRackPositionMap(roomMap?.racks ?? []),
    [roomMap?.racks]
  );

  const rows = useMemo(
    () => getVisualRowsDescending(roomMap?.grid.rows ?? 0),
    [roomMap?.grid.rows]
  );

  if (isLoading) {
    return (
      <div
        className="grid grid-cols-4 gap-1.5 rounded-lg border border-border/50 bg-background/40 p-3"
        aria-busy="true"
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-11 rounded-md bg-white/5 light:bg-black/5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!roomMap) {
    return (
      <div className="rounded-lg border border-border/50 bg-background/40 p-4 text-center font-mono text-xs text-muted-foreground">
        Select an active room to view available floor cells.
      </div>
    );
  }

  if (roomMap.status === 'RETIRED') {
    return (
      <div className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
        Retired rooms cannot receive rack placements.
      </div>
    );
  }

  const { columns, rows: totalRows } = roomMap.grid;
  if (columns <= 0 || totalRows <= 0) {
    return (
      <div className="rounded-lg border border-amber/30 bg-amber/5 p-3 text-xs text-amber">
        This room has zero floor grid cells. Resize the room before placing
        racks.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="max-h-56 overflow-auto rounded-lg border border-[#25304A] bg-background/50 p-3 custom-scrollbar">
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(64px, 1fr))`,
          }}
        >
          {rows.map((rowIdx) =>
            Array.from({ length: columns }, (_, colIdx) => {
              const key = cellKey(colIdx, rowIdx);
              const isWalkway = walkwaySet.has(key);
              const occupant = rackMap.get(key);
              const isCurrentRack =
                !!currentRackId && occupant?.rack_id === currentRackId;
              const isOccupiedByOther = !!occupant && !isCurrentRack;
              const isSelected =
                selectedCell?.column === colIdx && selectedCell?.row === rowIdx;
              const disabled = isWalkway || isOccupiedByOther;
              const label = formatCellLabel(colIdx, rowIdx);

              let title = `Cell ${label}`;
              if (isWalkway) title = `Walkway (${label})`;
              else if (isOccupiedByOther && occupant)
                title = `Occupied by ${occupant.name}`;
              else if (isCurrentRack) title = `Current rack cell (${label})`;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  title={title}
                  onClick={() => onSelectCell({ column: colIdx, row: rowIdx })}
                  className={`flex h-11 flex-col items-center justify-center rounded-md border px-1.5 font-mono text-[10px] tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
                    isSelected
                      ? 'border-cyan bg-cyan/15 text-cyan font-bold'
                      : isWalkway
                        ? 'cursor-not-allowed border-amber/25 bg-amber/5 text-amber/70'
                        : isOccupiedByOther
                          ? 'cursor-not-allowed border-border/50 bg-surface-2/70 text-muted-foreground/60'
                          : isCurrentRack
                            ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-400 hover:border-cyan/60'
                            : 'border-border bg-surface-1 text-foreground/80 hover:border-cyan/50 hover:bg-cyan/10'
                  }`}
                >
                  <span>{label}</span>
                  {isWalkway && (
                    <span className="text-[8px] uppercase text-amber/80">
                      Walk
                    </span>
                  )}
                  {isOccupiedByOther && occupant && (
                    <span className="max-w-full truncate text-[8px] text-muted-foreground">
                      {occupant.name}
                    </span>
                  )}
                  {isCurrentRack && !isSelected && (
                    <span className="text-[8px] uppercase text-emerald-400">
                      Current
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
        <span>Origin: lower-left (C0·R0)</span>
        <span>
          Free cells: {roomMap.capacity.free_rack_cells} /{' '}
          {roomMap.capacity.rack_capacity_cells}
        </span>
      </div>
    </div>
  );
}
