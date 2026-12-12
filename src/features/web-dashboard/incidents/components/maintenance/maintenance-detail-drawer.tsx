'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowUpRight, Play, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useStartMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import { useMaintenanceActivityDetailQuery } from '@/hooks/maintenance/use-maintenance-queries';
import type { MaintenanceActivity } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import { formatUtcTimestamp } from '../../lib/incident-formatters';
import {
  MaintenanceOutcomeBadge,
  MaintenanceStatusBadge,
} from '../shared/incident-badges';
import {
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { MaintenanceChecklistRunner } from './maintenance-checklist-runner';

export type MaintenanceActionModalRequest = {
  type: 'complete' | 'abort' | 'cancel';
  activity: MaintenanceActivity;
};

export function MaintenanceDetailDrawer({
  activityId,
  canExecuteMaintenance,
  canManageMaintenance,
  hasExternalModalOpen,
  onClose,
  onOpenModal,
}: {
  activityId: string;
  canExecuteMaintenance: boolean;
  canManageMaintenance: boolean;
  hasExternalModalOpen: boolean;
  onClose: () => void;
  onOpenModal: (_req: MaintenanceActionModalRequest) => void;
}) {
  const detailQuery = useMaintenanceActivityDetailQuery(
    activityId,
    Boolean(activityId)
  );
  const startMutation = useStartMaintenanceActivityMutation();
  const { getKeyFor, resetKey } = useIdempotentKey();
  const activity = detailQuery.data;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !hasExternalModalOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hasExternalModalOpen, onClose]);

  const handleStart = () => {
    if (!activity) return;
    const idempotencyKey = getKeyFor(`start:${activity.activity_id}`);
    startMutation.mutate(
      { activityId: activity.activity_id, idempotencyKey },
      { onSuccess: resetKey }
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 light:bg-slate-900/25"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Maintenance activity execution drawer"
        className="relative z-10 flex h-full w-full max-w-[620px] flex-col border-l border-border bg-background shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-surface-1 px-5 py-4">
          <div className="min-w-0 space-y-1.5">
            <CopyableUserId value={activityId} size="xs" />
            <h2 className="text-base font-semibold text-foreground text-balance">
              {activity?.title ?? 'Loading activity…'}
            </h2>
            {activity ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <MaintenanceStatusBadge status={activity.status} />
                <MaintenanceOutcomeBadge outcome={activity.outcome} />
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close maintenance drawer"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        {activity ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface-2/60 px-5 py-2.5">
            {activity.status === 'PLANNED' && canExecuteMaintenance ? (
              <button
                type="button"
                disabled={startMutation.isPending}
                onClick={handleStart}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Play className="size-3.5" aria-hidden="true" />
                <span>
                  {startMutation.isPending ? 'Starting…' : 'Start Activity'}
                </span>
              </button>
            ) : null}

            {activity.status === 'PLANNED' && canManageMaintenance ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'cancel', activity })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground hover:bg-surface-2"
              >
                Cancel Planned Work
              </button>
            ) : null}

            {activity.status === 'IN_PROGRESS' && canExecuteMaintenance ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenModal({ type: 'complete', activity })}
                  className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  Complete Activity
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal({ type: 'abort', activity })}
                  className="inline-flex h-8 cursor-pointer items-center rounded-md border border-critical/40 bg-critical/10 px-3 text-xs font-medium text-critical hover:bg-critical/15"
                >
                  Abort Activity
                </button>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {detailQuery.isError ? (
            <IncidentErrorState
              error={detailQuery.error}
              fallbackMessage="Could not load maintenance activity."
              onRetry={() => void detailQuery.refetch()}
              isRetrying={detailQuery.isFetching}
            />
          ) : detailQuery.isLoading || !activity ? (
            <IncidentTableSkeleton rows={4} />
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-1 p-4 text-xs">
                <div>
                  <dt className="text-muted-foreground">Flow 04 Ticket</dt>
                  <dd className="mt-0.5 font-mono">
                    <Link
                      href={INCIDENT_ROUTES.ticketDetail(activity.ticket_id)}
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <span>#{activity.ticket_id}</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Linked Incident</dt>
                  <dd className="mt-0.5 font-mono">
                    {activity.incident_id ? (
                      <Link
                        href={INCIDENT_ROUTES.detail(activity.incident_id)}
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <span>{activity.incident_id}</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Manual Ticket</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Runbook Ref</dt>
                  <dd className="mt-0.5 font-mono text-foreground">
                    {activity.runbook_ref ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Updated</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-foreground">
                    {formatUtcTimestamp(activity.updated_at)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Affected Asset IDs</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5 font-mono">
                    {activity.asset_ids.map((id) => (
                      <span
                        key={id}
                        className="rounded border border-border bg-surface-2 px-2 py-0.5 text-foreground"
                      >
                        {id}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Execution Checklist ({activity.checklist.filter((s) => s.status === 'DONE').length}
                  /{activity.checklist.length} done)
                </h3>
                <MaintenanceChecklistRunner
                  activity={activity}
                  canExecuteMaintenance={canExecuteMaintenance}
                />
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
