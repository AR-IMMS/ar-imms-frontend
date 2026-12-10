'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  FleetAgentListParams,
  FleetAgentTrustStatus,
} from '@/types/fleet-inventory';
import { FLEET_TRUST_STATUS_LABEL } from '../../lib/fleet-constants';
import {
  FLEET_LIST_SEARCH_HINTS,
  FLEET_SEARCH_DEBOUNCE_MS,
  FLEET_TRUST_STATUS_FILTER_OPTIONS,
  type FleetSearchFilterStatus,
} from '../../lib/fleet-ui-constants';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
} from '../shared/fleet-filter-menu';

export type FleetInventoryFilterParams = Pick<
  FleetAgentListParams,
  'trust_status' | 'node_id'
>;

export type FleetInventoryFilterStatus = FleetSearchFilterStatus;

export interface FleetInventoryFilterState {
  params: FleetInventoryFilterParams;
  status: FleetInventoryFilterStatus;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function FleetInventoryFilters({
  onFiltersChange,
}: {
  onFiltersChange: (_state: FleetInventoryFilterState) => void;
}) {
  const [nodeId, setNodeId] = useState('');
  const [debouncedNodeId, setDebouncedNodeId] = useState('');
  const [selectedTrustStatus, setSelectedTrustStatus] = useState<
    FleetAgentTrustStatus | 'ALL'
  >('ALL');
  const [trustMenuOpen, setTrustMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setTrustMenuOpen(false), []);
  useFilterMenuDismiss(containerRef, trustMenuOpen, closeMenu);

  const normalizedNodeId = nodeId.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedNodeId(normalizedNodeId);
    }, FLEET_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [normalizedNodeId]);

  const isDebouncing = normalizedNodeId !== debouncedNodeId;
  const isInvalidUuid =
    Boolean(debouncedNodeId) && !UUID_REGEX.test(debouncedNodeId);
  const status: FleetInventoryFilterStatus = isDebouncing
    ? 'debouncing'
    : isInvalidUuid
      ? 'invalid-uuid'
      : 'ready';

  const filterParams: FleetInventoryFilterParams = useMemo(
    () => ({
      ...(debouncedNodeId && UUID_REGEX.test(debouncedNodeId)
        ? { node_id: debouncedNodeId }
        : {}),
      ...(selectedTrustStatus !== 'ALL'
        ? { trust_status: selectedTrustStatus }
        : {}),
    }),
    [debouncedNodeId, selectedTrustStatus]
  );

  useEffect(() => {
    onFiltersChange({ params: filterParams, status });
  }, [filterParams, onFiltersChange, status]);

  const searchHint =
    status === 'invalid-uuid'
      ? FLEET_LIST_SEARCH_HINTS.invalidUuid
      : status === 'debouncing'
        ? FLEET_LIST_SEARCH_HINTS.debouncing
        : undefined;

  const activeChips: FleetActiveFilterChip[] = [];
  if (selectedTrustStatus !== 'ALL') {
    activeChips.push({
      key: 'trust_status',
      label: `Trust Status: ${FLEET_TRUST_STATUS_LABEL[selectedTrustStatus]}`,
      onClear: () => setSelectedTrustStatus('ALL'),
    });
  }
  if (normalizedNodeId) {
    activeChips.push({
      key: 'node_id',
      label: `Node ID: ${normalizedNodeId}`,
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
        <div className="min-w-64 flex-1">
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-surface-2 px-3 focus-within:ring-2 focus-within:ring-ring">
            <Search
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={nodeId}
              onChange={(event) => setNodeId(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Search by node ID"
              placeholder="Search by Node UUID…"
              className="w-full min-w-0 bg-transparent font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
          {searchHint ? (
            <p className="mt-1.5 px-1 text-xs text-muted-foreground">
              {searchHint}
            </p>
          ) : null}
        </div>

        <FleetFilterSelectMenu
          label="Trust Status"
          allLabel="All Trust Statuses"
          value={selectedTrustStatus}
          options={FLEET_TRUST_STATUS_FILTER_OPTIONS}
          isOpen={trustMenuOpen}
          onToggleOpen={() => setTrustMenuOpen((prev) => !prev)}
          onSelect={(next) => {
            setSelectedTrustStatus(next);
            setTrustMenuOpen(false);
          }}
        />
      </div>

      <FleetFilterChipsBar chips={activeChips} />
    </div>
  );
}
