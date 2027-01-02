'use client';

import { useCallback, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  FLEET_POLICY_ENABLED_FILTER_OPTIONS,
  type FleetPolicyEnabledFilter,
} from '../../lib/fleet-ui-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

interface PolicyWorkspaceFiltersProps {
  searchValue: string;
  enabledFilter: FleetPolicyEnabledFilter | 'ALL';
  overriddenOnly: boolean;
  onSearchChange: (_val: string) => void;
  onEnabledFilterChange: (_next: FleetPolicyEnabledFilter | 'ALL') => void;
  onOverriddenOnlyChange: (_next: boolean) => void;
}

export function PolicyWorkspaceFilters({
  searchValue,
  enabledFilter,
  overriddenOnly,
  onSearchChange,
  onEnabledFilterChange,
  onOverriddenOnlyChange,
}: PolicyWorkspaceFiltersProps) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const closeStatusMenu = useCallback(() => setStatusMenuOpen(false), []);
  useFilterMenuDismiss(filterRef, statusMenuOpen, closeStatusMenu);

  const activeChips: FleetActiveFilterChip[] = [];
  if (enabledFilter !== 'ALL') {
    activeChips.push({
      key: 'enabled',
      label: `Status: ${enabledFilter === 'ENABLED' ? 'Enabled' : 'Disabled'}`,
      onClear: () => onEnabledFilterChange('ALL'),
    });
  }
  if (overriddenOnly) {
    activeChips.push({
      key: 'overridden',
      label: 'Overridden only',
      onClear: () => onOverriddenOnlyChange(false),
    });
  }
  if (searchValue.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: ${searchValue.trim()}`,
      onClear: () => onSearchChange(''),
    });
  }

  return (
    <div
      ref={filterRef}
      role="region"
      aria-label="Fleet policy filters"
      className="shrink-0 space-y-2.5 rounded-lg border border-border bg-surface-1 p-3"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-60 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search policies"
            placeholder="Search by policy name, ID, revision, or tag=value…"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background pr-8 pl-9 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <FleetFilterSelectMenu
          label="Status"
          allLabel="All statuses"
          value={enabledFilter}
          options={FLEET_POLICY_ENABLED_FILTER_OPTIONS}
          isOpen={statusMenuOpen}
          onToggleOpen={() => setStatusMenuOpen((open) => !open)}
          onSelect={(next) => {
            onEnabledFilterChange(next);
            setStatusMenuOpen(false);
          }}
        />
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
