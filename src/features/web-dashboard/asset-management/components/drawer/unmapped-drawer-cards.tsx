'use client';

import { Cpu, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { ASSET_LIFECYCLE_TEXT } from '../../lib/constant';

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
  onRelocate: _onRelocate,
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
    </div>
  );
}

interface UnplacedNodeCardProps {
  asset: AssetApiAsset;
  isSelected: boolean;
  canManageAssets: boolean;
  allowRetiredDrag?: boolean;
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
  onSelect,
  onDragStart,
  onDragEnd,
}: UnplacedNodeCardProps) {
  const isRetired = asset.lifecycle_state === 'RETIRED';
  const hasAgent = Boolean(asset.agent_id);
  const canDrag = canManageAssets && (!isRetired || allowRetiredDrag);

  return (
    <div
      role="button"
      tabIndex={0}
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
      className={`flex w-full flex-col gap-2 rounded-lg border bg-surface-2/60 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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
        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-medium ${
            isRetired
              ? 'border-critical/30 bg-critical/10 text-critical'
              : hasAgent
                ? 'border-neon-green/30 bg-neon-green/10 text-neon-green'
                : 'border-border bg-surface-1 text-muted-foreground'
          }`}
        >
          {isRetired ? 'RETIRED' : hasAgent ? 'AGENT BOUND' : 'NO AGENT'}
        </span>
      </div>
    </div>
  );
}
