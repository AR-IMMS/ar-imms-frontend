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
        className="grid grid-cols-4 gap-1.5 rounded-md border border-border bg-surface-2/60 p-3"
        aria-busy="true"
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-11 rounded-md bg-surface-2 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!roomMap) {
    return (
      <div className="rounded-md border border-border bg-surface-2/60 p-4 text-center text-xs text-muted-foreground">
        Select an active room to view available floor cells.
      </div>
    );
  }

  if (roomMap.status === 'RETIRED') {
    return (
      <div className="rounded-md border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
        Retired rooms cannot receive rack placements.
      </div>
    );
  }

  const { columns, rows: totalRows } = roomMap.grid;
  if (columns <= 0 || totalRows <= 0) {
    return (
      <div className="rounded-md border border-amber/30 bg-amber/10 p-3 text-xs text-amber">
        This room has zero floor grid cells. Resize the room before placing
        racks.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="max-h-56 overflow-auto rounded-md border border-border bg-surface-2/60 p-3 custom-scrollbar">
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(68px, 1fr))`,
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
                  className={`flex h-12 cursor-pointer flex-col items-center justify-center rounded-md border px-1.5 text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? 'border-primary bg-primary/15 font-semibold text-primary'
                      : isWalkway
                        ? 'walkway-hatch cursor-not-allowed border-amber/30 text-amber'
                        : isOccupiedByOther
                          ? 'cursor-not-allowed border-border bg-surface-2 text-muted-foreground opacity-65'
                          : isCurrentRack
                            ? 'border-entity-rack/50 bg-entity-rack/10 text-entity-rack hover:border-primary'
                            : 'border-border bg-surface-1 text-foreground hover:border-primary/60 hover:bg-primary/5'
                  }`}
                >
                  <span>{label}</span>
                  {isWalkway && (
                    <span className="font-sans text-xs leading-tight text-amber">
                      Walkway
                    </span>
                  )}
                  {isOccupiedByOther && occupant && (
                    <span className="max-w-full truncate font-sans text-xs leading-tight text-muted-foreground">
                      {occupant.name}
                    </span>
                  )}
                  {isCurrentRack && !isSelected && (
                    <span className="font-sans text-xs leading-tight text-entity-rack">
                      Current
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-muted-foreground">
        <span>Origin: lower-left (C0·R0)</span>
        <span>
          Free cells: {roomMap.capacity.free_rack_cells} /{' '}
          {roomMap.capacity.rack_capacity_cells}
        </span>
      </div>
    </div>
  );
}
