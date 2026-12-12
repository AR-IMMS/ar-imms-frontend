'use client';

import { Cpu, LoaderCircle, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import type { DrawerFilterTab } from '../../lib/constant';
import { UnplacedNodeCard, UnplacedRackCard } from './unmapped-drawer-cards';

interface UnplacedAssetsLanesProps {
  activeTab: DrawerFilterTab;
  canManageAssets: boolean;
  unplacedRacks: AssetApiRack[];
  visibleNodes: AssetApiAsset[];
  isRacksLoading: boolean;
  isNodesLoading: boolean;
  hasMoreNodes: boolean;
  isFetchingMoreNodes: boolean;
  selectedRackId: string | null;
  selectedNodeId: string | null;
  pendingNodeIds: ReadonlySet<string>;
  onDragStart: (
    _e: React.DragEvent,
    _type: 'rack' | 'node',
    _id: string
  ) => void;
  onDragEnd: () => void;
  onSelectRack: (_rackId: string) => void;
  onRelocateRack: (_rackId: string) => void;
  onSelectNode: (_nodeId: string) => void;
  onPlaceNode: (_nodeId: string) => void;
  onLoadMoreNodes: () => void;
}

export function UnplacedAssetsLanes({
  activeTab,
  canManageAssets,
  unplacedRacks,
  visibleNodes,
  isRacksLoading,
  isNodesLoading,
  hasMoreNodes,
  isFetchingMoreNodes,
  selectedRackId,
  selectedNodeId,
  pendingNodeIds,
  onDragStart,
  onDragEnd,
  onSelectRack,
  onRelocateRack,
  onSelectNode,
  onPlaceNode,
  onLoadMoreNodes,
}: UnplacedAssetsLanesProps) {
  const showRacksLane = activeTab === 'all' || activeTab === 'racks';
  const showNodesLane = activeTab === 'all' || activeTab === 'nodes';

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-3 custom-scrollbar">
      {showRacksLane && (
        <section aria-label="Archived Racks" className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Server
                className="size-3.5 text-entity-rack"
                aria-hidden="true"
              />
              <span>Archived racks</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ({unplacedRacks.length})
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {canManageAssets ? 'Drag to grid' : 'Read-only'}
            </span>
          </div>

          <div className="space-y-2">
            {isRacksLoading ? (
              <div className="h-20 w-full rounded-lg bg-surface-2 animate-pulse" />
            ) : unplacedRacks.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                All racks are placed on rooms.
              </p>
            ) : (
              unplacedRacks.map((rack) => (
                <UnplacedRackCard
                  key={rack.id}
                  rack={rack}
                  canManageAssets={canManageAssets}
                  isSelected={selectedRackId === rack.id}
                  onDragStart={(e) => onDragStart(e, 'rack', rack.id)}
                  onDragEnd={onDragEnd}
                  onSelect={() => onSelectRack(rack.id)}
                  onRelocate={() => onRelocateRack(rack.id)}
                />
              ))
            )}
          </div>
        </section>
      )}

      {showNodesLane && (
        <section aria-label="Archived Nodes" className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Cpu className="size-3.5 text-entity-node" aria-hidden="true" />
              <span>Archived nodes</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ({visibleNodes.length})
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {canManageAssets ? 'Drag to rack' : 'Read-only'}
            </span>
          </div>

          <div className="space-y-2">
            {isNodesLoading ? (
              <div className="h-20 w-full rounded-lg bg-surface-2 animate-pulse" />
            ) : visibleNodes.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                No unplaced nodes.
              </p>
            ) : (
              <>
                {visibleNodes.map((asset) => (
                  <UnplacedNodeCard
                    key={asset.id}
                    asset={asset}
                    canManageAssets={canManageAssets}
                    hasPendingOp={pendingNodeIds.has(asset.id)}
                    isSelected={selectedNodeId === asset.id}
                    onDragStart={(e) => onDragStart(e, 'node', asset.id)}
                    onDragEnd={onDragEnd}
                    onSelect={() => onSelectNode(asset.id)}
                    onPlace={() => onPlaceNode(asset.id)}
                  />
                ))}
                {hasMoreNodes && (
                  <button
                    type="button"
                    disabled={isFetchingMoreNodes}
                    onClick={onLoadMoreNodes}
                    className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border bg-surface-2/60 px-3 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    {isFetchingMoreNodes && (
                      <LoaderCircle
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isFetchingMoreNodes ? 'Loading…' : 'Load more'}
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
