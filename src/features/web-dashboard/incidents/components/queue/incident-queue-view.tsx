'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { BellRing, Network, RefreshCw } from 'lucide-react';
import { useCursorPagination } from '@/features/web-dashboard/fleet-management/hooks/useCursorPagination';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import { useIncidentsQuery } from '@/hooks/incidents/use-incident-queries';
import { useIncidentEventStream } from '@/hooks/incidents/use-incident-stream';
import type { IncidentSummary } from '@/types/incident';
import {
  INCIDENT_FALLBACK_POLL_MS,
  INCIDENT_PAGE_SIZE,
  INCIDENT_QUEUE_BUCKET_OPTIONS,
  INCIDENT_ROUTES,
  type IncidentQueueBucket,
} from '../../lib/incident-constants';
import { useIncidentStore } from '../../hooks/useIncidentStore';
import { SseStatusPill } from '../shared/incident-badges';
import { IncidentCursorPagination } from '../shared/incident-state-views';
import { ConfirmDismissIncidentModal } from '../modals/confirm-dismiss-modal';
import { OverrideIncidentSeverityModal } from '../modals/override-severity-modal';
import { ResolveCloseIncidentModal } from '../modals/resolve-close-modal';
import {
  INITIAL_INCIDENT_FILTERS,
  IncidentQueueFilters,
  parseInitialIncidentFilters,
  toListIncidentsParams,
  type IncidentQueueFiltersValue,
} from './incident-queue-filters';
import { IncidentQueueTable } from './incident-queue-table';
import {
  IncidentQuickDrawer,
  type QuickDrawerModalRequest,
} from './incident-quick-drawer';

const EMPTY_INCIDENTS: IncidentSummary[] = [];

export default function IncidentQueueView() {
  const searchParams = useSearchParams();
  const permissions = useIncidentPermissions();
  const [bucket, setBucket] = useState<IncidentQueueBucket>('all');
  const [filters, setFilters] = useState<IncidentQueueFiltersValue>(() =>
    parseInitialIncidentFilters(searchParams)
  );
  const [activeModal, setActiveModal] =
    useState<QuickDrawerModalRequest | null>(null);

  const selectedIncidentId = useIncidentStore((s) => s.selectedIncidentId);
  const setSelectedIncidentId = useIncidentStore(
    (s) => s.setSelectedIncidentId
  );

  const pagination = useCursorPagination();
  const stream = useIncidentEventStream(permissions.canReadIncidents);
  const bucketDef = INCIDENT_QUEUE_BUCKET_OPTIONS.find(
    (opt) => opt.key === bucket
  );

  const serverBucketStatus =
    filters.status === 'ALL' && bucketDef?.statuses?.length === 1
      ? bucketDef.statuses[0]
      : undefined;

  const queryParams = useMemo(
    () => ({
      page_size: INCIDENT_PAGE_SIZE,
      ...(pagination.cursor ? { cursor: pagination.cursor } : {}),
      ...toListIncidentsParams(filters),
      ...(serverBucketStatus ? { status: serverBucketStatus } : {}),
    }),
    [filters, pagination.cursor, serverBucketStatus]
  );

  const incidentsQuery = useIncidentsQuery(
    queryParams,
    permissions.canReadIncidents,
    stream.isFallbackPolling ? INCIDENT_FALLBACK_POLL_MS : false
  );

  const rawIncidents = incidentsQuery.data?.data ?? EMPTY_INCIDENTS;

  const visibleIncidents = useMemo(() => {
    const allowedStatuses = bucketDef?.statuses ?? null;
    const term = filters.search.trim().toLowerCase();

    return rawIncidents.filter((item) => {
      if (allowedStatuses && !allowedStatuses.includes(item.status)) {
        return false;
      }
      if (!term) return true;
      return (
        item.incident_id.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        (item.root_asset_ref ?? '').toLowerCase().includes(term)
      );
    });
  }, [bucketDef, filters.search, rawIncidents]);

  const candidateCount = useMemo(
    () => rawIncidents.filter((i) => i.status === 'CANDIDATE').length,
    [rawIncidents]
  );
  const criticalCount = useMemo(
    () =>
      rawIncidents.filter(
        (i) =>
          i.severity === 'CRITICAL' &&
          i.status !== 'CLOSED' &&
          i.status !== 'DISMISSED'
      ).length,
    [rawIncidents]
  );
  const recoveryCount = useMemo(
    () => rawIncidents.filter((i) => i.recovery_observed).length,
    [rawIncidents]
  );

  const handleFiltersChange = (next: IncidentQueueFiltersValue) => {
    setFilters(next);
    pagination.reset();
    setSelectedIncidentId(null);
  };

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
            Incident Queue
          </h1>
          <SseStatusPill state={stream.connectionState} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canReadAlerts ? (
            <Link
              href={INCIDENT_ROUTES.alerts}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BellRing className="size-3.5" aria-hidden="true" />
              <span>Live Alerts</span>
            </Link>
          ) : null}
          {permissions.canReadAssetGraph ? (
            <Link
              href={INCIDENT_ROUTES.graph}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Network className="size-3.5" aria-hidden="true" />
              <span>Asset Graph</span>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => void incidentsQuery.refetch()}
            disabled={incidentsQuery.isFetching}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${incidentsQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1/80 px-5 py-2">
        <nav
          aria-label="Incident queue triage buckets"
          className="flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface-2 p-0.5"
        >
          {INCIDENT_QUEUE_BUCKET_OPTIONS.map((option) => {
            const active = bucket === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setBucket(option.key);
                  pagination.reset();
                  setSelectedIncidentId(null);
                }}
                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-surface-1 text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{option.label}</span>
                {option.key === 'candidates' && candidateCount > 0 ? (
                  <span className="rounded bg-amber/15 px-1.5 font-mono text-xs tabular-nums text-amber">
                    {candidateCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-muted-foreground">
          <span>
            Critical active:{' '}
            <strong
              className={
                criticalCount > 0 ? 'text-critical' : 'text-foreground'
              }
            >
              {criticalCount}
            </strong>
          </span>
          <span>
            Recovery observed:{' '}
            <strong
              className={
                recoveryCount > 0 ? 'text-neon-green' : 'text-foreground'
              }
            >
              {recoveryCount}
            </strong>
          </span>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-hidden p-5">
        <div className="shrink-0">
          <IncidentQueueFilters
            value={filters}
            canReadAssetTopology={permissions.canReadAssetGraph}
            onChange={handleFiltersChange}
            onReset={() => handleFiltersChange(INITIAL_INCIDENT_FILTERS)}
          />
        </div>

        <IncidentQueueTable
          incidents={visibleIncidents}
          selectedIncidentId={selectedIncidentId}
          isLoading={incidentsQuery.isLoading}
          isError={incidentsQuery.isError}
          error={incidentsQuery.error}
          isFetching={incidentsQuery.isFetching}
          onRetry={() => void incidentsQuery.refetch()}
          onSelectIncident={setSelectedIncidentId}
        />

        <div className="shrink-0">
          <IncidentCursorPagination
            pageIndex={pagination.pageIndex}
            itemCount={visibleIncidents.length}
            hasPrevious={pagination.hasPrevious}
            nextCursor={incidentsQuery.data?.nextCursor}
            isLoading={incidentsQuery.isLoading}
            isFetching={incidentsQuery.isFetching}
            isError={incidentsQuery.isError}
            onPrevious={pagination.goToPrevious}
            onNext={() => pagination.goToNext(incidentsQuery.data?.nextCursor)}
          />
        </div>
      </div>

      {selectedIncidentId ? (
        <IncidentQuickDrawer
          incidentId={selectedIncidentId}
          canManageIncidents={permissions.canManageIncidents}
          hasExternalModalOpen={Boolean(activeModal)}
          onClose={() => setSelectedIncidentId(null)}
          onOpenModal={setActiveModal}
        />
      ) : null}

      {activeModal?.type === 'confirm' || activeModal?.type === 'dismiss' ? (
        <ConfirmDismissIncidentModal
          incident={activeModal.incident}
          mode={activeModal.type}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      {activeModal?.type === 'severity' ? (
        <OverrideIncidentSeverityModal
          incident={activeModal.incident}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      {activeModal?.type === 'resolve' || activeModal?.type === 'close' ? (
        <ResolveCloseIncidentModal
          incident={activeModal.incident}
          mode={activeModal.type}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}
