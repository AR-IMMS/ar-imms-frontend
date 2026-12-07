'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react';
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

export default function HierarchicalTree({
  maxLevel = 'node',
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

  const racksByRoom = useMemo(() => {
    const map = new Map<string, AssetApiRack[]>();
    for (const rack of racksQuery.data?.data ?? []) {
      const roomId = rack.current_location?.room_id;
      if (!roomId) continue;
      const list = map.get(roomId);
      if (list) list.push(rack);
      else map.set(roomId, [rack]);
    }
    return map;
  }, [racksQuery.data]);

  const isLoading = dataCenterQuery.isLoading || sitesQuery.isLoading;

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
      {/* Sidebar Panel */}
      <div
        className={`flex h-full flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface-1 p-3 transition-[opacity,transform] duration-200 ${panelClassName} ${
          !hideCollapseButton && isTopologyTreeCollapsed
            ? 'pointer-events-none w-0 -translate-x-4 scale-95 border-none p-0 opacity-0'
            : 'translate-x-0 scale-100 opacity-100'
        }`}
      >
        {/* Data Center header */}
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

        {/* Search */}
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
        </div>

        {/* Tree List */}
        <div className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto pb-4 pr-1 text-xs custom-scrollbar">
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
                query={query}
                racksByRoom={racksByRoom}
                openNodes={openNodes}
                onToggle={handleToggle}
                enableTopologyActions={enableTopologyActions}
              />
            ))
          )}
        </div>
      </div>

      {!hideCollapseButton && (
        <>
          <button
            type="button"
            onClick={toggleTopologyTree}
            className={`absolute top-1/2 z-30 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-1 text-foreground shadow-sm transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isTopologyTreeCollapsed ? '' : '-right-3.5'
            }`}
            title={
              isTopologyTreeCollapsed
                ? 'Expand Tree Sidebar'
                : 'Collapse Tree Sidebar'
            }
            aria-label={
              isTopologyTreeCollapsed
                ? 'Expand tree sidebar'
                : 'Collapse tree sidebar'
            }
          >
            {isTopologyTreeCollapsed ? (
              <ChevronRight className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            )}
          </button>

          {isTopologyTreeCollapsed && (
            <button
              type="button"
              aria-label="Expand tree sidebar"
              onClick={() => setTopologyTreeCollapsed(false)}
              className="absolute inset-y-0 right-0 w-4 cursor-pointer"
            />
          )}
        </>
      )}
    </div>
  );
}
