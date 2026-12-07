'use client';

import { Plus } from 'lucide-react';
import { DRAWER_FILTER_TABS, type DrawerFilterTab } from '../../lib/constant';

interface DrawerHeaderControlsProps {
  isOpen: boolean;
  canManageAssets: boolean;
  activeTab: DrawerFilterTab;
  unplacedRacksCount: number;
  visibleNodesCount: number;
  retiredNodesCount: number;
  showRetired: boolean;
  onChangeTab: (_tab: DrawerFilterTab) => void;
  onToggleShowRetired: () => void;
  onOpenRegisterNode: () => void;
  onToggleOpen: () => void;
}

export function DrawerHeaderControls({
  canManageAssets,
  activeTab,
  unplacedRacksCount,
  visibleNodesCount,
  retiredNodesCount,
  showRetired,
  onChangeTab,
  onToggleShowRetired,
  onOpenRegisterNode,
}: DrawerHeaderControlsProps) {
  return (
    <div className="shrink-0 space-y-2 border-b border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Filter unmapped assets"
          className="flex flex-1 items-center rounded-md border border-border bg-surface-2 p-0.5"
        >
          {DRAWER_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'racks'
                  ? `Racks (${unplacedRacksCount})`
                  : `Nodes (${visibleNodesCount})`;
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

        {/* {canManageAssets && (
          <button
            type="button"
            onClick={onOpenRegisterNode}
            aria-label="Register node"
            title="Register node"
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Node</span>
          </button>
        )} */}
      </div>

      {activeTab !== 'racks' && retiredNodesCount > 0 && (
        <button
          type="button"
          aria-pressed={showRetired}
          onClick={onToggleShowRetired}
          className={`w-full cursor-pointer rounded-md border px-2.5 py-1.5 text-left text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            showRetired
              ? 'border-critical/40 bg-critical/10 text-critical'
              : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
          }`}
        >
          {showRetired
            ? `Showing retired (${retiredNodesCount})`
            : `Show retired (${retiredNodesCount})`}
        </button>
      )}
    </div>
  );
}
