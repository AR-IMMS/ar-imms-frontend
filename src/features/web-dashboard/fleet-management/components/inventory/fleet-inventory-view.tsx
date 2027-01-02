'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Plus, RefreshCw, Rocket, X } from 'lucide-react';
import {
  useFleetAgentListQuery,
  useFleetAgentsSummaryQuery,
  useFleetInvitationListQuery,
} from '@/hooks/fleet/use-fleet-inventory-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import type {
  FleetAgent,
  FleetAgentListParams,
  FleetInvitationSummaryItem,
} from '@/types/fleet-inventory';
import { FLEET_DEFAULT_PAGE_LIMIT } from '../../lib/fleet-constants';
import { FLEET_INVENTORY_REFETCH_INTERVAL_MS } from '../../lib/fleet-ui-constants';
import { useCursorPagination } from '../../hooks/useCursorPagination';
import { useFleetNodeLookup } from '../../hooks/useFleetNodeLookup';
import { useFleetStore } from '../../hooks/useFleetStore';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { AgentDetailPanel } from '../agent-detail/agent-detail-panel';
import { EnrollAgentModal } from './enroll-agent-modal';
import {
  FleetInventoryFilters,
  type FleetInventoryFilterState,
} from './fleet-inventory-filters';
import { FleetInventoryKpis } from './fleet-inventory-kpis';
import { FleetInventoryTable } from './fleet-inventory-table';
import { FleetPendingInvitationsTable } from './fleet-pending-invitations-table';

type FleetInventoryTab = 'active' | 'pending_invitations' | 'revoked';

const EMPTY_AGENTS: FleetAgent[] = [];
const EMPTY_INVITATIONS: FleetInvitationSummaryItem[] = [];
const INITIAL_FILTER_STATE: FleetInventoryFilterState = {
  params: {},
  status: 'ready',
};

export default function FleetInventoryView() {
  const { canReadFleet, canManageEnrollment, canExecuteRollout } =
    useFleetPermissions();
  const [activeTab, setActiveTab] = useState<FleetInventoryTab>('active');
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

  const isAgentsTab = activeTab === 'active' || activeTab === 'revoked';
  const agentQueryParams: FleetAgentListParams = useMemo(
    () => ({
      limit: FLEET_DEFAULT_PAGE_LIMIT,
      trust_status: activeTab === 'revoked' ? 'REVOKED' : 'ACTIVE',
      ...filterState.params,
      ...(cursor ? { cursor } : {}),
    }),
    [activeTab, cursor, filterState.params]
  );

  const invitationQueryParams = useMemo(
    () => ({
      limit: FLEET_DEFAULT_PAGE_LIMIT,
      status: 'PENDING' as const,
      ...(cursor ? { cursor } : {}),
    }),
    [cursor]
  );

  const canQueryAgents =
    canReadFleet && isAgentsTab && filterState.status === 'ready';
  const canQueryInvitations =
    canReadFleet && activeTab === 'pending_invitations';

  const summaryQuery = useFleetAgentsSummaryQuery(canReadFleet, {
    refetchInterval: FLEET_INVENTORY_REFETCH_INTERVAL_MS,
  });
  const agentsQuery = useFleetAgentListQuery(agentQueryParams, canQueryAgents, {
    refetchInterval: FLEET_INVENTORY_REFETCH_INTERVAL_MS,
  });
  const invitationsQuery = useFleetInvitationListQuery(
    invitationQueryParams,
    canQueryInvitations,
    {
      refetchInterval: FLEET_INVENTORY_REFETCH_INTERVAL_MS,
    }
  );

  const agents = useMemo(
    () => agentsQuery.data?.data ?? EMPTY_AGENTS,
    [agentsQuery.data?.data]
  );
  const invitations = useMemo(
    () => invitationsQuery.data?.data ?? EMPTY_INVITATIONS,
    [invitationsQuery.data?.data]
  );

  const visibleNodeIds = useMemo(() => {
    const ids = isAgentsTab
      ? agents
          .map((agent) => agent.node?.id)
          .filter((id): id is string => Boolean(id))
      : invitations.map((inv) => inv.node.id);
    return Array.from(new Set(ids));
  }, [agents, invitations, isAgentsTab]);

  const nodeLookup = useFleetNodeLookup(visibleNodeIds, canReadFleet);

  const summaryLifecycle = summaryQuery.data?.data.lifecycle;
  const activeCount = summaryLifecycle?.by_trust_status.ACTIVE;
  const pendingInvitationsCount = summaryLifecycle?.pending_invitations;
  const revokedCount = summaryLifecycle?.by_trust_status.REVOKED;

  const handleTabChange = useCallback(
    (nextTab: FleetInventoryTab) => {
      if (nextTab === activeTab) {
        return;
      }
      setActiveTab(nextTab);
      resetPagination();
      setSelectedAgentId(null);
      if (nextTab !== 'active') {
        clearBulkAgentIds();
      }
    },
    [activeTab, clearBulkAgentIds, resetPagination, setSelectedAgentId]
  );

  const handleFiltersChange = useCallback(
    (nextState: FleetInventoryFilterState) => {
      setFilterState(nextState);
      resetPagination();
      setSelectedAgentId(null);
    },
    [resetPagination, setSelectedAgentId]
  );

  const handleRefreshAgents = useCallback(() => {
    void summaryQuery.refetch();
    void agentsQuery.refetch();
  }, [agentsQuery, summaryQuery]);

  const handleRefreshInvitations = useCallback(() => {
    void summaryQuery.refetch();
    void invitationsQuery.refetch();
  }, [invitationsQuery, summaryQuery]);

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

  const nextCursor = isAgentsTab
    ? agentsQuery.data?.pagination.next_cursor
    : invitationsQuery.data?.pagination.next_cursor;
  const activeItemCount = isAgentsTab ? agents.length : invitations.length;
  const activeLoading = isAgentsTab
    ? agentsQuery.isLoading || agentsQuery.isPlaceholderData
    : invitationsQuery.isLoading || invitationsQuery.isPlaceholderData;
  const activeFetching = isAgentsTab
    ? agentsQuery.isFetching
    : invitationsQuery.isFetching;
  const activeError = isAgentsTab
    ? agentsQuery.isError
    : invitationsQuery.isError;
  const activeCanQuery = isAgentsTab ? canQueryAgents : canQueryInvitations;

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

      <div className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-hidden p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view Fleet Inventory.
          </p>
        ) : (
          <>
            <div className="shrink-0 space-y-3.5">
              <FleetInventoryKpis
                summary={summaryQuery.data?.data}
                isLoading={summaryQuery.isLoading}
                isError={summaryQuery.isError}
              />

              <div
                role="tablist"
                aria-label="Fleet inventory views"
                className="flex items-center gap-6 border-b border-border"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'active'}
                  onClick={() => handleTabChange('active')}
                  className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === 'active'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Active Agents
                  {activeCount !== undefined ? ` (${activeCount})` : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'pending_invitations'}
                  onClick={() => handleTabChange('pending_invitations')}
                  className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === 'pending_invitations'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Pending Invitations
                  {pendingInvitationsCount !== undefined
                    ? ` (${pendingInvitationsCount})`
                    : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'revoked'}
                  onClick={() => handleTabChange('revoked')}
                  className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === 'revoked'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Revoked
                  {revokedCount !== undefined ? ` (${revokedCount})` : ''}
                </button>
              </div>

              {isAgentsTab ? (
                <FleetInventoryFilters
                  onFiltersChange={handleFiltersChange}
                  onRefresh={handleRefreshAgents}
                  isRefreshing={
                    agentsQuery.isFetching || summaryQuery.isFetching
                  }
                />
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-1 px-4 py-2.5">
                  <p className="text-xs text-muted-foreground">
                    Pending single-use enrollment tokens awaiting{' '}
                    <span className="font-mono text-foreground">
                      agentctl enroll
                    </span>{' '}
                    redemption.
                  </p>
                  <button
                    type="button"
                    onClick={handleRefreshInvitations}
                    disabled={
                      invitationsQuery.isFetching || summaryQuery.isFetching
                    }
                    aria-label="Refresh pending invitations"
                    title="Refresh"
                    className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`size-3.5 ${
                        invitationsQuery.isFetching || summaryQuery.isFetching
                          ? 'animate-spin'
                          : ''
                      }`}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}

              {activeTab === 'active' && selectedBulkAgentIds.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/35 bg-primary/10 px-4 py-2.5">
                  <span className="text-xs font-semibold tabular-nums text-foreground">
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
            </div>

            <div className="flex flex-1 min-h-0 flex-col">
              {isAgentsTab ? (
                <FleetInventoryTable
                  agents={agents}
                  nodeLookup={nodeLookup}
                  selectedAgentId={selectedAgentId}
                  selectedBulkAgentIds={selectedBulkAgentIds}
                  searchStatus={filterState.status}
                  showBulkSelection={activeTab === 'active'}
                  emptyTitle={
                    activeTab === 'revoked'
                      ? 'No revoked agents found'
                      : 'No enrolled agents found'
                  }
                  emptyDescription={
                    activeTab === 'revoked'
                      ? 'Revoked or unlinked agents will appear here for historical reference.'
                      : 'Enroll a telemetry agent on a registered Node or adjust your active inventory filters.'
                  }
                  isLoading={
                    agentsQuery.isLoading || agentsQuery.isPlaceholderData
                  }
                  isError={agentsQuery.isError}
                  error={agentsQuery.error}
                  isFetching={agentsQuery.isFetching}
                  canManageEnrollment={canManageEnrollment}
                  onRetry={() => {
                    void agentsQuery.refetch();
                  }}
                  onSelectAgent={(agentId) =>
                    setSelectedAgentId(
                      selectedAgentId === agentId ? null : agentId
                    )
                  }
                  onToggleBulkAgent={toggleBulkAgentId}
                  onToggleAllVisible={handleToggleAllVisible}
                  onOpenEnroll={() => openEnrollModal()}
                />
              ) : (
                <FleetPendingInvitationsTable
                  invitations={invitations}
                  nodeLookup={nodeLookup}
                  isLoading={
                    invitationsQuery.isLoading ||
                    invitationsQuery.isPlaceholderData
                  }
                  isError={invitationsQuery.isError}
                  error={invitationsQuery.error}
                  isFetching={invitationsQuery.isFetching}
                  canManageEnrollment={canManageEnrollment}
                  onRetry={() => {
                    void invitationsQuery.refetch();
                  }}
                  onOpenEnroll={() => openEnrollModal()}
                />
              )}
            </div>

            <div className="shrink-0">
              <FleetCursorPagination
                pageIndex={pageIndex}
                itemCount={activeItemCount}
                hasPrevious={hasPrevious}
                nextCursor={nextCursor}
                canQuery={activeCanQuery}
                isLoading={activeLoading}
                isFetching={activeFetching}
                isError={activeError}
                onPrevious={() => {
                  setSelectedAgentId(null);
                  goToPrevious();
                }}
                onNext={() => {
                  setSelectedAgentId(null);
                  goToNext(nextCursor);
                }}
              />
            </div>
          </>
        )}
      </div>

      {selectedAgentId && canReadFleet ? (
        <AgentDetailPanel
          key={selectedAgentId}
          agentId={selectedAgentId}
          nodeLookup={nodeLookup}
          onClose={() => setSelectedAgentId(null)}
        />
      ) : null}

      {canManageEnrollment ? <EnrollAgentModal /> : null}
    </div>
  );
}
