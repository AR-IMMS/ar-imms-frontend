'use client';

import { useMemo } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { ChevronDown, ChevronRight, Server } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { NodeItem } from './NodeItem';
import { NodeLeaf, RackGroup } from './types';

interface RackItemProps {
  rack: RackGroup;
  siteId: string;
  roomId: string;
  maxLevel: 'rack' | 'node';
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
}

const ACTIVE_ROW =
  'bg-cyan/10 text-cyan border border-cyan/30 font-semibold light:bg-primary/30 hover:light:bg-primary/40';
const IDLE_ROW =
  'text-foreground/70 hover:bg-white/3 hover:light:bg-primary/15 hover:text-foreground border border-transparent';

export function RackItem({
  rack,
  siteId,
  roomId,
  maxLevel,
  openNodes,
  onToggle,
}: RackItemProps) {
  const router = useRouter();
  const pathname = usePathname();

  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const resetSelection = useAssetStore((s) => s.resetSelection);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);

  const isActive =
    selectedRackId === rack.id && !selectedAssetId && !selectedNodeCode;
  const isExpandable = maxLevel === 'node';
  const rackOpen =
    isExpandable && (openNodes[rack.id] ?? selectedRackId === rack.id);

  const nodesQuery = useAssetListQuery(
    { rack_id: rack.id, page_size: 100 },
    isExpandable && rackOpen
  );
  const nodes = useMemo<NodeLeaf[]>(
    () =>
      (nodesQuery.data?.data ?? []).map((asset) => ({
        id: asset.id,
        displayName: asset.name,
      })),
    [nodesQuery.data]
  );

  const handleRackClick = () => {
    if (isActive) {
      resetSelection();
      if (pathname.startsWith('/monitoring')) {
        router.push(`/monitoring`);
      }
      return;
    }

    setSelectedRoomId(roomId, siteId);
    setSelectedNodeCode(null);
    setSelectedAssetId(null);
    setSelectedRackId(rack.id);
    if (pathname.startsWith('/assets')) {
      setIsUnmappedDrawerOpen(false);
      setActivePanelType('rack');
    } else if (pathname.startsWith('/monitoring')) {
      router.push(`/monitoring/${rack.id}`);
    }
  };

  if (!isExpandable) {
    return (
      <button
        type="button"
        onClick={handleRackClick}
        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left min-w-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
          isActive ? ACTIVE_ROW : IDLE_ROW
        }`}
      >
        <Server className="size-3.5 text-emerald-400 shrink-0" />
        <span className="truncate text-[11px] flex-1">{rack.displayName}</span>
      </button>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-center w-full min-w-0">
        <button
          type="button"
          onClick={() => onToggle(rack.id, rackOpen)}
          aria-expanded={rackOpen}
          aria-label={`${rackOpen ? 'Collapse' : 'Expand'} ${rack.displayName}`}
          className="p-1 text-muted-foreground hover:text-cyan-ice shrink-0"
        >
          {rackOpen ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
        </button>

        <button
          type="button"
          onClick={handleRackClick}
          className={`flex-1 text-left px-2 py-1 flex items-center gap-1.5 min-w-0 rounded transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
            isActive ? ACTIVE_ROW : IDLE_ROW
          }`}
        >
          <Server className="size-3.5 text-emerald-400 shrink-0" />
          <span className="truncate text-[11px] flex-1">
            {rack.displayName}
          </span>
        </button>
      </div>

      {rackOpen && (
        <div className="ml-4 border-l border-border/40 pl-2 space-y-0.5 mt-0.5">
          {nodesQuery.isLoading && (
            <div className="h-6 rounded bg-white/5 light:bg-black/5 animate-pulse" />
          )}
          {!nodesQuery.isLoading && nodes.length === 0 && (
            <p className="px-2 py-1 text-[10px] text-muted-foreground/60">
              No nodes placed
            </p>
          )}
          {nodes.map((node) => (
            <NodeItem key={node.id} node={node} rackId={rack.id} />
          ))}
        </div>
      )}
    </div>
  );
}
