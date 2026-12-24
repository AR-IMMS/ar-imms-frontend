'use client';

import { useCallback, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { FleetRevisionSource } from '@/types/fleet-config';
import {
  FLEET_REVISION_SOURCE_LABEL,
  FLEET_REVISION_SOURCE_OPTIONS,
} from '../../lib/fleet-composer-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

interface RevisionLibraryFiltersProps {
  source: FleetRevisionSource | 'ALL';
  searchValue: string;
  isExactLookup: boolean;
  onSourceChange: (_source: FleetRevisionSource | 'ALL') => void;
  onSearchChange: (_value: string) => void;
}

export function RevisionLibraryFilters({
  source,
  searchValue,
  isExactLookup,
  onSourceChange,
  onSearchChange,
}: RevisionLibraryFiltersProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useFilterMenuDismiss(containerRef, menuOpen, closeMenu);

  const trimmedSearch = searchValue.trim();
  const activeChips: FleetActiveFilterChip[] = [];

  if (source !== 'ALL') {
    activeChips.push({
      key: 'source',
      label: `Source: ${FLEET_REVISION_SOURCE_LABEL[source]}`,
      onClear: () => onSourceChange('ALL'),
    });
  }
  if (trimmedSearch) {
    activeChips.push({
      key: 'search',
      label: isExactLookup
        ? `Revision ID: ${trimmedSearch}`
        : `Search: ${trimmedSearch}`,
      mono: isExactLookup,
      onClear: () => onSearchChange(''),
    });
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Configuration library filters"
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
            aria-label="Search revisions"
            placeholder="Search by name, Revision ID (UUID), SHA-256, description, or component…"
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
          label="Source"
          allLabel="All sources"
          value={source}
          options={FLEET_REVISION_SOURCE_OPTIONS}
          isOpen={menuOpen}
          onToggleOpen={() => setMenuOpen((open) => !open)}
          onSelect={(next) => {
            onSourceChange(next);
            setMenuOpen(false);
          }}
        />
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
