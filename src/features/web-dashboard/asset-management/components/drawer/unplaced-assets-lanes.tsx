'use client';

import { Cpu, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import type { DrawerFilterTab } from '../../lib/constant';
import { UnplacedNodeCard, UnplacedRackCard } from './unmapped-drawer-cards';

interface UnplacedAssetsLanesProps {
  activeTab: DrawerFilterTab;
  unplacedRacks: AssetApiRack[];
  visibleNodes: AssetApiAsset[];
  isRacksLoading: boolean;
  isNodesLoading: boolean;
  selectedRackId: string | null;
  selectedNodeId: string | null;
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
}

export function UnplacedAssetsLanes({
  activeTab,
  unplacedRacks,
  visibleNodes,
  isRacksLoading,
  isNodesLoading,
  selectedRackId,
  selectedNodeId,
  onDragStart,
  onDragEnd,
  onSelectRack,
  onRelocateRack,
  onSelectNode,
  onPlaceNode,
}: UnplacedAssetsLanesProps) {
  const showRacksLane = activeTab === 'all' || activeTab === 'racks';
  const showNodesLane = activeTab === 'all' || activeTab === 'nodes';

  return (
    <div
      className={`h-53 bg-background/50 light:bg-muted px-5 py-3 grid gap-4 ${
        activeTab === 'all'
          ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.35fr)]'
          : 'grid-cols-1'
      }`}
    >
      {showRacksLane && (
        <section
          aria-label="Unplaced Racks"
          className="min-w-0 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-ice">
              <Server className="size-3" />
              UNPLACED RACKS ({unplacedRacks.length})
            </span>
            <span>Drag onto floor grid</span>
          </div>
          <div className="flex-1 overflow-x-auto overflow-y-hidden flex items-center gap-3 custom-scrollbar-h pb-1">
            {isRacksLoading ? (
              <div className="h-32 w-64 shrink-0 rounded-xl bg-white/5 light:bg-black/5 animate-pulse" />
            ) : unplacedRacks.length === 0 ? (
              <p className="text-xs font-mono text-muted-foreground/60">
                All racks are placed on rooms. Drag a rack here to unplace it.
              </p>
            ) : (
              unplacedRacks.map((rack) => (
                <UnplacedRackCard
                  key={rack.id}
                  rack={rack}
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

      {activeTab === 'all' && (
        <div className="hidden lg:block bg-border/40 h-full" />
      )}

      {showNodesLane && (
        <section
          aria-label="Unplaced Nodes"
          className="min-w-0 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
              <Cpu className="size-3" />
              UNPLACED NODES ({visibleNodes.length})
            </span>
            <span>Drag onto a Rack card</span>
          </div>
          <div className="flex-1 overflow-x-auto overflow-y-hidden flex items-center gap-3 custom-scrollbar-h pb-1">
            {isNodesLoading ? (
              <div className="h-32 w-64 shrink-0 rounded-xl bg-white/5 light:bg-black/5 animate-pulse" />
            ) : visibleNodes.length === 0 ? (
              <p className="text-xs font-mono text-muted-foreground/60">
                No unplaced nodes. Register a node or drag one from a rack to
                unmap.
              </p>
            ) : (
              visibleNodes.map((asset) => (
                <UnplacedNodeCard
                  key={asset.id}
                  asset={asset}
                  isSelected={selectedNodeId === asset.id}
                  onDragStart={(e) => onDragStart(e, 'node', asset.id)}
                  onDragEnd={onDragEnd}
                  onSelect={() => onSelectNode(asset.id)}
                  onPlace={() => onPlaceNode(asset.id)}
                />
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
