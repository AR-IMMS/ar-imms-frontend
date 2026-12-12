'use client';

import { useMemo } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { ChevronDown, ChevronRight, Server } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import type { AssetApiAsset } from '@/types/assets';
import { NodeItem } from './NodeItem';
import { NodeLeaf, RackGroup } from './types';

interface RackItemProps {
  rack: RackGroup;
  siteId: string;
  roomId: string;
  maxLevel: 'rack' | 'node';
  query: string;
  parentMatches: boolean;
  matchedNodes?: AssetApiAsset[];
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
}

const ACTIVE_ROW =
  'border-primary/30 bg-primary/10 font-semibold text-foreground';
const IDLE_ROW =
  'border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground';

export function RackItem({
  rack,
  siteId,
  roomId,
  maxLevel,
  query,
  parentMatches,
  matchedNodes,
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
  const hasMatchedNodes = Boolean(matchedNodes && matchedNodes.length > 0);
  const rackMatches =
    Boolean(query) && rack.displayName.toLowerCase().includes(query);
  const useMatchedNodesOnly =
    Boolean(query) && hasMatchedNodes && !parentMatches && !rackMatches;
  const rackOpen =
    isExpandable &&
    (openNodes[rack.id] ??
      (selectedRackId === rack.id || (Boolean(query) && hasMatchedNodes)));

  const nodesQuery = useAssetListQuery(
    { rack_id: rack.id, page_size: 100 },
    isExpandable && rackOpen && !useMatchedNodesOnly
  );
  const nodes = useMemo<NodeLeaf[]>(() => {
    const source = useMatchedNodesOnly
      ? (matchedNodes ?? [])
      : (nodesQuery.data?.data ?? []);
    return source.map((asset) => ({
      id: asset.id,
      displayName: asset.name,
    }));
  }, [useMatchedNodesOnly, matchedNodes, nodesQuery.data]);
  const isLoadingNodes = !useMatchedNodesOnly && nodesQuery.isLoading;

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
        className={`flex min-h-8 w-full min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isActive ? ACTIVE_ROW : IDLE_ROW
        }`}
      >
        <Server
          className="size-3.5 shrink-0 text-entity-rack"
          aria-hidden="true"
        />
        <span className="flex-1 truncate">{rack.displayName}</span>
      </button>
    );
  }

  return (
    <div className="w-full">
      <div className="flex w-full min-w-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => onToggle(rack.id, rackOpen)}
          aria-expanded={rackOpen}
          aria-label={`${rackOpen ? 'Collapse' : 'Expand'} ${rack.displayName}`}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {rackOpen ? (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleRackClick}
          className={`flex min-h-8 flex-1 min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isActive ? ACTIVE_ROW : IDLE_ROW
          }`}
        >
          <Server
            className="size-3.5 shrink-0 text-entity-rack"
            aria-hidden="true"
          />
          <span className="flex-1 truncate">{rack.displayName}</span>
        </button>
      </div>

      {rackOpen && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2.5">
          {isLoadingNodes && (
            <div className="h-7 rounded-md bg-surface-2 animate-pulse" />
          )}
          {!isLoadingNodes && nodes.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">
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
