'use client';

import { Footprints, Plus } from 'lucide-react';
import { formatCellLabel } from '../../lib/utils/room-grid';

interface RoomGridCellProps {
  column: number;
  row: number;
  isWalkway: boolean;
  isWalkwayEditMode: boolean;
  isRoomRetired: boolean;
  canManageAssets: boolean;
  isDragOver: boolean;
  canDropRack: boolean;
  onToggleWalkway: (_column: number, _row: number) => void;
  onCreateRackAtCell: (_column: number, _row: number) => void;
  onRackDragOver: (_column: number, _row: number) => void;
  onRackDragLeave: (_column: number, _row: number) => void;
  onRackDrop: (_e: React.DragEvent, _column: number, _row: number) => void;
}

const WALKWAY_HATCH = {
  backgroundImage:
    'repeating-linear-gradient(135deg, rgba(255, 200, 87, 0.08) 0px, rgba(255, 200, 87, 0.08) 8px, transparent 8px, transparent 16px)',
} as const;

export function RoomGridCell({
  column,
  row,
  isWalkway,
  isWalkwayEditMode,
  isRoomRetired,
  canManageAssets,
  isDragOver,
  canDropRack,
  onToggleWalkway,
  onCreateRackAtCell,
  onRackDragOver,
  onRackDragLeave,
  onRackDrop,
}: RoomGridCellProps) {
  const label = formatCellLabel(column, row);

  if (isWalkwayEditMode) {
    return (
      <button
        type="button"
        aria-pressed={isWalkway}
        aria-label={`Toggle walkway at ${label}`}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => onToggleWalkway(column, row)}
        style={isWalkway ? WALKWAY_HATCH : undefined}
        className={`flex flex-col items-center justify-center rounded-2xl border p-6 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
          isWalkway
            ? 'border-amber/60 bg-amber/10 text-amber'
            : 'border-dashed border-border/40 bg-background/25 light:bg-secondary/20 text-muted-foreground hover:border-amber/50 hover:bg-amber/5 hover:text-amber'
        }`}
      >
        <Footprints className="size-4 mb-2" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
          {isWalkway ? 'Walkway' : 'Mark walkway'}
        </span>
        <span className="mt-1 font-mono text-[9px] tabular-nums opacity-75">
          {label}
        </span>
      </button>
    );
  }

  if (isWalkway) {
    return (
      <div
        aria-label={`Walkway ${label}`}
        onDragOver={(e) => {
          if (canDropRack) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'none';
          }
        }}
        style={WALKWAY_HATCH}
        className="flex cursor-not-allowed flex-col items-center justify-center rounded-2xl border border-amber/30 bg-amber/5 p-6 select-none text-amber/80"
      >
        <Footprints className="size-4 mb-1.5" />
        <div className="font-mono text-[10px] font-semibold uppercase tracking-widest">
          WALKWAY
        </div>
        <div className="mt-1 font-mono text-[9px] tabular-nums opacity-70">
          {label}
        </div>
      </div>
    );
  }

  const isCellDisabled = isRoomRetired || !canManageAssets;

  return (
    <button
      type="button"
      disabled={isCellDisabled}
      aria-label={
        isCellDisabled ? `Free cell ${label}` : `Place rack at ${label}`
      }
      onMouseDown={(e) => e.stopPropagation()}
      onClick={() => {
        if (!isCellDisabled) {
          onCreateRackAtCell(column, row);
        }
      }}
      onDragOver={(e) => {
        if (canDropRack && !isCellDisabled) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          onRackDragOver(column, row);
        }
      }}
      onDragLeave={() => onRackDragLeave(column, row)}
      onDrop={(e) => {
        if (!isCellDisabled) {
          onRackDrop(e, column, row);
        }
      }}
      className={`group flex flex-col items-center justify-center rounded-2xl border p-6 transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-cyan ${
        isDragOver
          ? 'border-solid border-cyan bg-cyan/10 text-cyan'
          : isCellDisabled
            ? 'cursor-default border-dashed border-border/20 bg-background/15 text-muted-foreground/50'
            : 'cursor-pointer border-dashed border-border/25 bg-background/20 light:bg-secondary/15 text-muted-foreground hover:border-cyan/40 hover:bg-cyan/5 hover:text-foreground'
      }`}
    >
      <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70 group-hover:text-cyan-ice">
        {isDragOver ? 'Drop rack here' : 'Free space'}
      </span>
      <span className="mt-1 font-mono text-[9px] tabular-nums text-muted-foreground/50">
        {label}
      </span>
      {!isCellDisabled && (
        <span className="mt-3 inline-flex items-center gap-1 rounded-md border border-border/40 bg-surface-1/70 px-2 py-1 font-mono text-[9px] text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Plus className="size-3 text-cyan-ice" />
          Place rack
        </span>
      )}
    </button>
  );
}
