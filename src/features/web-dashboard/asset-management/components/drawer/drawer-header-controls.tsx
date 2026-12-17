'use client';

import { Archive } from 'lucide-react';
import type { AssetApiType } from '@/types/assets';
import {
  ASSET_TYPES,
  DRAWER_FILTER_TABS,
  RETIRED_DRAWER_FILTER_TABS,
  type DrawerFilterTab,
  type RetiredDrawerFilterTab,
} from '../../lib/constant';

export type DrawerAgentFilter = 'ALL' | 'WITH_AGENT' | 'WITHOUT_AGENT';

interface DrawerHeaderControlsProps {
  activeTab: DrawerFilterTab;
  retiredFilter: RetiredDrawerFilterTab;
  showRetired: boolean;
  assetTypeFilter: AssetApiType | 'ALL';
  agentFilter: DrawerAgentFilter;
  unplacedRacksCount: number;
  unplacedNodesCount: number;
  retiredRoomsCount: number;
  retiredRacksCount: number;
  retiredNodesCount: number;
  onChangeTab: (_tab: DrawerFilterTab) => void;
  onChangeRetiredFilter: (_tab: RetiredDrawerFilterTab) => void;
  onChangeAssetTypeFilter: (_type: AssetApiType | 'ALL') => void;
  onChangeAgentFilter: (_filter: DrawerAgentFilter) => void;
  onToggleShowRetired: () => void;
}

export function DrawerHeaderControls({
  activeTab,
  retiredFilter,
  showRetired,
  assetTypeFilter,
  agentFilter,
  unplacedRacksCount,
  unplacedNodesCount,
  retiredRoomsCount,
  retiredRacksCount,
  retiredNodesCount,
  onChangeTab,
  onChangeRetiredFilter,
  onChangeAssetTypeFilter,
  onChangeAgentFilter,
  onToggleShowRetired,
}: DrawerHeaderControlsProps) {
  const showAssetFilters =
    (!showRetired && activeTab !== 'racks') ||
    (showRetired && (retiredFilter === 'all' || retiredFilter === 'nodes'));

  return (
    <div className="shrink-0 space-y-2 border-b border-border p-3">
      {showRetired ? (
        <div
          role="tablist"
          aria-label="Filter retired assets"
          className="grid grid-cols-4 gap-0.5 rounded-md border border-border bg-surface-2 p-0.5"
        >
          {RETIRED_DRAWER_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'rooms'
                  ? `Rooms (${retiredRoomsCount})`
                  : tab === 'racks'
                    ? `Racks (${retiredRacksCount})`
                    : `Nodes (${retiredNodesCount})`;
            const isSelected = retiredFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeRetiredFilter(tab)}
                className={`cursor-pointer truncate rounded px-1 py-1 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'bg-critical/15 text-critical shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : (
        <div
          role="tablist"
          aria-label="Filter unmapped assets"
          className="flex items-center rounded-md border border-border bg-surface-2 p-0.5"
        >
          {DRAWER_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'racks'
                  ? `Racks (${unplacedRacksCount})`
                  : `Assets (${unplacedNodesCount})`;
            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeTab(tab)}
                className={`flex-1 cursor-pointer rounded px-2 py-1 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'bg-surface-1 text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {showAssetFilters && (
        <div className="grid grid-cols-2 gap-1.5">
          <select
            aria-label="Filter by asset type"
            value={assetTypeFilter}
            onChange={(e) =>
              onChangeAssetTypeFilter(e.target.value as AssetApiType | 'ALL')
            }
            className="h-8 rounded-md border border-border bg-surface-1 px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All types</option>
            {ASSET_TYPES.map((typeOpt) => (
              <option key={typeOpt} value={typeOpt}>
                {typeOpt}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by Fleet agent binding"
            value={agentFilter}
            onChange={(e) =>
              onChangeAgentFilter(e.target.value as DrawerAgentFilter)
            }
            className="h-8 rounded-md border border-border bg-surface-1 px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All agents</option>
            <option value="WITH_AGENT">Agent bound</option>
            <option value="WITHOUT_AGENT">No agent</option>
          </select>
        </div>
      )}

      <button
        type="button"
        aria-pressed={showRetired}
        onClick={onToggleShowRetired}
        className={`flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          showRetired
            ? 'border-critical/40 bg-critical/10 text-critical'
            : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Archive className="size-3.5" aria-hidden="true" />
          <span>{showRetired ? 'Showing retired only' : 'Show retired'}</span>
        </span>
      </button>
    </div>
  );
}
