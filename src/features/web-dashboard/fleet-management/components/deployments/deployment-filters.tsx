'use client';

import { useCallback, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { FleetDeploymentStatus } from '@/types/fleet-rollout';
import { FLEET_DEPLOYMENT_STATUS_LABEL } from '../../lib/fleet-constants';
import { FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS } from '../../lib/fleet-ui-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

interface DeploymentFiltersProps {
  status: FleetDeploymentStatus | 'ALL';
  searchValue: string;
  isExactLookup: boolean;
  onStatusChange: (_status: FleetDeploymentStatus | 'ALL') => void;
  onSearchChange: (_value: string) => void;
}

export function DeploymentFilters({
  status,
  searchValue,
  isExactLookup,
  onStatusChange,
  onSearchChange,
}: DeploymentFiltersProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useFilterMenuDismiss(containerRef, menuOpen, closeMenu);

  const trimmedSearch = searchValue.trim();
  const activeChips: FleetActiveFilterChip[] = [];

  if (status !== 'ALL') {
    activeChips.push({
      key: 'status',
      label: `Status: ${FLEET_DEPLOYMENT_STATUS_LABEL[status]}`,
      onClear: () => onStatusChange('ALL'),
    });
  }

  if (trimmedSearch) {
    activeChips.push({
      key: 'search',
      label: isExactLookup
        ? `Deployment ID: ${trimmedSearch}`
        : `Search: ${trimmedSearch}`,
      mono: isExactLookup,
      onClear: () => onSearchChange(''),
    });
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Bulk deployment filters"
      className="space-y-2.5 rounded-lg border border-border bg-surface-1 p-3"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-64 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search deployments"
            placeholder="Search by Deployment ID (UUID), Revision ID, SHA-256, or actor…"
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
          value={status}
          options={FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS}
          isOpen={menuOpen}
          onToggleOpen={() => setMenuOpen((open) => !open)}
          onSelect={(next) => {
            onStatusChange(next);
            setMenuOpen(false);
          }}
        />
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
