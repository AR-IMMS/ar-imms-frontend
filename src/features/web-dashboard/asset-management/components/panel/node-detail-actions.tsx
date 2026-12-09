'use client';

import {
  Archive,
  ArrowLeftRight,
  Pencil,
  Power,
  QrCode,
  RotateCcw,
  Trash2,
  Unlink,
} from 'lucide-react';
import type { AssetApiReference } from '@/types/assets';

interface NodeDetailActionsProps {
  asset: AssetApiReference | undefined;
  isPlaced: boolean;
  isRetired: boolean;
  hasPendingOp: boolean;
  onOpenQr: () => void;
  onEdit: () => void;
  onAssign: () => void;
  onUnmap: () => void;
  onRetire: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export function NodeDetailActions({
  asset,
  isPlaced,
  isRetired,
  hasPendingOp,
  onOpenQr,
  onEdit,
  onAssign,
  onUnmap,
  onRetire,
  onRestore,
  onDelete,
}: NodeDetailActionsProps) {
  const pendingTip = hasPendingOp
    ? 'Resolve pending Fleet gate operation first'
    : undefined;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-label="Manage node QR"
        title="Manage node QR"
        disabled={!asset}
        onClick={onOpenQr}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <QrCode className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Edit node"
        title="Edit node"
        disabled={!asset || isRetired}
        onClick={onEdit}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Place or move node"
        disabled={!asset || isRetired || hasPendingOp}
        onClick={onAssign}
        title={
          pendingTip ??
          (isPlaced ? 'Move to another rack/slot' : 'Place in rack')
        }
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
      >
        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        {isPlaced && asset && (
          <button
            type="button"
            aria-label="Unmap node"
            disabled={hasPendingOp}
            onClick={onUnmap}
            title={pendingTip ?? 'Unmap node to Archived Store'}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-amber/35 bg-amber/10 px-2.5 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Archive className="size-3.5" aria-hidden="true" />
            {/* <span>Archive</span> */}
          </button>
        )}
        {isRetired ? (
          <button
            type="button"
            aria-label="Restore node"
            title={pendingTip ?? 'Restore node'}
            disabled={!asset || hasPendingOp}
            onClick={onRestore}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-neon-green/35 bg-neon-green/10 px-2.5 text-xs font-medium text-neon-green transition-colors hover:bg-neon-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Restore</span>
          </button>
        ) : (
          <button
            type="button"
            aria-label="Retire node"
            disabled={!asset || hasPendingOp}
            onClick={onRetire}
            title={pendingTip ?? 'Retire node'}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Power className="size-3.5" aria-hidden="true" />
            {/* <span>Retire</span> */}
          </button>
        )}
        <button
          type="button"
          aria-label="Delete node"
          title="Delete node permanently"
          disabled={!asset}
          onClick={onDelete}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
