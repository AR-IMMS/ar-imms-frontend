'use client';

import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { DRAWER_FILTER_TABS, type DrawerFilterTab } from '../../lib/constant';

interface DrawerHeaderControlsProps {
  isOpen: boolean;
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
  isOpen,
  activeTab,
  unplacedRacksCount,
  visibleNodesCount,
  retiredNodesCount,
  showRetired,
  onChangeTab,
  onToggleShowRetired,
  onOpenRegisterNode,
  onToggleOpen,
}: DrawerHeaderControlsProps) {
  return (
    <div className="flex items-center gap-2">
      {isOpen && (
        <>
          <div className="hidden sm:flex items-center rounded-md border border-border/60 bg-surface-1/70 p-0.5">
            {DRAWER_FILTER_TABS.map((tab) => {
              const label =
                tab === 'all'
                  ? 'All'
                  : tab === 'racks'
                    ? `Racks (${unplacedRacksCount})`
                    : `Nodes (${visibleNodesCount})`;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeTab(tab);
                  }}
                  className={`rounded px-2 py-0.5 text-[10px] tabular-nums transition-colors ${
                    activeTab === tab
                      ? 'bg-cyan/15 text-cyan font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {activeTab !== 'racks' && retiredNodesCount > 0 && (
            <button
              type="button"
              aria-pressed={showRetired}
              onClick={(e) => {
                e.stopPropagation();
                onToggleShowRetired();
              }}
              className={`rounded border px-2 py-1 text-[10px] tabular-nums transition-colors ${
                showRetired
                  ? 'border-critical/40 bg-critical/10 text-critical'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              Show retired ({retiredNodesCount})
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenRegisterNode();
            }}
            className="inline-flex items-center gap-1 rounded border border-cyan/30 bg-cyan/10 px-2 py-1 text-[10px] text-cyan-ice hover:bg-cyan/20 transition-colors"
          >
            <Plus className="size-3" /> Node
          </button>
        </>
      )}

      <button
        type="button"
        aria-label={isOpen ? 'Collapse drawer' : 'Expand drawer'}
        onClick={onToggleOpen}
        className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
      >
        {isOpen ? (
          <ChevronDown className="size-4" />
        ) : (
          <ChevronUp className="size-4" />
        )}
      </button>
    </div>
  );
}
