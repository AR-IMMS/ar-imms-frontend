'use client';

import Link from 'next/link';
import { Fragment, useState } from 'react';
import { BellOff, ChevronDown, ChevronRight } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Tooltip } from '@/components/common/tooltip';
import type { NormalizedAlert } from '@/types/incident';
import { type AssetNameMap } from '../../lib/incident-asset-display';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  formatRelativeTime,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import {
  AlertStatusBadge,
  IncidentAssetPill,
  IncidentSeverityBadge,
  LinkStatusBadge,
  SignalClassBadge,
} from '../shared/incident-badges';
import {
  IncidentEmptyState,
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';

interface NormalizedAlertsTableProps {
  alerts: NormalizedAlert[];
  assetNameMap?: AssetNameMap;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  isFetching?: boolean;
  onRetry?: () => void;
  hideIncidentColumn?: boolean;
}

export function NormalizedAlertsTable({
  alerts,
  assetNameMap = {},
  isLoading = false,
  isError = false,
  error,
  isFetching = false,
  onRetry,
  hideIncidentColumn = false,
}: NormalizedAlertsTableProps) {
  const [expandedAlertIds, setExpandedAlertIds] = useState<string[]>([]);

  const toggleExpand = (alertId: string) => {
    setExpandedAlertIds((prev) =>
      prev.includes(alertId)
        ? prev.filter((id) => id !== alertId)
        : [...prev, alertId]
    );
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError && onRetry ? (
        <IncidentErrorState
          error={error}
          fallbackMessage="Unable to load normalized alerts."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <IncidentTableSkeleton rows={5} />
      ) : alerts.length === 0 ? (
        <IncidentEmptyState
          icon={BellOff}
          title="No normalized alerts found"
          description="Grafana Alerting signals matching these filters will appear here once ingested and correlated."
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-9 px-2.5 py-2.5">
                  <span className="sr-only">Expand labels</span>
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Status / Severity
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Rule & Signal Class
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Asset Link
                </th>
                {!hideIncidentColumn ? (
                  <th scope="col" className="px-3 py-2.5">
                    Incident
                  </th>
                ) : null}
                <th scope="col" className="px-3 py-2.5 text-right">
                  Count
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Last Seen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {alerts.map((alert) => {
                const isExpanded = expandedAlertIds.includes(alert.alert_id);
                const labelEntries = Object.entries(alert.labels);
                const colSpan = hideIncidentColumn ? 6 : 7;

                return (
                  <Fragment key={alert.alert_id}>
                    <tr
                      onClick={() => toggleExpand(alert.alert_id)}
                      className="cursor-pointer transition-colors hover:bg-surface-2/60"
                    >
                      <td className="px-2.5 py-2.5 align-top text-muted-foreground">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Collapse labels for ${alert.rule_uid}`
                              : `Expand labels for ${alert.rule_uid}`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(alert.alert_id);
                          }}
                          className="inline-flex size-6 items-center justify-center rounded hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {isExpanded ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AlertStatusBadge status={alert.status} />
                          <IncidentSeverityBadge severity={alert.severity} />
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-medium text-foreground">
                              {alert.rule_uid}
                            </span>
                            <SignalClassBadge
                              signalClass={alert.signal_class}
                            />
                          </div>
                          {alert.signal_class === 'availability' ? (
                            <div className="text-xs text-amber">
                              Availability signal — cannot be sole root cause
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="space-y-1">
                          <LinkStatusBadge linkStatus={alert.link_status} />
                          <div>
                            {alert.asset_ref ? (
                              <IncidentAssetPill
                                assetRef={alert.asset_ref}
                                assetNameMap={assetNameMap}
                              />
                            ) : (
                              <span className="font-mono text-muted-foreground">
                                No verified asset mapping
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      {!hideIncidentColumn ? (
                        <td
                          className="px-3 py-2.5 align-top font-mono"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {alert.incident_id ? (
                            <Link
                              href={INCIDENT_ROUTES.detail(alert.incident_id)}
                              className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {alert.incident_id}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      ) : null}
                      <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums text-foreground">
                        ×{alert.occurrence_count}
                      </td>
                      <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums text-muted-foreground">
                        <Tooltip
                          enabled
                          content={formatUtcTimestamp(alert.last_seen_at)}
                        >
                          <span>{formatRelativeTime(alert.last_seen_at)}</span>
                        </Tooltip>
                      </td>
                    </tr>

                    {isExpanded ? (
                      <tr className="bg-surface-2/40">
                        <td colSpan={colSpan} className="px-4 py-3">
                          <div className="space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-center gap-4 font-mono text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <span>Fingerprint:</span>
                                <CopyableUserId
                                  value={alert.fingerprint}
                                  size="xs"
                                />
                              </div>
                              <span>
                                Starts: {formatUtcTimestamp(alert.starts_at)}
                              </span>
                              {alert.ends_at ? (
                                <span>
                                  Ends: {formatUtcTimestamp(alert.ends_at)}
                                </span>
                              ) : null}
                            </div>

                            {labelEntries.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {labelEntries.map(([key, val]) => (
                                  <span
                                    key={key}
                                    className="inline-flex items-center gap-1 rounded border border-border bg-surface-1 px-2 py-0.5 font-mono text-xs"
                                  >
                                    <span className="text-muted-foreground">
                                      {key}=
                                    </span>
                                    <span className="text-foreground">
                                      {val}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">
                                No Grafana alert labels attached.
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
