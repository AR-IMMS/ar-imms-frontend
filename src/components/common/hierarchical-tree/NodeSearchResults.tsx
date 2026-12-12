'use client';

import { Cpu } from 'lucide-react';
import { ASSET_LIFECYCLE_COLOR } from '@/features/web-dashboard/asset-management/lib/constant';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';

interface NodeSearchResultsProps {
  nodes: AssetApiAsset[];
  hasMore: boolean;
  isLoading: boolean;
  isError: boolean;
  selectedNodeId: string | null;
  racksById: Map<string, AssetApiRack>;
  onSelectNode: (_asset: AssetApiAsset) => void;
  onRetry: () => void;
}

/**
 * Compact Blueprint CAD search results list for Nodes matched via the BE Asset API.
 */
export function NodeSearchResults({
  nodes,
  hasMore,
  isLoading,
  isError,
  selectedNodeId,
  racksById,
  onSelectNode,
  onRetry,
}: NodeSearchResultsProps) {
  if (!isLoading && !isError && nodes.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Matching nodes"
      className="mb-2 border-b border-border pb-2"
    >
      <div className="mb-1.5 flex items-center justify-between px-2">
        <span className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Nodes
        </span>
        {!isLoading && !isError && (
          <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-muted-foreground">
            {nodes.length}
            {hasMore ? '+' : ''}
          </span>
        )}
      </div>

      {isLoading && (
        <div className="space-y-1.5 px-1" aria-busy="true">
          <div className="h-11 animate-pulse rounded-md bg-surface-2" />
          <div className="h-11 animate-pulse rounded-md bg-surface-2" />
        </div>
      )}

      {isError && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-2.5 py-2 text-xs text-muted-foreground">
          <span>Could not search nodes.</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && (
        <div className="space-y-0.5">
          {nodes.map((asset) => {
            const isActive = selectedNodeId === asset.id;
            const rackId = asset.current_placement?.rack_id;
            const rackName = rackId ? racksById.get(rackId)?.name : undefined;
            const placementLabel = asset.current_placement
              ? `${rackName ?? 'Rack'} · U${asset.current_placement.u_position}`
              : 'Unplaced';

            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectNode(asset)}
                className={`flex min-h-10 w-full cursor-pointer flex-col gap-0.5 rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? 'border-primary/30 bg-primary/10 text-foreground'
                    : 'border-transparent text-foreground hover:bg-surface-2'
                }`}
              >
                <div className="flex w-full min-w-0 items-center gap-2">
                  <Cpu
                    className="size-3.5 shrink-0 text-entity-node"
                    aria-hidden="true"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      isActive ? 'font-semibold' : 'font-medium'
                    }`}
                    title={asset.name}
                  >
                    {asset.name}
                  </span>
                  {asset.lifecycle_state !== 'ACTIVE' && (
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs leading-none font-medium ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
                    >
                      {asset.lifecycle_state}
                    </span>
                  )}
                </div>

                <div className="w-full truncate pl-5 font-mono text-xs tabular-nums text-muted-foreground">
                  {placementLabel}
                  {asset.manufacturer_serial_number
                    ? ` · S/N ${asset.manufacturer_serial_number}`
                    : ''}
                </div>
              </button>
            );
          })}

          {hasMore && (
            <p className="px-2 pt-1 text-xs text-muted-foreground">
              Showing first 50 nodes — refine search to narrow results.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
