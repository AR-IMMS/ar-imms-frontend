'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Server } from 'lucide-react';
import type {
  FleetAgentConnectivity,
  FleetAgentListParams,
  FleetAgentOs,
  FleetAgentStatus,
} from '@/types/fleet-inventory';
import {
  FLEET_AGENT_STATUS_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OS_LABEL,
} from '../../lib/fleet-constants';
import {
  FLEET_CONNECTIVITY_FILTER_OPTIONS,
  FLEET_LIST_SEARCH_HINTS,
  FLEET_OS_FILTER_OPTIONS,
  FLEET_SEARCH_DEBOUNCE_MS,
  FLEET_SEARCH_MAX_LENGTH,
  FLEET_SEARCH_MIN_LENGTH,
  FLEET_STATUS_FILTER_OPTIONS,
} from '../../lib/fleet-ui-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  FleetFilterTextMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

export type FleetInventoryFilterParams = Pick<
  FleetAgentListParams,
  'search' | 'status' | 'connectivity' | 'os' | 'env' | 'node_id'
>;

export type FleetInventoryFilterStatus =
  'ready' | 'debouncing' | 'too-short' | 'too-long';

export interface FleetInventoryFilterState {
  params: FleetInventoryFilterParams;
  status: FleetInventoryFilterStatus;
}

type MenuKey = 'status' | 'connectivity' | 'os' | 'env' | null;

export function FleetInventoryFilters({
  onFiltersChange,
}: {
  onFiltersChange: (_state: FleetInventoryFilterState) => void;
}) {
  const [search, setSearch] = useState('');
  const [env, setEnv] = useState('');
  const [nodeId, setNodeId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<
    FleetAgentStatus | 'ALL'
  >('ALL');
  const [selectedConnectivity, setSelectedConnectivity] = useState<
    FleetAgentConnectivity | 'ALL'
  >('ALL');
  const [selectedOs, setSelectedOs] = useState<FleetAgentOs | 'ALL'>('ALL');
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [debouncedEnv, setDebouncedEnv] = useState('');
  const [debouncedNodeId, setDebouncedNodeId] = useState('');

  const closeMenu = useCallback(() => setOpenMenu(null), []);
  useFilterMenuDismiss(containerRef, openMenu !== null, closeMenu);

  const normalizedSearch = search.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(normalizedSearch);
      setDebouncedEnv(env.trim());
      setDebouncedNodeId(nodeId.trim());
    }, FLEET_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [env, nodeId, normalizedSearch]);

  const searchTooShort =
    normalizedSearch.length > 0 &&
    normalizedSearch.length < FLEET_SEARCH_MIN_LENGTH;
  const searchTooLong = normalizedSearch.length > FLEET_SEARCH_MAX_LENGTH;
  const searchDebouncing = normalizedSearch !== debouncedSearch;
  const status: FleetInventoryFilterStatus = searchTooShort
    ? 'too-short'
    : searchTooLong
      ? 'too-long'
      : searchDebouncing
        ? 'debouncing'
        : 'ready';

  const filterParams: FleetInventoryFilterParams = useMemo(
    () => ({
      ...(debouncedSearch.length >= FLEET_SEARCH_MIN_LENGTH &&
      debouncedSearch.length <= FLEET_SEARCH_MAX_LENGTH
        ? { search: debouncedSearch }
        : {}),
      ...(debouncedEnv ? { env: debouncedEnv } : {}),
      ...(debouncedNodeId ? { node_id: debouncedNodeId } : {}),
      ...(selectedStatus !== 'ALL' ? { status: selectedStatus } : {}),
      ...(selectedConnectivity !== 'ALL'
        ? { connectivity: selectedConnectivity }
        : {}),
      ...(selectedOs !== 'ALL' ? { os: selectedOs } : {}),
    }),
    [
      debouncedEnv,
      debouncedNodeId,
      debouncedSearch,
      selectedConnectivity,
      selectedOs,
      selectedStatus,
    ]
  );

  useEffect(() => {
    onFiltersChange({ params: filterParams, status });
  }, [filterParams, onFiltersChange, status]);

  const searchHint =
    status === 'ready'
      ? undefined
      : FLEET_LIST_SEARCH_HINTS[
          status === 'too-short'
            ? 'tooShort'
            : status === 'too-long'
              ? 'tooLong'
              : 'debouncing'
        ];

  const activeChips: FleetActiveFilterChip[] = [];
  if (selectedStatus !== 'ALL') {
    activeChips.push({
      key: 'status',
      label: `Status: ${FLEET_AGENT_STATUS_LABEL[selectedStatus]}`,
      onClear: () => setSelectedStatus('ALL'),
    });
  }
  if (selectedConnectivity !== 'ALL') {
    activeChips.push({
      key: 'connectivity',
      label: `Connectivity: ${FLEET_CONNECTIVITY_LABEL[selectedConnectivity]}`,
      onClear: () => setSelectedConnectivity('ALL'),
    });
  }
  if (selectedOs !== 'ALL') {
    activeChips.push({
      key: 'os',
      label: `OS: ${FLEET_OS_LABEL[selectedOs]}`,
      onClear: () => setSelectedOs('ALL'),
    });
  }
  if (env.trim()) {
    activeChips.push({
      key: 'env',
      label: `Env: ${env.trim()}`,
      mono: true,
      onClear: () => {
        setEnv('');
        setDebouncedEnv('');
      },
    });
  }
  if (nodeId.trim()) {
    activeChips.push({
      key: 'node',
      label: `Node: ${nodeId.trim()}`,
      mono: true,
      onClear: () => {
        setNodeId('');
        setDebouncedNodeId('');
      },
    });
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Agent inventory filters"
      className="space-y-3 rounded-lg border border-border bg-surface-1 p-4"
    >
      <div className="flex flex-wrap items-start gap-2.5">
        <div className="min-w-60 flex-1">
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-surface-2 px-3 focus-within:ring-2 focus-within:ring-ring">
            <Search
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={FLEET_SEARCH_MAX_LENGTH}
              autoComplete="off"
              spellCheck={false}
              aria-label="Search agents"
              placeholder="Search hostname, agent ID, or tags…"
              className="w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
          {searchHint ? (
            <p className="mt-1.5 px-1 text-xs text-muted-foreground">
              {searchHint}
            </p>
          ) : null}
        </div>

        <div className="min-w-48 sm:w-56">
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-surface-2 px-3 focus-within:ring-2 focus-within:ring-ring">
            <Server
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={nodeId}
              onChange={(event) => setNodeId(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Filter by Asset ID"
              placeholder="Filter by Asset ID…"
              className="w-full min-w-0 bg-transparent font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
        </div>

        <FleetFilterSelectMenu
          label="Status"
          allLabel="All Statuses"
          value={selectedStatus}
          options={FLEET_STATUS_FILTER_OPTIONS}
          isOpen={openMenu === 'status'}
          onToggleOpen={() =>
            setOpenMenu(openMenu === 'status' ? null : 'status')
          }
          onSelect={(next) => {
            setSelectedStatus(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterSelectMenu
          label="Connectivity"
          allLabel="All Connectivity"
          value={selectedConnectivity}
          options={FLEET_CONNECTIVITY_FILTER_OPTIONS}
          isOpen={openMenu === 'connectivity'}
          onToggleOpen={() =>
            setOpenMenu(openMenu === 'connectivity' ? null : 'connectivity')
          }
          onSelect={(next) => {
            setSelectedConnectivity(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterSelectMenu
          label="OS"
          allLabel="All OS"
          value={selectedOs}
          options={FLEET_OS_FILTER_OPTIONS}
          isOpen={openMenu === 'os'}
          onToggleOpen={() => setOpenMenu(openMenu === 'os' ? null : 'os')}
          onSelect={(next) => {
            setSelectedOs(next);
            setOpenMenu(null);
          }}
        />

        <FleetFilterTextMenu
          label="Env"
          value={env}
          inputLabel="Filter by environment"
          placeholder="e.g. prod, staging"
          align="right"
          isOpen={openMenu === 'env'}
          onToggleOpen={() => setOpenMenu(openMenu === 'env' ? null : 'env')}
          onChange={setEnv}
          onClose={closeMenu}
        />
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
