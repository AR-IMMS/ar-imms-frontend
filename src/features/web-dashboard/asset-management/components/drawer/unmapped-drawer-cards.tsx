'use client';

import { ArrowLeftRight, Cpu, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import {
  ASSET_LIFECYCLE_COLOR,
  UNAVAILABLE_FIELD_TEXT,
} from '../../lib/constant';

interface UnplacedRackCardProps {
  rack: AssetApiRack;
  isSelected: boolean;
  canManageAssets: boolean;
  onSelect: () => void;
  onRelocate: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function UnplacedRackCard({
  rack,
  isSelected,
  canManageAssets,
  onSelect,
  onRelocate,
  onDragStart,
  onDragEnd,
}: UnplacedRackCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={canManageAssets}
      onDragStart={canManageAssets ? onDragStart : undefined}
      onDragEnd={canManageAssets ? onDragEnd : undefined}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`flex w-full flex-col gap-2 rounded-lg border bg-surface-2/60 p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        canManageAssets
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer'
      } ${
        isSelected
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-primary/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Server
            className="size-4 shrink-0 text-entity-rack"
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-semibold text-foreground">
            {rack.name}
          </span>
        </div>
        <span className="shrink-0 rounded border border-border bg-surface-1 px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
          {rack.u_capacity}U
        </span>
      </div>

      {/* <div className="flex items-center justify-between gap-2 pt-1 text-xs">
        <span
          translate="no"
          className="truncate font-mono text-xs text-muted-foreground"
          title={rack.id}
        >
          {rack.id}
        </span>
        {canManageAssets && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRelocate();
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftRight className="size-3" aria-hidden="true" />
            <span>Place</span>
          </button>
        )}
      </div> */}
    </div>
  );
}

interface UnplacedNodeCardProps {
  asset: AssetApiAsset;
  isSelected: boolean;
  canManageAssets: boolean;
  allowRetiredDrag?: boolean;
  hasPendingOp?: boolean;
  onSelect: () => void;
  onPlace: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function UnplacedNodeCard({
  asset,
  isSelected,
  canManageAssets,
  allowRetiredDrag = false,
  hasPendingOp = false,
  onSelect,
  onDragStart,
  onDragEnd,
}: UnplacedNodeCardProps) {
  const isRetired = asset.lifecycle_state === 'RETIRED';
  const canDrag =
    canManageAssets && !hasPendingOp && (!isRetired || allowRetiredDrag);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={hasPendingOp || undefined}
      title={
        hasPendingOp ? 'Resolve pending Fleet gate operation first' : undefined
      }
      draggable={canDrag}
      onDragStart={canDrag ? onDragStart : undefined}
      onDragEnd={canDrag ? onDragEnd : undefined}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`flex w-full flex-col gap-2 rounded-lg border bg-surface-2/60 p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isSelected
          ? `${canDrag ? 'cursor-grab' : 'cursor-pointer'} border-primary bg-primary/10`
          : isRetired
            ? `${canDrag ? 'cursor-grab active:cursor-grabbing hover:border-critical/50' : 'cursor-pointer opacity-60'} border-border`
            : `${canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} border-border hover:border-primary/50`
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Cpu
            className={`size-4 shrink-0 ${
              isRetired ? 'text-critical' : 'text-entity-node'
            }`}
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-semibold text-foreground">
            {asset.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {hasPendingOp && (
            <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber">
              Pending
            </span>
          )}
          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 text-xs font-medium ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
          >
            {asset.lifecycle_state}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0 space-y-0.5 text-muted-foreground">
          <div className="truncate">
            {asset.model_id || UNAVAILABLE_FIELD_TEXT}
          </div>
          <div className="truncate font-mono text-xs tabular-nums">
            {asset.manufacturer_serial_number || UNAVAILABLE_FIELD_TEXT}
          </div>
        </div>
        {/* {canManageAssets && !isRetired && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlace();
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftRight className="size-3" aria-hidden="true" />
            <span>Place</span>
          </button>
        )} */}
      </div>
    </div>
  );
}
