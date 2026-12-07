'use client';

import type React from 'react';
import { ArrowLeftRight, Pencil, RotateCw } from 'lucide-react';

interface RackCardActionsProps {
  displayName: string;
  isRotating: boolean;
  onQuickRotate: (_e: React.MouseEvent) => void;
  onEdit: () => void;
  onRelocate: () => void;
}

export function RackCardActions({
  displayName,
  isRotating,
  onQuickRotate,
  onEdit,
  onRelocate,
}: RackCardActionsProps) {
  return (
    <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/rack:opacity-100 group-focus-within/rack:opacity-100">
      <button
        type="button"
        onClick={onQuickRotate}
        disabled={isRotating}
        aria-label={`Rotate ${displayName} 90 degrees`}
        title="Rotate +90°"
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-40"
      >
        <RotateCw className={`size-3 ${isRotating ? 'animate-spin' : ''}`} />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
        aria-label={`Edit ${displayName}`}
        title="Edit rack"
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
      >
        <Pencil className="size-3" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRelocate();
        }}
        aria-label={`Relocate ${displayName}`}
        title="Relocate rack"
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
      >
        <ArrowLeftRight className="size-3" />
      </button>
    </div>
  );
}
