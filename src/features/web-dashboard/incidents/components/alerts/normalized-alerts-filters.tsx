'use client';

import { ShieldAlert, X } from 'lucide-react';
import {
  ALERT_STATUSES,
  LINK_STATUSES,
  SIGNAL_CLASSES,
  type AlertStatus,
  type LinkStatus,
  type ListNormalizedAlertsParams,
  type SignalClass,
} from '@/types/incident';
import {
  ALERT_STATUS_META,
  LINK_STATUS_META,
  SIGNAL_CLASS_META,
} from '../../lib/incident-constants';

export interface NormalizedAlertsFiltersValue {
  status: AlertStatus | 'ALL';
  linkStatus: LinkStatus | 'ALL';
  signalClass: SignalClass | 'ALL';
  assetRef: string;
  incidentId: string;
}

export const INITIAL_ALERT_FILTERS: NormalizedAlertsFiltersValue = {
  status: 'ALL',
  linkStatus: 'ALL',
  signalClass: 'ALL',
  assetRef: '',
  incidentId: '',
};

export function toListAlertsParams(
  filters: NormalizedAlertsFiltersValue
): Omit<ListNormalizedAlertsParams, 'cursor' | 'page_size'> {
  return {
    ...(filters.status !== 'ALL' ? { status: filters.status } : {}),
    ...(filters.linkStatus !== 'ALL'
      ? { link_status: filters.linkStatus }
      : {}),
    ...(filters.signalClass !== 'ALL'
      ? { signal_class: filters.signalClass }
      : {}),
    ...(filters.assetRef.trim() ? { asset_ref: filters.assetRef.trim() } : {}),
    ...(filters.incidentId.trim()
      ? { incident_id: filters.incidentId.trim() }
      : {}),
  };
}

export function NormalizedAlertsFilters({
  value,
  onChange,
  onReset,
}: {
  value: NormalizedAlertsFiltersValue;
  onChange: (_next: NormalizedAlertsFiltersValue) => void;
  onReset: () => void;
}) {
  const unresolvedOnly = value.linkStatus === 'UNRESOLVED';
  const hasActiveFilter =
    value.status !== 'ALL' ||
    value.linkStatus !== 'ALL' ||
    value.signalClass !== 'ALL' ||
    value.assetRef.trim().length > 0 ||
    value.incidentId.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={unresolvedOnly}
        onClick={() =>
          onChange({
            ...value,
            linkStatus: unresolvedOnly ? 'ALL' : 'UNRESOLVED',
          })
        }
        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          unresolvedOnly
            ? 'border-amber/45 bg-amber/15 text-amber'
            : 'border-border bg-surface-1 text-foreground hover:bg-surface-2'
        }`}
      >
        <ShieldAlert className="size-3.5" aria-hidden="true" />
        <span>Unresolved Asset Links Only</span>
      </button>

      <select
        aria-label="Filter alerts by status"
        value={value.status}
        onChange={(e) =>
          onChange({ ...value, status: e.target.value as AlertStatus | 'ALL' })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="ALL">Alert Status: All</option>
        {ALERT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {ALERT_STATUS_META[status].label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter alerts by link status"
        value={value.linkStatus}
        onChange={(e) =>
          onChange({
            ...value,
            linkStatus: e.target.value as LinkStatus | 'ALL',
          })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="ALL">Link Status: All</option>
        {LINK_STATUSES.map((linkStatus) => (
          <option key={linkStatus} value={linkStatus}>
            {LINK_STATUS_META[linkStatus].label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter alerts by signal class"
        value={value.signalClass}
        onChange={(e) =>
          onChange({
            ...value,
            signalClass: e.target.value as SignalClass | 'ALL',
          })
        }
        className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="ALL">Signal Class: All</option>
        {SIGNAL_CLASSES.map((signalClass) => (
          <option key={signalClass} value={signalClass}>
            {SIGNAL_CLASS_META[signalClass].label}
          </option>
        ))}
      </select>

      <input
        type="text"
        aria-label="Filter alerts by asset_ref"
        value={value.assetRef}
        onChange={(e) => onChange({ ...value, assetRef: e.target.value })}
        placeholder="asset_ref…"
        className="h-9 w-44 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      <input
        type="text"
        aria-label="Filter alerts by incident_id"
        value={value.incidentId}
        onChange={(e) => onChange({ ...value, incidentId: e.target.value })}
        placeholder="incident_id…"
        className="h-9 w-44 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
