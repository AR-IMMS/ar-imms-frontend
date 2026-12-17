'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { fleetOpsService } from '@/services/fleet-config/fleet-ops-service';
import { useFleetAuditListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import type {
  FleetAuditEvent,
  FleetAuditHashChainVerification,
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
  const [chainResult, setChainResult] =
    useState<FleetAuditHashChainVerification | null>(null);
  const [verifyingChain, setVerifyingChain] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<
    'ndjson' | 'cef' | null
  >(null);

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

  async function handleVerifyChain() {
    setVerifyingChain(true);
    try {
      const res = await fleetOpsService.verifyAuditHashChain();
      setChainResult(res.data);
    } finally {
      setVerifyingChain(false);
    }
  }

  async function handleExport(format: 'ndjson' | 'cef') {
    setExportingFormat(format);
    try {
      const text = await fleetOpsService.exportAuditEvents(format, queryParams);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `fleet-audit-events.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingFormat(null);
    }
  }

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
          <div className="flex flex-wrap items-center gap-2">
            {chainResult ? (
              <span
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-xs ${
                  chainResult.valid
                    ? 'border-neon-green/40 bg-neon-green/10 text-neon-green'
                    : 'border-critical/40 bg-critical/10 text-critical'
                }`}
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {chainResult.valid
                  ? `Chain valid (${chainResult.checked_count})`
                  : `Chain broken @ seq ${chainResult.broken_at_seq ?? '?'}`}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => void handleVerifyChain()}
              disabled={verifyingChain}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>{verifyingChain ? 'Verifying…' : 'Verify Chain'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExport('ndjson')}
              disabled={exportingFormat !== null}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>
                {exportingFormat === 'ndjson' ? 'Exporting…' : 'NDJSON'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleExport('cef')}
              disabled={exportingFormat !== null}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>{exportingFormat === 'cef' ? 'Exporting…' : 'CEF'}</span>
            </button>

            <button
              type="button"
              onClick={() => void auditQuery.refetch()}
              disabled={auditQuery.isFetching}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <RefreshCw
                className={`size-3.5 ${auditQuery.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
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
