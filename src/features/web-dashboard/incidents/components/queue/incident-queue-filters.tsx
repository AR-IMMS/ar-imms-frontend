'use client';

import { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import {
  useDefaultDataCenterQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  type IncidentSeverity,
  type IncidentStatus,
  type ListIncidentsParams,
} from '@/types/incident';
import {
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
} from '../../lib/incident-constants';

export interface IncidentQueueFiltersValue {
  status: IncidentStatus | 'ALL';
  severity: IncidentSeverity | 'ALL';
  siteId: string;
  assetRef: string;
  search: string;
}

export const INITIAL_INCIDENT_FILTERS: IncidentQueueFiltersValue = {
  status: 'ALL',
  severity: 'ALL',
  siteId: '',
  assetRef: '',
  search: '',
};

export function parseInitialIncidentFilters(
  searchParams: URLSearchParams
): IncidentQueueFiltersValue {
  const rawStatus = searchParams.get('status');
  const rawSeverity = searchParams.get('severity');
  return {
    ...INITIAL_INCIDENT_FILTERS,
    status:
      rawStatus && (INCIDENT_STATUSES as readonly string[]).includes(rawStatus)
        ? (rawStatus as IncidentStatus)
        : 'ALL',
    severity:
      rawSeverity &&
      (INCIDENT_SEVERITIES as readonly string[]).includes(rawSeverity)
        ? (rawSeverity as IncidentSeverity)
        : 'ALL',
    siteId: searchParams.get('site_id') ?? '',
    assetRef: searchParams.get('asset_ref') ?? '',
  };
}

export function toListIncidentsParams(
  filters: IncidentQueueFiltersValue
): Omit<ListIncidentsParams, 'cursor' | 'page_size'> {
  return {
    ...(filters.status !== 'ALL' ? { status: filters.status } : {}),
    ...(filters.severity !== 'ALL' ? { severity: filters.severity } : {}),
    ...(filters.siteId.trim() ? { site_id: filters.siteId.trim() } : {}),
    ...(filters.assetRef.trim() ? { asset_ref: filters.assetRef.trim() } : {}),
  };
}

export function IncidentQueueFilters({
  value,
  canReadAssetTopology,
  onChange,
  onReset,
}: {
  value: IncidentQueueFiltersValue;
  canReadAssetTopology: boolean;
  onChange: (_next: IncidentQueueFiltersValue) => void;
  onReset: () => void;
}) {
  const dcQuery = useDefaultDataCenterQuery(canReadAssetTopology);
  const dcId = dcQuery.data?.data?.id ?? '';
  const sitesQuery = useSitesQuery(dcId, undefined, Boolean(dcId));

  const siteOptions = useMemo(
    () => sitesQuery.data?.data ?? [],
    [sitesQuery.data?.data]
  );

  const hasActiveFilter =
    value.status !== 'ALL' ||
    value.severity !== 'ALL' ||
    value.siteId.trim().length > 0 ||
    value.assetRef.trim().length > 0 ||
    value.search.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] flex-1 max-w-xs">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search incidents in current view"
          value={value.search}
          onChange={(e) => onChange({ ...value, search: e.target.value })}
          placeholder="Search title, ID, or asset_ref…"
          className="h-9 w-full rounded-md border border-input bg-surface-1 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <select
        aria-label="Filter by status"
        value={value.status}
        onChange={(e) =>
          onChange({
            ...value,
            status: e.target.value as IncidentStatus | 'ALL',
          })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="ALL">Status: All</option>
        {INCIDENT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {INCIDENT_STATUS_META[status].label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by severity"
        value={value.severity}
        onChange={(e) =>
          onChange({
            ...value,
            severity: e.target.value as IncidentSeverity | 'ALL',
          })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="ALL">Severity: All</option>
        {INCIDENT_SEVERITIES.map((severity) => (
          <option key={severity} value={severity}>
            {INCIDENT_SEVERITY_META[severity].label}
          </option>
        ))}
      </select>

      {siteOptions.length > 0 ? (
        <select
          aria-label="Filter by site"
          value={value.siteId}
          onChange={(e) => onChange({ ...value, siteId: e.target.value })}
          className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Site: All</option>
          {siteOptions.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          aria-label="Filter by site ID"
          value={value.siteId}
          onChange={(e) => onChange({ ...value, siteId: e.target.value })}
          placeholder="site_id…"
          className="h-9 w-36 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      )}

      <input
        type="text"
        aria-label="Filter by asset_ref"
        value={value.assetRef}
        onChange={(e) => onChange({ ...value, assetRef: e.target.value })}
        placeholder="asset_ref (e.g. asset:node-01)"
        className="h-9 w-52 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      {hasActiveFilter ? (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      ) : null}
    </div>
  );
}
