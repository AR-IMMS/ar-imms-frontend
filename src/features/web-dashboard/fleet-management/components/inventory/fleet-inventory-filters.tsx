'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import type {
  FleetAgentConfigState,
  FleetAgentConnectivityFilter,
  FleetAgentListParams,
  FleetAgentManagedBy,
  FleetAgentOs,
} from '@/types/fleet-inventory';
import {
  FLEET_AGENT_MANAGED_BY_LABEL,
  FLEET_CONFIG_STATE_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OS_LABEL,
} from '../../lib/fleet-constants';
import {
  FLEET_CONFIG_STATE_FILTER_OPTIONS,
  FLEET_CONNECTIVITY_FILTER_OPTIONS,
  FLEET_MANAGED_BY_FILTER_OPTIONS,
  FLEET_OS_FILTER_OPTIONS,
  FLEET_SEARCH_DEBOUNCE_MS,
} from '../../lib/fleet-ui-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

export type FleetInventoryFilterParams = Pick<
  FleetAgentListParams,
  'search' | 'connectivity' | 'config_state' | 'managed_by' | 'os'
>;

export type FleetInventoryFilterStatus = 'ready' | 'debouncing';

export interface FleetInventoryFilterState {
  params: FleetInventoryFilterParams;
  status: FleetInventoryFilterStatus;
}

type OpenFilterMenu =
  'connectivity' | 'config_state' | 'managed_by' | 'os' | null;

const INITIAL_EMITTED_KEY = JSON.stringify({
  params: {},
  status: 'ready',
});

interface FleetInventoryFiltersProps {
  onFiltersChange: (_state: FleetInventoryFilterState) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export function FleetInventoryFilters({
  onFiltersChange,
  onRefresh,
  isRefreshing = false,
}: FleetInventoryFiltersProps) {
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedConnectivity, setSelectedConnectivity] = useState<
    FleetAgentConnectivityFilter | 'ALL'
  >('ALL');
  const [selectedConfigState, setSelectedConfigState] = useState<
    FleetAgentConfigState | 'ALL'
  >('ALL');
  const [selectedManagedBy, setSelectedManagedBy] = useState<
    FleetAgentManagedBy | 'ALL'
  >('ALL');
  const [selectedOs, setSelectedOs] = useState<FleetAgentOs | 'ALL'>('ALL');
  const [openMenu, setOpenMenu] = useState<OpenFilterMenu>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastEmittedKeyRef = useRef<string>(INITIAL_EMITTED_KEY);

  const closeMenu = useCallback(() => setOpenMenu(null), []);
  useFilterMenuDismiss(containerRef, openMenu !== null, closeMenu);

  const normalizedSearch = searchText.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(normalizedSearch);
    }, FLEET_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [normalizedSearch]);

  const isDebouncing = normalizedSearch !== debouncedSearch;
  const status: FleetInventoryFilterStatus = isDebouncing
    ? 'debouncing'
    : 'ready';

  const filterParams: FleetInventoryFilterParams = useMemo(
    () => ({
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(selectedConnectivity !== 'ALL'
        ? { connectivity: selectedConnectivity }
        : {}),
      ...(selectedConfigState !== 'ALL'
        ? { config_state: selectedConfigState }
        : {}),
      ...(selectedManagedBy !== 'ALL' ? { managed_by: selectedManagedBy } : {}),
      ...(selectedOs !== 'ALL' ? { os: selectedOs } : {}),
    }),
    [
      debouncedSearch,
      selectedConfigState,
      selectedConnectivity,
      selectedManagedBy,
      selectedOs,
    ]
  );

  useEffect(() => {
    const nextKey = JSON.stringify({ params: filterParams, status });
    if (nextKey === lastEmittedKeyRef.current) {
      return;
    }
    lastEmittedKeyRef.current = nextKey;
    onFiltersChange({ params: filterParams, status });
  }, [filterParams, onFiltersChange, status]);

  const activeChips: FleetActiveFilterChip[] = [];
  if (normalizedSearch) {
    activeChips.push({
      key: 'search',
      label: `Search: ${normalizedSearch}`,
      mono: true,
      onClear: () => {
        setSearchText('');
        setDebouncedSearch('');
      },
    });
  }
  if (selectedConnectivity !== 'ALL') {
    activeChips.push({
      key: 'connectivity',
      label: `Connectivity: ${FLEET_CONNECTIVITY_LABEL[selectedConnectivity]}`,
      onClear: () => setSelectedConnectivity('ALL'),
    });
  }
  if (selectedConfigState !== 'ALL') {
    activeChips.push({
      key: 'config_state',
      label: `Config State: ${FLEET_CONFIG_STATE_LABEL[selectedConfigState]}`,
      onClear: () => setSelectedConfigState('ALL'),
    });
  }
  if (selectedManagedBy !== 'ALL') {
    activeChips.push({
      key: 'managed_by',
      label: `Managed By: ${FLEET_AGENT_MANAGED_BY_LABEL[selectedManagedBy]}`,
      onClear: () => setSelectedManagedBy('ALL'),
    });
  }
  if (selectedOs !== 'ALL') {
    activeChips.push({
      key: 'os',
      label: `Platform / OS: ${FLEET_OS_LABEL[selectedOs]}`,
      onClear: () => setSelectedOs('ALL'),
    });
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Agent inventory filters"
      className="space-y-3 rounded-lg border border-border bg-surface-1 p-3.5"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="min-w-64 flex-1">
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-surface-2 px-3 focus-within:ring-2 focus-within:ring-ring">
            <Search
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Search by host, IP, or node"
              placeholder="Search by host, IP, or node..."
              className="w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
        </div>

        <FleetFilterSelectMenu
          label="Connectivity"
          allLabel="All Connectivity"
          value={selectedConnectivity}
          options={FLEET_CONNECTIVITY_FILTER_OPTIONS}
          isOpen={openMenu === 'connectivity'}
          onToggleOpen={() =>
            setOpenMenu((prev) =>
              prev === 'connectivity' ? null : 'connectivity'
            )
          }
          onSelect={(next) => {
            setSelectedConnectivity(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterSelectMenu
          label="Config State"
          allLabel="All Config States"
          value={selectedConfigState}
          options={FLEET_CONFIG_STATE_FILTER_OPTIONS}
          isOpen={openMenu === 'config_state'}
          onToggleOpen={() =>
            setOpenMenu((prev) =>
              prev === 'config_state' ? null : 'config_state'
            )
          }
          onSelect={(next) => {
            setSelectedConfigState(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterSelectMenu
          label="Managed By"
          allLabel="All Governance"
          value={selectedManagedBy}
          options={FLEET_MANAGED_BY_FILTER_OPTIONS}
          isOpen={openMenu === 'managed_by'}
          onToggleOpen={() =>
            setOpenMenu((prev) => (prev === 'managed_by' ? null : 'managed_by'))
          }
          onSelect={(next) => {
            setSelectedManagedBy(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterSelectMenu
          label="Platform / OS"
          allLabel="All Platforms"
          align="right"
          value={selectedOs}
          options={FLEET_OS_FILTER_OPTIONS}
          isOpen={openMenu === 'os'}
          onToggleOpen={() =>
            setOpenMenu((prev) => (prev === 'os' ? null : 'os'))
          }
          onSelect={(next) => {
            setSelectedOs(next);
            setOpenMenu(null);
          }}
        />

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh fleet inventory"
          title="Refresh"
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
