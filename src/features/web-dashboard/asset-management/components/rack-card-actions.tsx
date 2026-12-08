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
    <div className="flex items-center opacity-0 transition-opacity duration-150 group-hover/rack:opacity-100 group-focus-within/rack:opacity-100 [@media(hover:none)]:opacity-100">
      <button
        type="button"
        onClick={onQuickRotate}
        disabled={isRotating}
        aria-label={`Rotate ${displayName} 90 degrees`}
        title="Rotate +90°"
        className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 [@media(pointer:coarse)]:size-9"
      >
        <RotateCw
          className={`size-3.5 ${isRotating ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
      </button>
      {/* <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
        aria-label={`Edit ${displayName}`}
        title="Edit rack"
        className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:size-9"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
      </button> */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRelocate();
        }}
        aria-label={`Relocate ${displayName}`}
        title="Relocate rack"
        className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:size-9"
      >
        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
