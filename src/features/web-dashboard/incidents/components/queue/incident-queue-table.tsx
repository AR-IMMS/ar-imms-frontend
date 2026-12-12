'use client';

import Link from 'next/link';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Tooltip } from '@/components/common/tooltip';
import type { IncidentSummary } from '@/types/incident';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  formatRelativeTime,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
  RecoveryObservedBadge,
} from '../shared/incident-badges';
import {
  IncidentEmptyState,
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';

interface IncidentQueueTableProps {
  incidents: IncidentSummary[];
  selectedIncidentId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
  onSelectIncident: (_incidentId: string) => void;
}

export function IncidentQueueTable({
  incidents,
  selectedIncidentId,
  isLoading,
  isError,
  error,
  isFetching,
  onRetry,
  onSelectIncident,
}: IncidentQueueTableProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <IncidentErrorState
          error={error}
          fallbackMessage="Unable to load incidents. Verify your incident:read permission and backend connectivity."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <IncidentTableSkeleton rows={6} />
      ) : incidents.length === 0 ? (
        <IncidentEmptyState
          icon={ShieldAlert}
          title="No incidents match this queue view"
          description="Incoming Grafana alerts are deduplicated and grouped into Incident Candidates automatically, or adjust active filters to inspect historical records."
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-3.5 py-2.5">
                  Severity
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Incident
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  State
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Root Asset & Scope
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Alerts
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Ticket
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Updated
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {incidents.map((incident) => {
                const isSelected = selectedIncidentId === incident.incident_id;
                const extraAssetCount = Math.max(
                  0,
                  incident.asset_refs.length -
                    (incident.root_asset_ref ? 1 : 0)
                );

                return (
                  <tr
                    key={incident.incident_id}
                    tabIndex={0}
                    aria-selected={isSelected}
                    onClick={() => onSelectIncident(incident.incident_id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectIncident(incident.incident_id);
                      }
                    }}
                    className={`cursor-pointer transition-colors focus-visible:bg-surface-2/80 focus-visible:outline-none ${
                      isSelected
                        ? 'bg-primary/8 hover:bg-primary/12'
                        : 'hover:bg-surface-2/60'
                    }`}
                  >
                    <td className="px-3.5 py-2.5 align-top">
                      <IncidentSeverityBadge
                        severity={incident.severity}
                        derivedSeverity={incident.derived_severity}
                      />
                    </td>
                    <td className="px-3.5 py-2.5 align-top">
                      <div className="max-w-md space-y-1">
                        <div className="font-medium text-foreground">
                          {incident.title}
                        </div>
                        <CopyableUserId
                          value={incident.incident_id}
                          size="xs"
                        />
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <IncidentStatusBadge status={incident.status} />
                        <RecoveryObservedBadge
                          observed={incident.recovery_observed}
                        />
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 align-top">
                      <div className="space-y-0.5 font-mono">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <span>{incident.root_asset_ref ?? 'Unassigned'}</span>
                          {extraAssetCount > 0 ? (
                            <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                              +{extraAssetCount}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-muted-foreground">
                          {[incident.site_id, incident.room_id]
                            .filter(Boolean)
                            .join(' / ') || 'Scope pending'}
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-right font-mono tabular-nums text-foreground">
                      {incident.alert_count}
                    </td>
                    <td
                      className="px-3.5 py-2.5 align-top font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {incident.ticket_id ? (
                        <Link
                          href={INCIDENT_ROUTES.ticketDetail(
                            incident.ticket_id
                          )}
                          className="inline-flex items-center gap-1 text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>#{incident.ticket_id}</span>
                          <ArrowUpRight
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-right font-mono tabular-nums text-muted-foreground">
                      <Tooltip
                        enabled
                        content={formatUtcTimestamp(incident.updated_at)}
                      >
                        <span>{formatRelativeTime(incident.updated_at)}</span>
                      </Tooltip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
