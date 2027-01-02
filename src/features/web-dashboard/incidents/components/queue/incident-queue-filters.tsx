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
  type IncidentSortOption,
  type IncidentStatus,
  type ListIncidentsParams,
} from '@/types/incident';
import {
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
} from '../../lib/incident-constants';

const SORT_OPTIONS: ReadonlyArray<{
  value: IncidentSortOption;
  label: string;
}> = [
  { value: 'severity_desc', label: 'Sort: Severity ↓' },
  { value: 'opened_at_desc', label: 'Sort: Newest opened' },
  { value: 'updated_at_desc', label: 'Sort: Recently updated' },
  { value: 'incident_id_asc', label: 'Sort: Incident ID' },
];

export interface IncidentQueueFiltersValue {
  status: IncidentStatus | 'ALL';
  severity: IncidentSeverity | 'ALL';
  siteId: string;
  rackId: string;
  assetRef: string;
  search: string;
  sort: IncidentSortOption;
}

export const INITIAL_INCIDENT_FILTERS: IncidentQueueFiltersValue = {
  status: 'ALL',
  severity: 'ALL',
  siteId: '',
  rackId: '',
  assetRef: '',
  search: '',
  sort: 'severity_desc',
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
    rackId: searchParams.get('rack_id') ?? '',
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
    ...(filters.rackId.trim() ? { rack_id: filters.rackId.trim() } : {}),
    ...(filters.assetRef.trim() ? { asset_ref: filters.assetRef.trim() } : {}),
    sort: filters.sort,
  };
}

export function IncidentQueueFilters({
  value,
  canReadAssetTopology,
  selectedCandidateCount = 0,
  canManageIncidents = false,
  onOpenBulkDismiss,
  onChange,
  onReset,
}: {
  value: IncidentQueueFiltersValue;
  canReadAssetTopology: boolean;
  selectedCandidateCount?: number;
  canManageIncidents?: boolean;
  onOpenBulkDismiss?: () => void;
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
    value.rackId.trim().length > 0 ||
    value.assetRef.trim().length > 0 ||
    value.search.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[200px] flex-1 max-w-xs">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search incidents in current view"
          value={value.search}
          onChange={(e) => onChange({ ...value, search: e.target.value })}
          placeholder="Search incidents, assets, racks…"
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
          className="h-9 w-28 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      )}

      <select
        aria-label="Sort incidents"
        value={value.sort}
        onChange={(e) =>
          onChange({ ...value, sort: e.target.value as IncidentSortOption })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {value.rackId.trim() ? (
        <button
          type="button"
          onClick={() => onChange({ ...value, rackId: '' })}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 font-mono text-xs text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Rack: {value.rackId}</span>
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}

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

      {canManageIncidents && selectedCandidateCount > 0 && onOpenBulkDismiss ? (
        <button
          type="button"
          onClick={onOpenBulkDismiss}
          className="ml-auto inline-flex h-9 cursor-pointer items-center rounded-md border border-amber/50 bg-amber/15 px-3 text-xs font-semibold text-amber transition-colors hover:bg-amber/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Bulk Dismiss ({selectedCandidateCount})
        </button>
      ) : null}
    </div>
  );
}
