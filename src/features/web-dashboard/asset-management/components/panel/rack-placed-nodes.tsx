'use client';

import { Cpu } from 'lucide-react';
import type { AssetApiAsset } from '@/types/assets';
import { ASSET_LIFECYCLE_COLOR, ASSET_LIFECYCLE_DOT } from '../../lib/constant';
import { DetailSection } from './detail-section';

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
    <DetailSection
      title="Placed nodes"
      icon={<Cpu className="size-3.5 text-entity-node" />}
      count={nodes.length}
    >
      {isLoading ? (
        <div className="space-y-1.5 p-3.5" aria-busy="true">
          <div className="h-10 animate-pulse rounded-md bg-surface-2" />
          <div className="h-10 animate-pulse rounded-md bg-surface-2" />
        </div>
      ) : nodes.length === 0 ? (
        <div className="p-4 text-center text-xs text-muted-foreground">
          No nodes mounted in this rack yet.
        </div>
      ) : (
        <ul className="custom-scrollbar max-h-60 divide-y divide-border overflow-y-auto">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => onSelectNode(node.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`size-2 shrink-0 rounded-full ${ASSET_LIFECYCLE_DOT[node.lifecycle_state]}`}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-foreground">
                    {node.name}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    U{node.current_placement?.u_position ?? '–'}
                  </span>
                  {/* <span
                    className={`rounded border px-1.5 py-0.5 text-xs font-medium ${ASSET_LIFECYCLE_COLOR[node.lifecycle_state]}`}
                  >
                    {node.lifecycle_state}
                  </span> */}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </DetailSection>
  );
}
