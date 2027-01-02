'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useCursorPagination } from '@/features/web-dashboard/fleet-management/hooks/useCursorPagination';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import { useNormalizedAlertsQuery } from '@/hooks/incidents/use-incident-queries';
import { useIncidentEventStream } from '@/hooks/incidents/use-incident-stream';
import {
  ALERT_STATUSES,
  LINK_STATUSES,
  SIGNAL_CLASSES,
  type AlertStatus,
  type LinkStatus,
  type NormalizedAlert,
  type SignalClass,
} from '@/types/incident';
import {
  INCIDENT_FALLBACK_POLL_MS,
  INCIDENT_PAGE_SIZE,
  INCIDENT_ROUTES,
} from '../../lib/incident-constants';
import { SseStatusPill } from '../shared/incident-badges';
import { IncidentCursorPagination } from '../shared/incident-state-views';
import {
  INITIAL_ALERT_FILTERS,
  NormalizedAlertsFilters,
  toListAlertsParams,
  type NormalizedAlertsFiltersValue,
} from './normalized-alerts-filters';
import { NormalizedAlertsTable } from './normalized-alerts-table';

const EMPTY_ALERTS: NormalizedAlert[] = [];

export default function NormalizedAlertsView() {
  const searchParams = useSearchParams();
  const permissions = useIncidentPermissions();
  const [filters, setFilters] = useState<NormalizedAlertsFiltersValue>(() => {
    const rawStatus = searchParams.get('status');
    const rawLinkStatus = searchParams.get('link_status');
    const rawSignalClass = searchParams.get('signal_class');
    return {
      ...INITIAL_ALERT_FILTERS,
      status:
        rawStatus && (ALERT_STATUSES as readonly string[]).includes(rawStatus)
          ? (rawStatus as AlertStatus)
          : 'ALL',
      linkStatus:
        rawLinkStatus &&
        (LINK_STATUSES as readonly string[]).includes(rawLinkStatus)
          ? (rawLinkStatus as LinkStatus)
          : 'ALL',
      signalClass:
        rawSignalClass &&
        (SIGNAL_CLASSES as readonly string[]).includes(rawSignalClass)
          ? (rawSignalClass as SignalClass)
          : 'ALL',
      assetRef: searchParams.get('asset_ref') ?? '',
      incidentId: searchParams.get('incident_id') ?? '',
    };
  });
  const pagination = useCursorPagination();
  const stream = useIncidentEventStream(permissions.canReadIncidents);

  const queryParams = useMemo(
    () => ({
      page_size: INCIDENT_PAGE_SIZE,
      ...(pagination.cursor ? { cursor: pagination.cursor } : {}),
      ...toListAlertsParams(filters),
    }),
    [filters, pagination.cursor]
  );

  const alertsQuery = useNormalizedAlertsQuery(
    queryParams,
    permissions.canReadAlerts,
    stream.isFallbackPolling ? INCIDENT_FALLBACK_POLL_MS : false
  );

  const alerts = alertsQuery.data?.data ?? EMPTY_ALERTS;
  const firingCount = useMemo(
    () => alerts.filter((a) => a.status === 'firing').length,
    [alerts]
  );
  const unresolvedCount = useMemo(
    () => alerts.filter((a) => a.link_status === 'UNRESOLVED').length,
    [alerts]
  );

  const handleFiltersChange = (next: NormalizedAlertsFiltersValue) => {
    setFilters(next);
    pagination.reset();
  };

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <div className="flex items-center gap-3">
          {permissions.canReadIncidents ? (
            <Link
              href={INCIDENT_ROUTES.queue}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Incidents</span>
            </Link>
          ) : null}
          <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
            Normalized Alerts
          </h1>
          {permissions.canReadIncidents ? (
            <SseStatusPill state={stream.connectionState} />
          ) : (
            <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              Manual Refresh
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-3 font-mono text-xs tabular-nums text-muted-foreground sm:flex">
            <span>
              Firing:{' '}
              <strong
                className={
                  firingCount > 0 ? 'text-critical' : 'text-foreground'
                }
              >
                {firingCount}
              </strong>
            </span>
            <span>
              Unresolved:{' '}
              <strong
                className={
                  unresolvedCount > 0 ? 'text-amber' : 'text-foreground'
                }
              >
                {unresolvedCount}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => void alertsQuery.refetch()}
            disabled={alertsQuery.isFetching}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${alertsQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-hidden p-5">
        <div className="shrink-0">
          <NormalizedAlertsFilters
            value={filters}
            onChange={handleFiltersChange}
            onReset={() => handleFiltersChange(INITIAL_ALERT_FILTERS)}
          />
        </div>

        <NormalizedAlertsTable
          alerts={alerts}
          isLoading={alertsQuery.isLoading}
          isError={alertsQuery.isError}
          error={alertsQuery.error}
          isFetching={alertsQuery.isFetching}
          onRetry={() => void alertsQuery.refetch()}
        />

        <div className="shrink-0">
          <IncidentCursorPagination
            pageIndex={pagination.pageIndex}
            itemCount={alerts.length}
            hasPrevious={pagination.hasPrevious}
            nextCursor={alertsQuery.data?.nextCursor}
            isLoading={alertsQuery.isLoading}
            isFetching={alertsQuery.isFetching}
            isError={alertsQuery.isError}
            onPrevious={pagination.goToPrevious}
            onNext={() => pagination.goToNext(alertsQuery.data?.nextCursor)}
          />
        </div>
      </div>
    </div>
  );
}
