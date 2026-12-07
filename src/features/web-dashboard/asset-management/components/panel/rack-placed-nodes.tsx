'use client';

import type { AssetApiAsset } from '@/types/assets';
import { ASSET_LIFECYCLE_COLOR, ASSET_LIFECYCLE_DOT } from '../../lib/constant';

interface RackPlacedNodesProps {
  nodes: AssetApiAsset[];
  isLoading: boolean;
  onSelectNode: (_nodeId: string) => void;
}

export function RackPlacedNodes({
  nodes,
  isLoading,
  onSelectNode,
}: RackPlacedNodesProps) {
  return (
    <div className="space-y-2.5">
      <div className="label-mono text-[10px] text-muted-foreground light:font-bold border-b border-[#25304A]/60 pb-1">
        PLACED NODES ({nodes.length})
      </div>

      {isLoading ? (
        <div className="space-y-1.5" aria-busy="true">
          <div className="h-11 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-11 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
        </div>
      ) : nodes.length === 0 ? (
        <div className="panel light:bg-secondary p-4 text-center font-mono text-[11px] text-muted-foreground">
          No nodes mounted in this rack yet.
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-0.5">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => onSelectNode(node.id)}
                className="panel light:bg-primary flex w-full items-center justify-between gap-2 p-2.5 text-left font-mono text-xs transition-colors hover:border-cyan/50 hover:bg-cyan/5 focus-visible:outline-2 focus-visible:outline-cyan"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`size-2 shrink-0 rounded-full ${ASSET_LIFECYCLE_DOT[node.lifecycle_state]}`}
                  />
                  <span className="truncate font-semibold text-foreground light:text-background">
                    {node.name}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-[10px] tabular-nums text-cyan-ice">
                    U{node.current_placement?.u_position ?? '–'}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${ASSET_LIFECYCLE_COLOR[node.lifecycle_state]}`}
                  >
                    {node.lifecycle_state}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
