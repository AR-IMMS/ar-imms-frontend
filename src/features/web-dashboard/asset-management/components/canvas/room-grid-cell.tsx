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
        className={`flex min-h-80 h-full cursor-pointer flex-col items-center justify-center rounded-lg border p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isWalkway
            ? 'walkway-hatch border-amber text-amber'
            : 'border-dashed border-border bg-surface-1/50 text-muted-foreground hover:border-amber/60 hover:bg-amber/5 hover:text-amber'
        }`}
      >
        <Footprints className="mb-1.5 size-4" aria-hidden="true" />
        <span className="text-xs font-medium">
          {isWalkway ? 'Walkway' : 'Mark walkway'}
        </span>
        <span className="mt-1 font-mono text-xs tabular-nums opacity-80">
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
        className="walkway-hatch flex min-h-80 h-full cursor-not-allowed flex-col items-center justify-center rounded-lg border border-dashed border-amber/40 p-5 text-amber select-none"
      >
        <Footprints className="mb-1.5 size-4" aria-hidden="true" />
        <div className="text-xs font-semibold">Walkway</div>
        <div className="mt-1 font-mono text-xs tabular-nums opacity-80">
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
      className={`group flex min-h-80 h-full flex-col items-center justify-center rounded-lg border p-5 transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDragOver
          ? 'border-solid border-primary bg-primary/10 text-primary'
          : isCellDisabled
            ? 'cursor-default border-dashed border-border bg-surface-1/30 text-muted-foreground/60'
            : 'cursor-pointer border-dashed border-border bg-surface-1/60 text-muted-foreground hover:border-primary/60 hover:bg-primary/5 hover:text-foreground'
      }`}
    >
      <span className="text-xs font-medium group-hover:text-primary">
        {isDragOver ? 'Drop rack here' : 'Free space'}
      </span>
      <span className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
        {label}
      </span>
      {!isCellDisabled && (
        <span className="mt-2.5 inline-flex items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
          <Plus className="size-3 text-primary" aria-hidden="true" />
          <span>Place rack</span>
        </span>
      )}
    </button>
  );
}
