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
  onSelect: () => void;
  onRelocate: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function UnplacedRackCard({
  rack,
  isSelected,
  onSelect,
  onRelocate,
  onDragStart,
  onDragEnd,
}: UnplacedRackCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={true}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`w-64 shrink-0 rounded-xl border bg-[#0d152a]/90 light:bg-surface-1 p-3.5 flex flex-col justify-between gap-2.5 transition-colors duration-150 cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-cyan ${
        isSelected
          ? 'border-cyan bg-cyan/10'
          : 'border-border/40 hover:border-cyan/50'
      }`}
    >
      <div className="flex items-center gap-2 border-b border-border/25 pb-2">
        <Server className="size-4 text-cyan-ice shrink-0" />
        <span className="font-mono text-xs font-bold text-foreground truncate flex-1">
          {rack.name}
        </span>
        <span className="shrink-0 rounded border border-cyan/30 bg-cyan/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-cyan-ice">
          Rack
        </span>
      </div>

      <div className="space-y-1 font-mono text-[10px] text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Capacity</span>
          <span className="font-semibold tabular-nums text-foreground">
            {rack.u_capacity}U
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>ID</span>
          <span className="truncate max-w-36 text-foreground/80">
            {rack.id}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/20">
        <span className="font-mono text-[9px] uppercase text-amber">
          Unplaced
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRelocate();
          }}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[10px] text-cyan-ice transition-colors hover:border-cyan/50 hover:bg-cyan/10 focus-visible:outline-2 focus-visible:outline-cyan"
        >
          <ArrowLeftRight className="size-3" />
          Place
        </button>
      </div>
    </div>
  );
}

interface UnplacedNodeCardProps {
  asset: AssetApiAsset;
  isSelected: boolean;
  onSelect: () => void;
  onPlace: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function UnplacedNodeCard({
  asset,
  isSelected,
  onSelect,
  onPlace,
  onDragStart,
  onDragEnd,
}: UnplacedNodeCardProps) {
  const isRetired = asset.lifecycle_state === 'RETIRED';

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={!isRetired}
      onDragStart={isRetired ? undefined : onDragStart}
      onDragEnd={isRetired ? undefined : onDragEnd}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`w-64 shrink-0 rounded-xl border bg-[#0d152a]/90 light:bg-surface-1 p-3.5 flex flex-col justify-between gap-2.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
        isRetired
          ? 'cursor-pointer opacity-60 border-border/30'
          : isSelected
            ? 'cursor-grab border-cyan bg-cyan/10'
            : 'cursor-grab active:cursor-grabbing border-border/40 hover:border-emerald-400/50'
      }`}
    >
      <div className="flex items-center gap-2 border-b border-border/25 pb-2">
        <Cpu
          className={`size-4 shrink-0 ${
            isRetired ? 'text-critical' : 'text-emerald-400'
          }`}
        />
        <span className="font-mono text-xs font-bold text-foreground truncate flex-1">
          {asset.name}
        </span>
        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
        >
          {asset.lifecycle_state}
        </span>
      </div>

      <div className="space-y-1 font-mono text-[10px] text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Model</span>
          <span className="truncate max-w-36 text-foreground">
            {asset.model_id || UNAVAILABLE_FIELD_TEXT}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Serial</span>
          <span className="truncate max-w-36 text-foreground">
            {asset.manufacturer_serial_number || UNAVAILABLE_FIELD_TEXT}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/20">
        <span className="font-mono text-[9px] uppercase text-muted-foreground">
          {asset.asset_type}
        </span>
        {!isRetired && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlace();
            }}
            className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[10px] text-emerald-400 transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <ArrowLeftRight className="size-3" />
            Place
          </button>
        )}
      </div>
    </div>
  );
}
