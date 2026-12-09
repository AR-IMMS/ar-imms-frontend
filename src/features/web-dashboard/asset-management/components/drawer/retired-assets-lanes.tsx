'use client';

import { Cpu, Layers, LoaderCircle, Server } from 'lucide-react';
import type { RetiredRoomWithSite } from '@/hooks/asset/use-asset-topology-queries';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import type { RetiredDrawerFilterTab } from '../../lib/constant';
import { RetiredRackCard, RetiredRoomCard } from './retired-drawer-cards';
import { UnplacedNodeCard } from './unmapped-drawer-cards';

interface RetiredAssetsLanesProps {
  activeFilter: RetiredDrawerFilterTab;
  canManageAssets: boolean;
  retiredRooms: RetiredRoomWithSite[];
  retiredRacks: AssetApiRack[];
  retiredNodes: AssetApiAsset[];
  isRoomsLoading: boolean;
  isRacksLoading: boolean;
  isNodesLoading: boolean;
  hasMoreNodes: boolean;
  isFetchingMoreNodes: boolean;
  selectedRoomId: string | null;
  selectedRackId: string | null;
  selectedNodeId: string | null;
  pendingNodeIds: ReadonlySet<string>;
  onDragStartRoom: (_e: React.DragEvent, _room: RetiredRoomWithSite) => void;
  onDragStartRack: (_e: React.DragEvent, _rackId: string) => void;
  onDragStartNode: (_e: React.DragEvent, _assetId: string) => void;
  onDragEnd: () => void;
  onSelectRetiredRoom: (_room: RetiredRoomWithSite) => void;
  onSelectRack: (_rackId: string) => void;
  onSelectNode: (_nodeId: string) => void;
  onLoadMoreNodes: () => void;
}

export function RetiredAssetsLanes({
  activeFilter,
  canManageAssets,
  retiredRooms,
  retiredRacks,
  retiredNodes,
  isRoomsLoading,
  isRacksLoading,
  isNodesLoading,
  hasMoreNodes,
  isFetchingMoreNodes,
  selectedRoomId,
  selectedRackId,
  selectedNodeId,
  pendingNodeIds,
  onDragStartRoom,
  onDragStartRack,
  onDragStartNode,
  onDragEnd,
  onSelectRetiredRoom,
  onSelectRack,
  onSelectNode,
  onLoadMoreNodes,
}: RetiredAssetsLanesProps) {
  const showRooms = activeFilter === 'all' || activeFilter === 'rooms';
  const showRacks = activeFilter === 'all' || activeFilter === 'racks';
  const showNodes = activeFilter === 'all' || activeFilter === 'nodes';

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-3 custom-scrollbar">
      {showRooms && (
        <section aria-label="Retired Rooms" className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Layers className="size-3.5 text-critical" aria-hidden="true" />
              <span>Retired rooms</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ({retiredRooms.length})
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {canManageAssets ? 'Drag to canvas' : 'Read-only'}
            </span>
          </div>
          <div className="space-y-2">
            {isRoomsLoading ? (
              <div className="h-20 w-full rounded-lg bg-surface-2 animate-pulse" />
            ) : retiredRooms.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                No retired rooms.
              </p>
            ) : (
              retiredRooms.map((room) => (
                <RetiredRoomCard
                  key={room.id}
                  room={room}
                  canManageAssets={canManageAssets}
                  isSelected={selectedRoomId === room.id}
                  onDragStart={(e) => onDragStartRoom(e, room)}
                  onDragEnd={onDragEnd}
                  onSelect={() => onSelectRetiredRoom(room)}
                />
              ))
            )}
          </div>
        </section>
      )}

      {showRacks && (
        <section aria-label="Retired Racks" className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Server className="size-3.5 text-critical" aria-hidden="true" />
              <span>Retired racks</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ({retiredRacks.length})
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {canManageAssets ? 'Drag to grid' : 'Read-only'}
            </span>
          </div>
          <div className="space-y-2">
            {isRacksLoading ? (
              <div className="h-20 w-full rounded-lg bg-surface-2 animate-pulse" />
            ) : retiredRacks.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                No retired racks.
              </p>
            ) : (
              retiredRacks.map((rack) => (
                <RetiredRackCard
                  key={rack.id}
                  rack={rack}
                  canManageAssets={canManageAssets}
                  isSelected={selectedRackId === rack.id}
                  onDragStart={(e) => onDragStartRack(e, rack.id)}
                  onDragEnd={onDragEnd}
                  onSelect={() => onSelectRack(rack.id)}
                />
              ))
            )}
          </div>
        </section>
      )}

      {showNodes && (
        <section aria-label="Retired Nodes" className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Cpu className="size-3.5 text-critical" aria-hidden="true" />
              <span>Retired nodes</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ({retiredNodes.length})
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {canManageAssets ? 'Drag to rack' : 'Read-only'}
            </span>
          </div>
          <div className="space-y-2">
            {isNodesLoading ? (
              <div className="h-20 w-full rounded-lg bg-surface-2 animate-pulse" />
            ) : retiredNodes.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                No retired nodes.
              </p>
            ) : (
              <>
                {retiredNodes.map((asset) => (
                  <UnplacedNodeCard
                    key={asset.id}
                    asset={asset}
                    canManageAssets={canManageAssets}
                    allowRetiredDrag={true}
                    hasPendingOp={pendingNodeIds.has(asset.id)}
                    isSelected={selectedNodeId === asset.id}
                    onDragStart={(e) => onDragStartNode(e, asset.id)}
                    onDragEnd={onDragEnd}
                    onSelect={() => onSelectNode(asset.id)}
                    onPlace={() => undefined}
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
