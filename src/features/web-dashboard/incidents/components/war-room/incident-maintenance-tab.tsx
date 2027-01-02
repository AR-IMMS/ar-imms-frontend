'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Lock, Play, Plus, Wrench } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useStartMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import {
  isMaintenanceApiUnavailable,
  useMaintenanceActivitiesByIds,
  useMaintenanceActivitiesQuery,
} from '@/hooks/maintenance/use-maintenance-queries';
import type { IncidentDetail } from '@/types/incident';
import type { MaintenanceActivity } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';
import {
  MaintenanceOutcomeBadge,
  MaintenanceStatusBadge,
} from '../shared/incident-badges';
import {
  IncidentEmptyState,
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { MaintenanceUnavailableNotice } from '../maintenance/maintenance-unavailable-notice';
import { MaintenanceChecklistRunner } from '../maintenance/maintenance-checklist-runner';
import type { MaintenanceActionModalRequest } from '../maintenance/maintenance-detail-drawer';
import {
  AbortCancelMaintenanceModal,
  CompleteMaintenanceModal,
  StartMaintenanceConfirmModal,
} from '../maintenance/maintenance-outcome-modals';

export function IncidentMaintenanceTab({
  detail,
  canReadMaintenance,
  canManageMaintenance,
  canExecuteMaintenance,
  onOpenCreateModal,
}: {
  detail: IncidentDetail;
  canReadMaintenance: boolean;
  canManageMaintenance: boolean;
  canExecuteMaintenance: boolean;
  onOpenCreateModal: () => void;
}) {
  const listQuery = useMaintenanceActivitiesQuery(
    { incident_id: detail.incident_id },
    canReadMaintenance
  );
  const byIdQueries = useMaintenanceActivitiesByIds(
    detail.maintenance_activity_ids,
    canReadMaintenance
  );
  const startMutation = useStartMaintenanceActivityMutation();
  const { getKeyFor, resetKey } = useIdempotentKey();
  const [actionModal, setActionModal] =
    useState<MaintenanceActionModalRequest | null>(null);

  const activities = useMemo(() => {
    const map = new Map<string, MaintenanceActivity>();
    for (const item of listQuery.data?.data ?? []) {
      map.set(item.activity_id, item);
    }
    for (const q of byIdQueries) {
      if (q.data) {
        map.set(q.data.activity_id, q.data);
      }
    }
    return Array.from(map.values());
  }, [byIdQueries, listQuery.data?.data]);

  const isBackendPending =
    listQuery.isError && isMaintenanceApiUnavailable(listQuery.error);
  const isLoading =
    listQuery.isLoading ||
    (!isBackendPending && byIdQueries.some((q) => q.isLoading));

  const handleStart = (activity: MaintenanceActivity) => {
    if (activity.requires_asset_lock) {
      setActionModal({ type: 'start-confirm', activity });
      return;
    }
    const idempotencyKey = getKeyFor(`warroom-start:${activity.activity_id}`);
    startMutation.mutate(
      { activityId: activity.activity_id, idempotencyKey },
      { onSuccess: resetKey }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-1 px-4 py-2.5 text-xs">
        <span className="text-muted-foreground">
          {detail.ticket_id
            ? `Linked to Flow 04 Ticket #${detail.ticket_id}. Creating an Activity from INVESTIGATING automatically transitions Incident to REMEDIATING.`
            : 'Prepare and promote a Flow 04 Ticket first to initiate Maintenance Activities (BR-01).'}
        </span>

        {canManageMaintenance ? (
          <button
            type="button"
            disabled={!detail.ticket_id || isBackendPending}
            title={
              isBackendPending
                ? 'Maintenance Activities API pending backend (ISSUE-B3-05)'
                : undefined
            }
            onClick={onOpenCreateModal}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Create Maintenance Activity</span>
          </button>
        ) : null}
      </div>

      {isBackendPending ? (
        <MaintenanceUnavailableNotice
          onRetry={() => void listQuery.refetch()}
          isRetrying={listQuery.isFetching}
        />
      ) : listQuery.isError ? (
        <IncidentErrorState
          error={listQuery.error}
          fallbackMessage="Unable to load linked Maintenance Activities."
          onRetry={() => void listQuery.refetch()}
          isRetrying={listQuery.isFetching}
        />
      ) : isLoading ? (
        <IncidentTableSkeleton rows={3} />
      ) : activities.length === 0 ? (
        <IncidentEmptyState
          icon={Wrench}
          title="No Maintenance Activities linked"
          description="Create a Maintenance Activity from this Incident's linked Ticket or convert the AI SRE checklist draft."
        />
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => (
            <section
              key={activity.activity_id}
              className="overflow-hidden rounded-lg border border-border bg-surface-1"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2/80 px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyableUserId value={activity.activity_id} size="xs" />
                    <MaintenanceStatusBadge status={activity.status} />
                    <MaintenanceOutcomeBadge outcome={activity.outcome} />
                    {activity.requires_asset_lock ? (
                      <span className="inline-flex items-center gap-1 rounded border border-amber/40 bg-amber/12 px-2 py-0.5 font-mono text-xs font-medium text-amber">
                        <Lock className="size-3" aria-hidden="true" />
                        <span>Asset Lock</span>
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {activity.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activity.status === 'PLANNED' && canExecuteMaintenance ? (
                    <button
                      type="button"
                      disabled={startMutation.isPending}
                      onClick={() => handleStart(activity)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      <Play className="size-3.5" aria-hidden="true" />
                      <span>Start</span>
                    </button>
                  ) : null}
                  {activity.status === 'PLANNED' && canManageMaintenance ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({ type: 'cancel', activity })
                      }
                      className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground hover:bg-surface-3"
                    >
                      Cancel
                    </button>
                  ) : null}
                  {activity.status === 'IN_PROGRESS' &&
                  canExecuteMaintenance ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({ type: 'complete', activity })
                      }
                      className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      Complete
                    </button>
                  ) : null}
                  {activity.status === 'IN_PROGRESS' && canManageMaintenance ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({ type: 'abort', activity })
                      }
                      className="inline-flex h-8 cursor-pointer items-center rounded-md border border-critical/40 bg-critical/10 px-2.5 text-xs font-medium text-critical hover:bg-critical/15"
                    >
                      Abort
                    </button>
                  ) : null}
                  <Link
                    href={INCIDENT_ROUTES.maintenanceActivity(
                      activity.activity_id
                    )}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-primary hover:bg-surface-2"
                  >
                    <span>Workbench</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </header>

              <div className="p-4">
                <MaintenanceChecklistRunner
                  activity={activity}
                  canExecuteMaintenance={canExecuteMaintenance}
                />
              </div>
            </section>
          ))}
        </div>
      )}

      {actionModal?.type === 'start-confirm' ? (
        <StartMaintenanceConfirmModal
          activity={actionModal.activity}
          onClose={() => setActionModal(null)}
        />
      ) : null}
      {actionModal?.type === 'complete' ? (
        <CompleteMaintenanceModal
          activity={actionModal.activity}
          onClose={() => setActionModal(null)}
        />
      ) : null}
      {actionModal?.type === 'abort' || actionModal?.type === 'cancel' ? (
        <AbortCancelMaintenanceModal
          activity={actionModal.activity}
          mode={actionModal.type}
          onClose={() => setActionModal(null)}
        />
      ) : null}
    </div>
  );
}
