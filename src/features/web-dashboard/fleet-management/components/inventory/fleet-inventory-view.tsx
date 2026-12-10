'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Plus, Rocket, X } from 'lucide-react';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { useFleetAgentListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import type { FleetAgent, FleetAgentListParams } from '@/types/fleet-inventory';
import { FLEET_DEFAULT_PAGE_LIMIT } from '../../lib/fleet-constants';
import {
  FLEET_ASSET_NODES_PAGE_SIZE,
  FLEET_INVENTORY_REFETCH_INTERVAL_MS,
} from '../../lib/fleet-ui-constants';
import { useCursorPagination } from '../../hooks/useCursorPagination';
import { useFleetStore } from '../../hooks/useFleetStore';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { EnrollAgentModal } from './enroll-agent-modal';
import {
  FleetInventoryFilters,
  type FleetInventoryFilterState,
} from './fleet-inventory-filters';
import { FleetInventoryKpis } from './fleet-inventory-kpis';
import {
  FleetInventoryTable,
  type MappedNodeInfo,
} from './fleet-inventory-table';

const EMPTY_AGENTS: FleetAgent[] = [];
const INITIAL_FILTER_STATE: FleetInventoryFilterState = {
  params: {},
  status: 'ready',
};

export default function FleetInventoryView() {
  const { canReadFleet, canManageEnrollment, canExecuteRollout } =
    useFleetPermissions();
  const [filterState, setFilterState] =
    useState<FleetInventoryFilterState>(INITIAL_FILTER_STATE);

  const {
    cursor,
    pageIndex,
    hasPrevious,
    goToNext,
    goToPrevious,
    reset: resetPagination,
  } = useCursorPagination();
  const selectedAgentId = useFleetStore((s) => s.selectedAgentId);
  const setSelectedAgentId = useFleetStore((s) => s.setSelectedAgentId);
  const selectedBulkAgentIds = useFleetStore((s) => s.selectedBulkAgentIds);
  const toggleBulkAgentId = useFleetStore((s) => s.toggleBulkAgentId);
  const setSelectedBulkAgentIds = useFleetStore(
    (s) => s.setSelectedBulkAgentIds
  );
  const clearBulkAgentIds = useFleetStore((s) => s.clearBulkAgentIds);
  const openEnrollModal = useFleetStore((s) => s.openEnrollModal);

  const queryParams: FleetAgentListParams = useMemo(
    () => ({
      limit: FLEET_DEFAULT_PAGE_LIMIT,
      ...filterState.params,
      ...(cursor ? { cursor } : {}),
    }),
    [cursor, filterState.params]
  );

  const canQueryAgents = canReadFleet && filterState.status === 'ready';
  const agentsQuery = useFleetAgentListQuery(queryParams, canQueryAgents, {
    refetchInterval: FLEET_INVENTORY_REFETCH_INTERVAL_MS,
  });
  const nodesQuery = useAssetListQuery(
    { asset_type: 'NODE', page_size: FLEET_ASSET_NODES_PAGE_SIZE },
    canReadFleet
  );

  const agents = agentsQuery.data?.data ?? EMPTY_AGENTS;
  const nextCursor = agentsQuery.data?.pagination.next_cursor;

  const nodeLookup = useMemo(() => {
    const map = new Map<string, MappedNodeInfo>();
    for (const node of nodesQuery.data?.data ?? []) {
      map.set(node.id, {
        name: node.name,
        rackId: node.current_placement?.rack_id ?? null,
      });
    }
    return map;
  }, [nodesQuery.data?.data]);

  const handleFiltersChange = useCallback(
    (nextState: FleetInventoryFilterState) => {
      setFilterState(nextState);
      resetPagination();
      setSelectedAgentId(null);
    },
    [resetPagination, setSelectedAgentId]
  );

  const handleToggleAllVisible = useCallback(() => {
    const visibleIds = agents.map((agent) => agent.agent_id);
    if (visibleIds.length === 0) {
      return;
    }
    const allSelected = visibleIds.every((id) =>
      selectedBulkAgentIds.includes(id)
    );
    if (allSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedBulkAgentIds(
        selectedBulkAgentIds.filter((id) => !visibleSet.has(id))
      );
      return;
    }
    setSelectedBulkAgentIds(
      Array.from(new Set([...selectedBulkAgentIds, ...visibleIds]))
    );
  }, [agents, selectedBulkAgentIds, setSelectedBulkAgentIds]);

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Fleet Inventory
        </h1>

        {canManageEnrollment ? (
          <button
            type="button"
            onClick={() => openEnrollModal()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Enroll Agent</span>
          </button>
        ) : null}
      </header>

      <div className="custom-scrollbar flex-1 min-h-0 space-y-4 overflow-y-auto p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view Fleet Inventory.
          </p>
        ) : (
          <>
            <FleetInventoryKpis agents={agents} />

            <FleetInventoryFilters onFiltersChange={handleFiltersChange} />

            {selectedBulkAgentIds.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/35 bg-primary/10 px-4 py-2.5">
                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                  {selectedBulkAgentIds.length}{' '}
                  {selectedBulkAgentIds.length === 1 ? 'agent' : 'agents'}{' '}
                  selected for rollout
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={clearBulkAgentIds}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X
                      className="size-3.5"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Clear</span>
                  </button>
                  {canExecuteRollout ? (
                    <Link
                      href="/fleet/deployments"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Rocket
                        className="size-3.5"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>Deploy Revision</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            <FleetInventoryTable
              agents={agents}
              nodeLookup={nodeLookup}
              selectedAgentId={selectedAgentId}
              selectedBulkAgentIds={selectedBulkAgentIds}
              searchStatus={filterState.status}
              isLoading={agentsQuery.isLoading || agentsQuery.isPlaceholderData}
              isError={agentsQuery.isError}
              error={agentsQuery.error}
              isFetching={agentsQuery.isFetching}
              canManageEnrollment={canManageEnrollment}
              onRetry={() => {
                void agentsQuery.refetch();
              }}
              onSelectAgent={(agentId) =>
                setSelectedAgentId(selectedAgentId === agentId ? null : agentId)
              }
              onToggleBulkAgent={toggleBulkAgentId}
              onToggleAllVisible={handleToggleAllVisible}
              onOpenEnroll={() => openEnrollModal()}
            />

            <FleetCursorPagination
              pageIndex={pageIndex}
              itemCount={agents.length}
              hasPrevious={hasPrevious}
              nextCursor={nextCursor}
              canQuery={canQueryAgents}
              isLoading={agentsQuery.isLoading || agentsQuery.isPlaceholderData}
              isFetching={agentsQuery.isFetching}
              isError={agentsQuery.isError}
              onPrevious={() => {
                setSelectedAgentId(null);
                goToPrevious();
              }}
              onNext={() => {
                setSelectedAgentId(null);
                goToNext(nextCursor);
              }}
            />
          </>
        )}
      </div>

      {canManageEnrollment ? <EnrollAgentModal /> : null}
    </div>
  );
}
