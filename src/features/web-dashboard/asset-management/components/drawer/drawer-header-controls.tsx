'use client';

import { Archive } from 'lucide-react';
import {
  DRAWER_FILTER_TABS,
  RETIRED_DRAWER_FILTER_TABS,
  type DrawerFilterTab,
  type RetiredDrawerFilterTab,
} from '../../lib/constant';

interface DrawerHeaderControlsProps {
  activeTab: DrawerFilterTab;
  retiredFilter: RetiredDrawerFilterTab;
  showRetired: boolean;
  unplacedRacksCount: number;
  unplacedNodesCount: number;
  retiredRoomsCount: number;
  retiredRacksCount: number;
  retiredNodesCount: number;
  onChangeTab: (_tab: DrawerFilterTab) => void;
  onChangeRetiredFilter: (_tab: RetiredDrawerFilterTab) => void;
  onToggleShowRetired: () => void;
}

export function DrawerHeaderControls({
  activeTab,
  retiredFilter,
  showRetired,
  unplacedRacksCount,
  unplacedNodesCount,
  retiredRoomsCount,
  retiredRacksCount,
  retiredNodesCount,
  onChangeTab,
  onChangeRetiredFilter,
  onToggleShowRetired,
}: DrawerHeaderControlsProps) {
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
                className={`cursor-pointer truncate rounded px-1 py-1 text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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
                  : `Nodes (${unplacedNodesCount})`;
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
        <span className="font-mono text-[11px]">
          {showRetired ? 'Back to unmapped' : ''}
        </span>
      </button>
    </div>
  );
}
