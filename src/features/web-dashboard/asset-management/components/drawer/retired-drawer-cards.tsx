'use client';

import { Layers, Server } from 'lucide-react';
import type { RetiredRoomWithSite } from '@/hooks/asset/use-asset-topology-queries';
import type { AssetApiRack } from '@/types/assets';
import { formatRoomSize } from '../../lib/utils/room-format';

interface RetiredRoomCardProps {
  room: RetiredRoomWithSite;
  isSelected: boolean;
  canManageAssets: boolean;
  onSelect: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function RetiredRoomCard({
  room,
  isSelected,
  canManageAssets,
  onSelect,
  onDragStart,
  onDragEnd,
}: RetiredRoomCardProps) {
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
      className={`flex w-full flex-col gap-2 rounded-lg border bg-surface-2/60 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        canManageAssets
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer'
      } ${
        isSelected
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-critical/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Layers
            className="size-4 shrink-0 text-critical"
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-semibold text-foreground">
            {room.name}
          </span>
        </div>
        <span className="shrink-0 rounded border border-critical/30 bg-critical/10 px-1.5 py-0.5 text-xs font-medium text-critical">
          {room.status}
        </span>
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Site</span>
          <span className="truncate max-w-36 font-medium text-foreground">
            {room.siteName}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Dimensions</span>
          <span className="font-mono font-medium tabular-nums text-foreground">
            {formatRoomSize(room.width_mm, room.depth_mm)}
          </span>
        </div>
      </div>
    </div>
  );
}

interface RetiredRackCardProps {
  rack: AssetApiRack;
  isSelected: boolean;
  canManageAssets: boolean;
  onSelect: () => void;
  onDragStart: (_e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function RetiredRackCard({
  rack,
  isSelected,
  canManageAssets,
  onSelect,
  onDragStart,
  onDragEnd,
}: RetiredRackCardProps) {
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
      className={`flex w-full flex-col gap-2 rounded-lg border bg-surface-2/60 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        canManageAssets
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer'
      } ${
        isSelected
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-critical/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Server
            className="size-4 shrink-0 text-critical"
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-semibold text-foreground">
            {rack.name}
          </span>
        </div>
        <span className="shrink-0 rounded border border-critical/30 bg-critical/10 px-1.5 py-0.5 text-xs font-medium text-critical">
          RETIRED
        </span>
      </div>
      {/* <div className="space-y-1 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Capacity</span>
          <span className="font-mono font-medium tabular-nums text-foreground">
            {rack.u_capacity}U
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>ID</span>
          <span className="truncate max-w-36 font-mono text-foreground/80">
            {rack.id}
          </span>
        </div>
      </div> */}
    </div>
  );
}
