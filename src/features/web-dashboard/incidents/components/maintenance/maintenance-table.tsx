'use client';

import Link from 'next/link';
import { ArrowUpRight, Lock, Wrench } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Tooltip } from '@/components/common/tooltip';
import type { MaintenanceActivity } from '@/types/maintenance';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  formatRelativeTime,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import { countCompletedMaintenanceSteps } from '../../lib/maintenance-helpers';
import {
  MaintenanceOutcomeBadge,
  MaintenanceStatusBadge,
} from '../shared/incident-badges';
import {
  IncidentEmptyState,
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';

export function MaintenanceActivityTable({
  activities,
  selectedActivityId,
  isLoading,
  isError,
  error,
  isFetching,
  onRetry,
  onSelect,
}: {
  activities: MaintenanceActivity[];
  selectedActivityId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
  onSelect: (_activityId: string) => void;
}) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <IncidentErrorState
          error={error}
          fallbackMessage="Unable to load Maintenance Activities."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <IncidentTableSkeleton rows={5} />
      ) : activities.length === 0 ? (
        <IncidentEmptyState
          icon={Wrench}
          title="No maintenance activities found"
          description="Maintenance Activities originate from Flow 04 Tickets (or AI SRE checklist drafts reviewed by an operator)."
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-surface-2 font-mono font-semibold uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3.5 py-2.5">Activity</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5">Outcome</th>
                <th className="px-3.5 py-2.5">Ticket</th>
                <th className="px-3.5 py-2.5">Incident</th>
                <th className="px-3.5 py-2.5 text-right">Steps</th>
                <th className="px-3.5 py-2.5 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activities.map((act) => {
                const doneSteps = countCompletedMaintenanceSteps(act.steps);
                const isSelected = selectedActivityId === act.activity_id;

                return (
                  <tr
                    key={act.activity_id}
                    onClick={() => onSelect(act.activity_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary/8 hover:bg-primary/12'
                        : 'hover:bg-surface-2/60'
                    }`}
                  >
                    <td className="px-3.5 py-2.5 align-top">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">
                            {act.title}
                          </span>
                          {act.requires_asset_lock ? (
                            <span className="inline-flex items-center gap-1 rounded border border-amber/40 bg-amber/12 px-1.5 py-0.5 font-mono text-xs font-medium text-amber">
                              <Lock className="size-3" aria-hidden="true" />
                              <span>Asset Lock</span>
                            </span>
                          ) : null}
                        </div>
                        <CopyableUserId value={act.activity_id} size="xs" />
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 align-top">
                      <MaintenanceStatusBadge status={act.status} />
                    </td>
                    <td className="px-3.5 py-2.5 align-top">
                      <MaintenanceOutcomeBadge outcome={act.outcome} />
                    </td>
                    <td
                      className="px-3.5 py-2.5 align-top font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={INCIDENT_ROUTES.ticketDetail(act.ticket_id)}
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <span>#{act.ticket_id}</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </td>
                    <td
                      className="px-3.5 py-2.5 align-top font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {act.incident_id ? (
                        <Link
                          href={INCIDENT_ROUTES.detail(act.incident_id)}
                          className="text-primary hover:underline"
                        >
                          {act.incident_id}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-right font-mono tabular-nums text-foreground">
                      {doneSteps}/{act.steps.length}
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-right font-mono tabular-nums text-muted-foreground">
                      <Tooltip
                        enabled
                        content={formatUtcTimestamp(act.updated_at)}
                      >
                        <span>{formatRelativeTime(act.updated_at)}</span>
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
