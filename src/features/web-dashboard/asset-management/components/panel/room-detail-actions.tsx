'use client';

import { Pencil, Power, RotateCcw, Route, Trash2 } from 'lucide-react';
import type { Room, RoomMap } from '@/types/asset-topology';

interface RoomDetailActionsProps {
  room: Room | undefined;
  roomMap: RoomMap | null | undefined;
  isRetired: boolean;
  isWalkwayEditMode: boolean;
  onEdit: () => void;
  onToggleWalkway: () => void;
  onRetire: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export function RoomDetailActions({
  room,
  roomMap,
  isRetired,
  isWalkwayEditMode,
  onEdit,
  onToggleWalkway,
  onRetire,
  onRestore,
  onDelete,
}: RoomDetailActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={onEdit}
        disabled={!room || isRetired}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
        <span>Edit</span>
      </button>
      <button
        type="button"
        onClick={onToggleWalkway}
        disabled={!room || isRetired}
        aria-pressed={isWalkwayEditMode}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
          isWalkwayEditMode
            ? 'border-amber/50 bg-amber/15 text-amber'
            : 'border-border bg-surface-2 text-foreground hover:border-primary/50'
        }`}
      >
        <Route className="size-3.5" aria-hidden="true" />
        <span>{isWalkwayEditMode ? 'Stop editing' : 'Walkways'}</span>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        {isRetired ? (
          <button
            type="button"
            aria-label="Restore room"
            title="Restore room"
            disabled={!room}
            onClick={onRestore}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-neon-green/35 bg-neon-green/10 px-2.5 text-xs font-medium text-neon-green transition-colors hover:bg-neon-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Restore</span>
          </button>
        ) : (
          <button
            type="button"
            aria-label="Retire room"
            onClick={onRetire}
            disabled={!room || !roomMap}
            title="Retire room"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Power className="size-3.5" aria-hidden="true" />
            {/* <span>Retire</span> */}
          </button>
        )}
        <button
          type="button"
          aria-label="Delete room"
          title="Delete room permanently"
          disabled={!room}
          onClick={onDelete}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
