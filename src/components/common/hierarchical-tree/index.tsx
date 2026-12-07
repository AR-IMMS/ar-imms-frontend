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
  searchPlaceholder = 'Search...',
  containerClassName = 'relative h-full flex flex-col select-none',
  panelClassName = '',
  emptyStateText = 'No assets match filters',
  enableTopologyActions = false,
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

  // Clear selections when switching features (unmounting)
  useEffect(() => {
    return () => {
      resetSelection();
    };
  }, [resetSelection]);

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
          className={`panel p-4 space-y-4 h-full flex flex-col overflow-hidden animate-pulse ${panelClassName}`}
        >
          <div className="h-9 rounded-md bg-white/5 light:bg-black/5 border border-border/20 shrink-0" />
          <div className="h-4 w-24 bg-white/5 light:bg-black/5 rounded" />
          <div className="flex-1 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-7 bg-white/5 light:bg-black/5 rounded w-full"
              />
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
        className={`panel p-4 space-y-3 h-full flex flex-col overflow-hidden transition-all duration-300 ${panelClassName} ${
          isTopologyTreeCollapsed
            ? 'w-0 p-0 border-none opacity-0 pointer-events-none scale-95 -translate-x-4'
            : 'opacity-100 scale-100 translate-x-0'
        }`}
      >
        {/* Data Center header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex min-w-0 items-center gap-2">
            <Building2 className="size-3.5 shrink-0 text-cyan-ice" />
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
              className="shrink-0 rounded border border-border bg-surface-1 p-1 text-muted-foreground transition-colors duration-150 hover:border-cyan/30 hover:text-cyan-ice focus-visible:outline-2 focus-visible:outline-cyan"
            >
              <Plus className="size-3.5" />
            </button>
          )}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-2 h-9 rounded-md bg-surface-1 border border-border shrink-0 focus-within:border-cyan/40">
          <Search className="size-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search topology"
            className="flex-1 bg-transparent outline-none text-xs font-mono placeholder:text-muted-foreground/60"
          />
        </div>

        {/* Tree List */}
        <div className="pb-5 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar space-y-1 font-mono text-xs pr-1">
          {sitesQuery.isError ? (
            <div className="space-y-2 py-6 text-center text-[11px] text-muted-foreground">
              <p>Could not load sites.</p>
              <button
                type="button"
                onClick={() => sitesQuery.refetch()}
                className="rounded border border-border px-2 py-1 hover:border-cyan/40 hover:text-cyan-ice"
              >
                Retry
              </button>
            </div>
          ) : sites.length === 0 ? (
            <div className="space-y-2 py-8 text-center text-[11px] text-muted-foreground/70">
              <p>{enableTopologyActions ? 'No sites yet' : emptyStateText}</p>
              {enableTopologyActions && (
                <button
                  type="button"
                  onClick={() =>
                    setSiteModalState({ isOpen: true, mode: 'create' })
                  }
                  className="rounded border border-cyan/30 px-2 py-1 text-cyan-ice transition-colors hover:bg-cyan/10"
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

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={toggleTopologyTree}
        className={`absolute top-1/2 -translate-y-1/2 z-30 flex items-center justify-center size-6 rounded-full bg-accent border border-accent-foreground/30 text-accent-foreground hover:border-cyan-400 hover:bg-cyan/30 transition duration-200 cursor-pointer ${
          isTopologyTreeCollapsed ? '' : '-right-3'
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
          <ChevronRight className="size-3.5" />
        ) : (
          <ChevronLeft className="size-3.5" />
        )}
      </button>

      {/* Micro-trigger zone when collapsed */}
      {isTopologyTreeCollapsed && (
        <div
          onClick={() => setTopologyTreeCollapsed(false)}
          className="absolute inset-y-0 right-0 w-4 cursor-pointer"
        />
      )}
    </div>
  );
}
