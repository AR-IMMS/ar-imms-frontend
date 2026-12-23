'use client';

import { Cpu, Server } from 'lucide-react';
import type { RoomMapRack } from '@/types/asset-topology';
import type { AssetApiAsset } from '@/types/assets';
import { ASSET_LIFECYCLE_TEXT } from '../../lib/constant';
import { formatCellLabel } from '../../lib/utils/room-grid';

export function AttachedRacksList({
  racks,
}: {
  racks: readonly RoomMapRack[];
}) {
  if (racks.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Mounted racks to unplace ({racks.length})
      </div>
      <ul className="custom-scrollbar max-h-40 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-surface-1 text-xs">
        {racks.map((rack) => (
          <li
            key={rack.rack_id}
            className="flex items-center justify-between gap-3 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
              <Server
                className="size-3.5 shrink-0 text-entity-rack"
                aria-hidden="true"
              />
              <span className="truncate">{rack.name}</span>
            </span>
            <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
              {formatCellLabel(rack.column, rack.row)} · {rack.u_capacity}U
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AttachedNodesList({
  nodes,
}: {
  nodes: readonly AssetApiAsset[];
}) {
  if (nodes.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Mounted nodes to unmap ({nodes.length})
      </div>
      <ul className="custom-scrollbar max-h-40 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-surface-1 text-xs">
        {nodes.map((node) => {
          const uPos = node.current_placement?.u_position;
          return (
            <li
              key={node.id}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                <Cpu
                  className="size-3.5 shrink-0 text-entity-node"
                  aria-hidden="true"
                />
                <span className="truncate">{node.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                <span className="text-muted-foreground">
                  {typeof uPos === 'number' ? `U${uPos}` : 'U--'}
                </span>
                <span className={ASSET_LIFECYCLE_TEXT[node.lifecycle_state]}>
                  {node.lifecycle_state}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
