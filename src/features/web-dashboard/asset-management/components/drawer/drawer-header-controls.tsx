'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  DRAWER_FILTER_TABS,
  RETIRED_DRAWER_FILTER_TABS,
  type DrawerFilterTab,
  type DrawerSectionTab,
  type RetiredDrawerFilterTab,
} from '../../lib/constant';

interface DrawerHeaderControlsProps {
  isOpen: boolean;
  activeSection: DrawerSectionTab;
  unmappedFilter: DrawerFilterTab;
  retiredFilter: RetiredDrawerFilterTab;
  unplacedRacksCount: number;
  unplacedNodesCount: number;
  retiredRoomsCount: number;
  retiredNodesCount: number;
  onChangeUnmappedFilter: (_tab: DrawerFilterTab) => void;
  onChangeRetiredFilter: (_tab: RetiredDrawerFilterTab) => void;
  onToggleOpen: () => void;
}

export function DrawerHeaderControls({
  isOpen,
  activeSection,
  unmappedFilter,
  retiredFilter,
  unplacedRacksCount,
  unplacedNodesCount,
  retiredRoomsCount,
  retiredNodesCount,
  onChangeUnmappedFilter,
  onChangeRetiredFilter,
  onToggleOpen,
}: DrawerHeaderControlsProps) {
  return (
    <div className="flex items-center gap-2">
      {isOpen && activeSection === 'unmapped' && (
        <div className="hidden sm:flex items-center rounded-md border border-border/60 bg-surface-1/70 p-0.5">
          {DRAWER_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'racks'
                  ? `Racks (${unplacedRacksCount})`
                  : `Nodes (${unplacedNodesCount})`;
            return (
              <button
                key={tab}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeUnmappedFilter(tab);
                }}
                className={`rounded px-2 py-0.5 text-[10px] tabular-nums transition-colors ${
                  unmappedFilter === tab
                    ? 'bg-cyan/15 text-cyan font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {isOpen && activeSection === 'retired' && (
        <div className="hidden sm:flex items-center rounded-md border border-border/60 bg-surface-1/70 p-0.5">
          {RETIRED_DRAWER_FILTER_TABS.map((tab) => {
            const label =
              tab === 'all'
                ? 'All'
                : tab === 'rooms'
                  ? `Rooms (${retiredRoomsCount})`
                  : `Nodes (${retiredNodesCount})`;
            return (
              <button
                key={tab}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeRetiredFilter(tab);
                }}
                className={`rounded px-2 py-0.5 text-[10px] tabular-nums transition-colors ${
                  retiredFilter === tab
                    ? 'bg-critical/15 text-critical font-semibold'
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
