'use client';

import Link from 'next/link';
import { ArrowUpRight, Eye, ShieldAlert, Sparkles } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Tooltip } from '@/components/common/tooltip';
import type { IncidentSummary } from '@/types/incident';
import {
  extractUnlinkedHostFromTitle,
  replaceAssetRefsInText,
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  formatRelativeTime,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import {
  IncidentAssetPill,
  IncidentRackPill,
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
  selectedCandidateIds: Set<string>;
  canManageIncidents: boolean;
  assetNameMap?: AssetNameMap;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
  onSelectIncident: (_incidentId: string) => void;
  onToggleCandidate: (_incidentId: string) => void;
  onToggleAllCandidates: (_candidateIds: string[]) => void;
  onQuickConfirm?: (_incident: IncidentSummary) => void;
  onQuickDismiss?: (_incident: IncidentSummary) => void;
  onAskAi?: (_incident: IncidentSummary) => void;
}

export function IncidentQueueTable({
  incidents,
  selectedIncidentId,
  selectedCandidateIds,
  canManageIncidents,
  assetNameMap = {},
  isLoading,
  isError,
  error,
  isFetching,
  onRetry,
  onSelectIncident,
  onToggleCandidate,
  onToggleAllCandidates,
  onQuickConfirm,
  onQuickDismiss,
  onAskAi,
}: IncidentQueueTableProps) {
  const visibleCandidateIds = incidents
    .filter((i) => i.status === 'CANDIDATE')
    .map((i) => i.incident_id);
  const allCandidatesSelected =
    visibleCandidateIds.length > 0 &&
    visibleCandidateIds.every((id) => selectedCandidateIds.has(id));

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
        <div
          tabIndex={0}
          role="region"
          aria-label="Incident queue table"
          className="custom-scrollbar flex-1 min-h-0 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <table className="w-full min-w-[820px] border-collapse text-left">
            <caption className="sr-only">Incident queue</caption>
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-10 px-3 py-2.5">
                  {canManageIncidents && visibleCandidateIds.length > 0 ? (
                    <input
                      type="checkbox"
                      aria-label="Select all visible candidate incidents"
                      checked={allCandidatesSelected}
                      onChange={() =>
                        onToggleAllCandidates(visibleCandidateIds)
                      }
                      className="size-3.5 cursor-pointer rounded border-border accent-primary"
                    />
                  ) : null}
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Severity
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Incident / Asset
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Status
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Ticket
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Alerts
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Opened
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {incidents.map((incident) => {
                const isSelected = selectedIncidentId === incident.incident_id;
                const isCandidate = incident.status === 'CANDIDATE';
                const isChecked = selectedCandidateIds.has(
                  incident.incident_id
                );
                const primaryAssetRef =
                  incident.root_asset_ref ?? incident.asset_refs?.[0] ?? null;
                const resolvedAsset = resolveAssetDisplayName(
                  primaryAssetRef,
                  assetNameMap
                );
                const displayTitle = replaceAssetRefsInText(
                  incident.title,
                  assetNameMap
                );
                const effectiveRackId =
                  incident.rack_id ?? resolvedAsset.rackId;
                const unlinkedHost = !primaryAssetRef
                  ? extractUnlinkedHostFromTitle(displayTitle)
                  : null;
                const extraAssetCount = Math.max(
                  0,
                  (incident.asset_refs?.length ?? 0) - (primaryAssetRef ? 1 : 0)
                );

                return (
                  <tr
                    key={incident.incident_id}
                    aria-selected={isSelected}
                    onClick={() => onSelectIncident(incident.incident_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary/10 hover:bg-primary/15'
                        : 'hover:bg-surface-2/60'
                    }`}
                  >
                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canManageIncidents && isCandidate ? (
                        <input
                          type="checkbox"
                          aria-label={`Select candidate ${incident.incident_id}`}
                          checked={isChecked}
                          onChange={() =>
                            onToggleCandidate(incident.incident_id)
                          }
                          className="size-3.5 cursor-pointer rounded border-border accent-primary"
                        />
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <IncidentSeverityBadge
                        severity={incident.severity}
                        derivedSeverity={incident.derived_severity}
                      />
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <div className="min-w-[280px] max-w-lg space-y-1">
                        <div className="font-medium text-foreground">
                          {displayTitle}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <IncidentAssetPill
                            assetRef={primaryAssetRef}
                            assetNameMap={assetNameMap}
                            fallbackHost={unlinkedHost}
                            extraCount={extraAssetCount}
                          />
                          <IncidentRackPill rackId={effectiveRackId} />
                          <span
                            aria-hidden="true"
                            className="text-muted-foreground/60"
                          >
                            ·
                          </span>
                          <CopyableUserId
                            value={incident.incident_id}
                            size="xs"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <IncidentStatusBadge status={incident.status} />
                        <RecoveryObservedBadge
                          observed={incident.recovery_observed}
                        />
                      </div>
                    </td>
                    <td
                      className="px-3 py-2.5 align-middle font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {incident.ticket_id ? (
                        <Link
                          href={INCIDENT_ROUTES.ticketDetail(
                            incident.ticket_id
                          )}
                          className="inline-flex items-center gap-0.5 text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>#{incident.ticket_id}</span>
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-middle text-right font-mono tabular-nums text-foreground">
                      {incident.alert_count}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 align-middle text-right font-mono tabular-nums text-muted-foreground">
                      <Tooltip
                        enabled
                        content={formatUtcTimestamp(incident.opened_at)}
                      >
                        <span>{formatRelativeTime(incident.opened_at)}</span>
                      </Tooltip>
                    </td>
                    <td
                      className="px-3 py-2.5 align-middle text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isCandidate && canManageIncidents ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickConfirm?.(incident)}
                            className="inline-flex h-7 cursor-pointer items-center rounded border border-neon-green/45 bg-neon-green/12 px-2 text-[11px] font-semibold text-neon-green transition-colors hover:bg-neon-green/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickDismiss?.(incident)}
                            className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {onAskAi ? (
                            <button
                              type="button"
                              aria-label={`Ask AI SRE about ${incident.incident_id}`}
                              onClick={() => onAskAi(incident)}
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-surface-2 text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <Sparkles
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                          <Link
                            href={INCIDENT_ROUTES.detail(incident.incident_id)}
                            aria-label={`View incident ${incident.incident_id}`}
                            className="inline-flex size-7 items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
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
