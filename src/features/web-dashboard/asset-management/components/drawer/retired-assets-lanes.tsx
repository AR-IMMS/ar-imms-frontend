'use client';

import { Cpu, Layers, LoaderCircle } from 'lucide-react';
import type { Room } from '@/types/asset-topology';
import type { AssetApiAsset } from '@/types/assets';
import type { RetiredDrawerFilterTab } from '../../lib/constant';
import { formatRoomSize } from '../../lib/utils/room-format';
import { UnplacedNodeCard } from './unmapped-drawer-cards';

interface RetiredAssetsLanesProps {
  activeFilter: RetiredDrawerFilterTab;
  retiredRooms: Room[];
  retiredNodes: AssetApiAsset[];
  isNodesLoading: boolean;
  hasMoreNodes: boolean;
  isFetchingMoreNodes: boolean;
  selectedRoomId: string | null;
  selectedNodeId: string | null;
  onSelectRetiredRoom: (_room: Room) => void;
  onSelectNode: (_nodeId: string) => void;
  onLoadMoreNodes: () => void;
}

export function RetiredAssetsLanes({
  activeFilter,
  retiredRooms,
  retiredNodes,
  isNodesLoading,
  hasMoreNodes,
  isFetchingMoreNodes,
  selectedRoomId,
  selectedNodeId,
  onSelectRetiredRoom,
  onSelectNode,
  onLoadMoreNodes,
}: RetiredAssetsLanesProps) {
  const showRoomsLane = activeFilter === 'all' || activeFilter === 'rooms';
  const showNodesLane = activeFilter === 'all' || activeFilter === 'nodes';

  return (
    <div
      className={`h-53 bg-background/50 light:bg-muted px-5 py-3 grid gap-4 ${
        activeFilter === 'all'
          ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.35fr)]'
          : 'grid-cols-1'
      }`}
    >
      {showRoomsLane && (
        <section
          aria-label="Retired Rooms"
          className="min-w-0 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-critical">
              <Layers className="size-3" />
              RETIRED ROOMS ({retiredRooms.length})
            </span>
            <span>Read-only floor map</span>
          </div>
          <div className="flex-1 overflow-x-auto overflow-y-hidden flex items-center gap-3 custom-scrollbar-h pb-1">
            {retiredRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/50 bg-background/30 px-4 py-3 text-xs font-mono text-muted-foreground/75">
                No retired rooms available yet — waiting for backend
                retired-room list API.
              </div>
            ) : (
              retiredRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onSelectRetiredRoom(room)}
                  className={`w-64 shrink-0 rounded-xl border bg-[#0d152a]/90 light:bg-surface-1 p-3.5 text-left flex flex-col justify-between gap-2.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
                    selectedRoomId === room.id
                      ? 'border-cyan bg-cyan/10'
                      : 'border-border/40 hover:border-critical/50'
                  }`}
                >
                  <div className="flex items-center gap-2 border-b border-border/25 pb-2">
                    <Layers className="size-4 text-critical shrink-0" />
                    <span className="font-mono text-xs font-bold text-foreground truncate flex-1">
                      {room.name}
                    </span>
                    <span className="shrink-0 rounded border border-critical/30 bg-critical/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-critical">
                      {room.status}
                    </span>
                  </div>
                  <div className="space-y-1 font-mono text-[10px] text-muted-foreground">
                    <div className="flex items-center justify-between gap-2">
                      <span>Dimensions</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatRoomSize(room.width_mm, room.depth_mm)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>ID</span>
                      <span className="truncate max-w-36 text-foreground/80">
                        {room.id}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      )}

      {activeFilter === 'all' && (
        <div className="hidden lg:block bg-border/40 h-full" />
      )}

      {showNodesLane && (
        <section
          aria-label="Retired Nodes"
          className="min-w-0 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-critical">
              <Cpu className="size-3" />
              RETIRED NODES ({retiredNodes.length})
            </span>
            <span>Read-only history</span>
          </div>
          <div className="flex-1 overflow-x-auto overflow-y-hidden flex items-center gap-3 custom-scrollbar-h pb-1">
            {isNodesLoading ? (
              <div className="h-32 w-64 shrink-0 rounded-xl bg-white/5 light:bg-black/5 animate-pulse" />
            ) : retiredNodes.length === 0 ? (
              <p className="text-xs font-mono text-muted-foreground/60">
                No retired nodes.
              </p>
            ) : (
              <>
                {retiredNodes.map((asset) => (
                  <UnplacedNodeCard
                    key={asset.id}
                    asset={asset}
                    canManageAssets={false}
                    isSelected={selectedNodeId === asset.id}
                    onDragStart={() => undefined}
                    onDragEnd={() => undefined}
                    onSelect={() => onSelectNode(asset.id)}
                    onPlace={() => undefined}
                  />
                ))}
                {hasMoreNodes && (
                  <button
                    type="button"
                    disabled={isFetchingMoreNodes}
                    onClick={onLoadMoreNodes}
                    className="h-32 w-40 shrink-0 rounded-xl border border-dashed border-cyan/35 bg-surface-1/60 px-3 flex flex-col items-center justify-center gap-2 font-mono text-xs text-cyan-ice hover:bg-cyan/10 transition disabled:opacity-40"
                  >
                    {isFetchingMoreNodes && (
                      <LoaderCircle className="size-4 animate-spin" />
                    )}
                    <span>
                      {isFetchingMoreNodes ? 'Loading...' : 'Load more'}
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
