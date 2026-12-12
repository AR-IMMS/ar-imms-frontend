'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Plus, Search, X } from 'lucide-react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useUiConfigStore } from '@/stores/ui-config-store';
import {
  useDefaultDataCenterQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import { useRackListQuery } from '@/hooks/asset/use-asset-queries';
import type { AssetApiRack } from '@/types/assets';
import { HierarchicalTreeProps } from './types';
import { SiteItem } from './SiteItem';
import { NodeSearchResults } from './NodeSearchResults';
import { ArchivedSearchResults } from './ArchivedSearchResults';
import { TreeCollapseToggle } from './TreeCollapseToggle';
import { useTopologyNodeSearch } from './useTopologyNodeSearch';
import { useArchivedTopologySearch } from './useArchivedTopologySearch';

export default function HierarchicalTree({
  maxLevel = 'node',
  selectionMode = 'topology',
  nodeSearchScope = 'all',
  enableNodeSearch = true,
  includeArchivedInSearch = false,
  searchPlaceholder = 'Search…',
  containerClassName = 'relative h-full flex flex-col select-none',
  panelClassName = '',
  emptyStateText = 'No assets match filters',
  enableTopologyActions = false,
  hideCollapseButton = false,
  resetOnUnmount = true,
}: HierarchicalTreeProps) {
  const {
    isTopologyTreeCollapsed,
    toggleTopologyTree,
    setTopologyTreeCollapsed,
  } = useUiConfigStore();

  const resetSelection = useAssetStore((s) => s.resetSelection);
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const dataCenterQuery = useDefaultDataCenterQuery();
  const dataCenter = dataCenterQuery.data?.data;
  const sitesQuery = useSitesQuery(
    dataCenter?.id ?? '',
    undefined,
    !!dataCenter
  );
  const racksQuery = useRackListQuery();

  const [search, setSearch] = useState('');
  const [openNodes, setOpenNodes] = useState<Record<string, boolean>>({});
  const query = search.trim().toLowerCase();

  // Clear selections when switching features (unmounting), unless managed by host route
  useEffect(() => {
    if (!resetOnUnmount) return;
    return () => {
      resetSelection();
    };
  }, [resetOnUnmount, resetSelection]);

  const handleToggle = useCallback((key: string, currentlyOpen: boolean) => {
    setOpenNodes((prev) => ({ ...prev, [key]: !currentlyOpen }));
  }, []);

  const sites = useMemo(() => sitesQuery.data?.data ?? [], [sitesQuery.data]);
  const activeRacks = useMemo(
    () => racksQuery.data?.data ?? [],
    [racksQuery.data]
  );

  const { racksByRoom, racksById } = useMemo(() => {
    const byRoom = new Map<string, AssetApiRack[]>();
    const byId = new Map<string, AssetApiRack>();
    for (const rack of activeRacks) {
      byId.set(rack.id, rack);
      const roomId = rack.current_location?.room_id;
      if (!roomId) continue;
      const list = byRoom.get(roomId);
      if (list) list.push(rack);
      else byRoom.set(roomId, [rack]);
    }
    return { racksByRoom: byRoom, racksById: byId };
  }, [activeRacks]);

  const nodeSearch = useTopologyNodeSearch({
    search,
    enableNodeSearch,
    nodeSearchScope,
    selectionMode,
    racksById,
  });

  const archivedSearch = useArchivedTopologySearch({
    debouncedQuery: nodeSearch.debouncedQuery,
    enabled: Boolean(
      includeArchivedInSearch && nodeSearch.debouncedQuery.length > 0
    ),
    sites,
    activeRacks,
  });

  const isLoading = dataCenterQuery.isLoading || sitesQuery.isLoading;
  const selectedNodeId = selectedAssetId ?? selectedNodeCode;

  if (isLoading) {
    return (
      <div className={containerClassName}>
        <div
          className={`flex h-full flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface-1 p-3 animate-pulse ${panelClassName}`}
        >
          <div className="h-9 shrink-0 rounded-md border border-border bg-surface-2" />
          <div className="h-4 w-28 rounded bg-surface-2" />
          <div className="flex-1 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-full rounded-md bg-surface-2" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <div
        className={`flex h-full flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface-1 p-3 transition-[opacity,transform] duration-200 ${panelClassName} ${
          !hideCollapseButton && isTopologyTreeCollapsed
            ? 'pointer-events-none w-0 -translate-x-4 scale-95 border-none p-0 opacity-0'
            : 'translate-x-0 scale-100 opacity-100'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Building2
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span
              className="truncate text-xs font-semibold text-foreground"
              title={dataCenter?.name}
            >
              {dataCenter?.name ?? 'Data Center'}
            </span>
          </div>
          {enableTopologyActions && (
            <button
              type="button"
              onClick={() =>
                setSiteModalState({ isOpen: true, mode: 'create' })
              }
              aria-label="New site"
              title="New site"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex h-9 shrink-0 items-center gap-2 rounded-md border border-border bg-surface-2 px-2.5 focus-within:ring-2 focus-within:ring-ring">
          <Search
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search topology"
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto pb-4 pr-1 text-xs custom-scrollbar">
          {nodeSearch.isSearching && (
            <NodeSearchResults
              nodes={nodeSearch.nodes}
              hasMore={nodeSearch.hasMore}
              isLoading={nodeSearch.isLoading}
              isError={nodeSearch.isError}
              selectedNodeId={selectedNodeId}
              racksById={racksById}
              onSelectNode={(asset) =>
                void nodeSearch.selectSearchedNode(asset)
              }
              onRetry={() => void nodeSearch.refetch()}
            />
          )}

          {includeArchivedInSearch && nodeSearch.debouncedQuery.length > 0 && (
            <ArchivedSearchResults
              racks={archivedSearch.racks}
              retiredRooms={archivedSearch.retiredRooms}
              isLoading={archivedSearch.isLoading}
              isError={archivedSearch.isError}
              selectedRoomId={selectedRoomId}
              selectedRackId={selectedRackId}
              selectedNodeId={selectedNodeId}
              onSelectRack={archivedSearch.selectArchivedRack}
              onSelectRoom={archivedSearch.selectRetiredRoom}
              onRetry={archivedSearch.refetch}
            />
          )}

          {sitesQuery.isError ? (
            <div className="space-y-2 py-6 text-center text-xs text-muted-foreground">
              <p>Could not load sites.</p>
              <button
                type="button"
                onClick={() => sitesQuery.refetch()}
                className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Retry
              </button>
            </div>
          ) : sites.length === 0 ? (
            <div className="space-y-2 py-8 text-center text-xs text-muted-foreground">
              <p>{enableTopologyActions ? 'No sites yet' : emptyStateText}</p>
              {enableTopologyActions && (
                <button
                  type="button"
                  onClick={() =>
                    setSiteModalState({ isOpen: true, mode: 'create' })
                  }
                  className="rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Create first site
                </button>
              )}
            </div>
          ) : (
            sites.map((site) => (
              <SiteItem
                key={site.id}
                site={site}
                maxLevel={maxLevel}
                selectionMode={selectionMode}
                query={query}
                racksByRoom={racksByRoom}
                matchedNodeRackIds={nodeSearch.matchedNodeRackIds}
                matchedNodesByRack={nodeSearch.matchedNodesByRack}
                openNodes={openNodes}
                onToggle={handleToggle}
                enableTopologyActions={enableTopologyActions}
              />
            ))
          )}
        </div>
      </div>

      {!hideCollapseButton && (
        <TreeCollapseToggle
          isCollapsed={isTopologyTreeCollapsed}
          onToggle={toggleTopologyTree}
          onExpand={() => setTopologyTreeCollapsed(false)}
        />
      )}
    </div>
  );
}
