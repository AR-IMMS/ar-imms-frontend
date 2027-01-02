'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useFleetAuditListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import type {
  FleetAuditEvent,
  FleetAuditListParams,
} from '@/types/fleet-rollout';
import { useCursorPagination } from '../../hooks/useCursorPagination';
import { useFleetStore } from '../../hooks/useFleetStore';
import {
  isInvalidAuditCursorError,
  toIsoDateTimeOrUndefined,
} from '../../lib/fleet-audit-utils';
import {
  FLEET_AUDIT_LIST_LIMIT,
  FLEET_ROUTES,
  FLEET_SEARCH_DEBOUNCE_MS,
} from '../../lib/fleet-ui-constants';
import { isFleetUuid } from '../shared/fleet-actor-identity';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { AuditDetailDrawer } from './audit-detail-drawer';
import {
  FleetAuditFilters,
  type FleetAuditFilterValues,
} from './fleet-audit-filters';
import { FleetAuditHeaderActions } from './fleet-audit-header-actions';
import { FleetAuditTable, getAuditEventKey } from './fleet-audit-table';

const INITIAL_FILTERS: FleetAuditFilterValues = {
  agentId: '',
  actorId: '',
  action: '',
  revisionId: '',
  fromLocal: '',
  toLocal: '',
  limit: FLEET_AUDIT_LIST_LIMIT,
};

const EMPTY_EVENTS: FleetAuditEvent[] = [];

export default function FleetAuditView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAgentId = searchParams.get('agent_id')?.trim() ?? '';
  const { canReadFleet } = useFleetPermissions();
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );
  const setSelectedPolicyId = useFleetStore((s) => s.setSelectedPolicyId);
  const setSelectedAgentId = useFleetStore((s) => s.setSelectedAgentId);

  const [filters, setFilters] = useState<FleetAuditFilterValues>(() => ({
    ...INITIAL_FILTERS,
    agentId: initialAgentId,
  }));
  const [debounced, setDebounced] = useState<FleetAuditFilterValues>(() => ({
    ...INITIAL_FILTERS,
    agentId: initialAgentId,
  }));
  const [selectedEvent, setSelectedEvent] = useState<{
    key: string;
    event: FleetAuditEvent;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebounced(filters),
      FLEET_SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [filters]);

  const { cursor, pageIndex, hasPrevious, goToNext, goToPrevious, reset } =
    useCursorPagination();

  const queryParams: FleetAuditListParams = useMemo(() => {
    const cleanAgent = debounced.agentId.trim();
    const cleanActor = debounced.actorId.trim();
    const cleanAction = debounced.action.trim();
    const cleanRev = debounced.revisionId.trim();
    const fromIso = toIsoDateTimeOrUndefined(debounced.fromLocal);
    const toIso = toIsoDateTimeOrUndefined(debounced.toLocal);

    return {
      limit: debounced.limit,
      ...(isFleetUuid(cleanAgent) ? { agent_id: cleanAgent } : {}),
      ...(cleanActor ? { actor_id: cleanActor } : {}),
      ...(cleanAction ? { action: cleanAction } : {}),
      ...(isFleetUuid(cleanRev) ? { revision_id: cleanRev } : {}),
      ...(fromIso ? { from: fromIso } : {}),
      ...(toIso ? { to: toIso } : {}),
      ...(cursor ? { cursor } : {}),
    };
  }, [cursor, debounced]);

  const auditQuery = useFleetAuditListQuery(queryParams, canReadFleet);
  const events = auditQuery.data?.data ?? EMPTY_EVENTS;
  const nextCursor = auditQuery.data?.pagination.next_cursor;
  const invalidCursor =
    auditQuery.isError && isInvalidAuditCursorError(auditQuery.error);

  function handleFilterChange(patch: Partial<FleetAuditFilterValues>) {
    setFilters((prev) => ({ ...prev, ...patch }));
    reset();
    setSelectedEvent(null);
  }

  function handleClearAll() {
    setFilters(INITIAL_FILTERS);
    setDebounced(INITIAL_FILTERS);
    reset();
    setSelectedEvent(null);
  }

  function handleNavigateResource(
    target: 'configurations' | 'deployments' | 'policies' | 'inventory',
    id: string
  ) {
    if (target === 'configurations') {
      setSelectedRevisionId(id);
      router.push(FLEET_ROUTES.configurations);
      return;
    }
    if (target === 'deployments') {
      setSelectedDeploymentId(id);
      router.push(FLEET_ROUTES.deployments);
      return;
    }
    if (target === 'policies') {
      setSelectedPolicyId(id);
      router.push(FLEET_ROUTES.policies);
      return;
    }
    setSelectedAgentId(id);
    router.push(FLEET_ROUTES.inventory);
  }

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Fleet Audit Log
        </h1>

        {canReadFleet ? (
          <FleetAuditHeaderActions
            filterParams={{
              ...(queryParams.agent_id
                ? { agent_id: queryParams.agent_id }
                : {}),
              ...(queryParams.actor_id
                ? { actor_id: queryParams.actor_id }
                : {}),
              ...(queryParams.action ? { action: queryParams.action } : {}),
              ...(queryParams.revision_id
                ? { revision_id: queryParams.revision_id }
                : {}),
              ...(queryParams.from ? { from: queryParams.from } : {}),
              ...(queryParams.to ? { to: queryParams.to } : {}),
            }}
            isFetching={auditQuery.isFetching}
            onRefresh={() => void auditQuery.refetch()}
          />
        ) : null}
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-hidden p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view Fleet Audit Log.
          </p>
        ) : (
          <>
            <div className="shrink-0 space-y-3">
              <FleetAuditFilters
                values={filters}
                onChange={handleFilterChange}
                onClearAll={handleClearAll}
              />

              {invalidCursor ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber/40 bg-amber/10 px-3.5 py-2 text-xs text-amber"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      The audit pagination cursor is invalid or expired (
                      <span className="font-mono">INVALID_AUDIT_CURSOR</span>).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      reset();
                      setSelectedEvent(null);
                    }}
                    className="inline-flex h-7 cursor-pointer items-center rounded border border-amber/40 bg-surface-1 px-2.5 font-semibold text-amber hover:bg-amber/15"
                  >
                    Reset to First Page
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-1 min-h-0 flex-col">
              <FleetAuditTable
                events={events}
                selectedEventKey={selectedEvent?.key ?? null}
                isLoading={auditQuery.isLoading || auditQuery.isPlaceholderData}
                isError={auditQuery.isError && !invalidCursor}
                error={auditQuery.error}
                isFetching={auditQuery.isFetching}
                onRetry={() => void auditQuery.refetch()}
                onSelectEvent={(event, key) =>
                  setSelectedEvent(
                    selectedEvent?.key === key ? null : { key, event }
                  )
                }
                onNavigateResource={handleNavigateResource}
              />
            </div>

            <div className="shrink-0">
              <FleetCursorPagination
                pageIndex={pageIndex}
                itemCount={events.length}
                hasPrevious={hasPrevious}
                nextCursor={nextCursor}
                canQuery={canReadFleet}
                isLoading={auditQuery.isLoading || auditQuery.isPlaceholderData}
                isFetching={auditQuery.isFetching}
                isError={auditQuery.isError}
                onPrevious={() => {
                  setSelectedEvent(null);
                  goToPrevious();
                }}
                onNext={() => {
                  setSelectedEvent(null);
                  goToNext(nextCursor);
                }}
              />
            </div>
          </>
        )}
      </div>

      {selectedEvent ? (
        <AuditDetailDrawer
          key={selectedEvent.key}
          event={selectedEvent.event}
          onClose={() => setSelectedEvent(null)}
          onNavigateResource={handleNavigateResource}
        />
      ) : null}
    </div>
  );
}

export { getAuditEventKey };
