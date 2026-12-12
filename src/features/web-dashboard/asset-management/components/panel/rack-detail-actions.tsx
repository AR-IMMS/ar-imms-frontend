'use client';

import {
  Archive,
  ArrowLeftRight,
  Pencil,
  Power,
  QrCode,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { AssetApiRack } from '@/types/assets';

interface RackDetailActionsProps {
  rack: AssetApiRack | undefined;
  isRetired: boolean;
  placedNodeCount: number;
  onOpenQr: () => void;
  onEdit: () => void;
  onRelocate: () => void;
  onUnplace: () => void;
  onRetire: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export function RackDetailActions({
  rack,
  isRetired,
  placedNodeCount,
  onOpenQr,
  onEdit,
  onRelocate,
  onUnplace,
  onRetire,
  onRestore,
  onDelete,
}: RackDetailActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-label="Manage rack QR"
        title="Manage rack QR"
        disabled={!rack}
        onClick={onOpenQr}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <QrCode className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Edit rack"
        title="Edit rack"
        disabled={!rack || isRetired}
        onClick={onEdit}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Relocate rack"
        title="Relocate rack"
        disabled={!rack || isRetired}
        onClick={onRelocate}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        {rack?.current_location && !isRetired && (
          <button
            type="button"
            aria-label="Unplace rack"
            title="Unplace rack to Archived Store"
            onClick={onUnplace}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-amber/35 bg-amber/10 px-2.5 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Archive className="size-3.5" aria-hidden="true" />
            <span>Archive</span>
          </button>
        )}
        {isRetired ? (
          <button
            type="button"
            aria-label="Restore rack"
            title="Restore rack"
            disabled={!rack}
            onClick={onRestore}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-neon-green/35 bg-neon-green/10 px-2.5 text-xs font-medium text-neon-green transition-colors hover:bg-neon-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Restore</span>
          </button>
        ) : (
          <button
            type="button"
            aria-label="Retire rack"
            title={
              placedNodeCount > 0
                ? 'Unmap all nodes before retiring rack'
                : 'Retire rack'
            }
            disabled={!rack}
            onClick={onRetire}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Power className="size-3.5" aria-hidden="true" />
            {/* <span>Retire</span> */}
          </button>
        )}
        <button
          type="button"
          aria-label="Delete rack"
          title="Delete rack permanently"
          disabled={!rack}
          onClick={onDelete}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
