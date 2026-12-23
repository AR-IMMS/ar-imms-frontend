'use client';

import { AlertTriangle, Lock } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useStartMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import type { MaintenanceActivity } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';

export function StartMaintenanceConfirmModal({
  activity,
  onClose,
}: {
  activity: MaintenanceActivity;
  onClose: () => void;
}) {
  const mutation = useStartMaintenanceActivityMutation();
  const { getKeyFor, resetKey } = useIdempotentKey();

  const handleConfirm = () => {
    const idempotencyKey = getKeyFor(`start:${activity.activity_id}`);
    mutation.mutate(
      { activityId: activity.activity_id, idempotencyKey },
      {
        onSuccess: () => {
          resetKey();
          onClose();
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={onClose}
      isPending={mutation.isPending}
      maxWidth="max-w-lg"
      title="Start Maintenance Activity"
    >
      <div className="space-y-4 p-6 text-xs">
        <div className="flex items-start gap-2.5 rounded-md border border-amber/40 bg-amber/10 p-3.5 text-amber">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold">
              Asset Lock enabled — referenced assets will move to MAINTENANCE
            </p>
            <p className="text-foreground/90">
              Starting this activity suppresses alerts on the locked assets
              until completion. Aborting later does <strong>not</strong>{' '}
              auto-unlock them — you must unlock manually in Asset Management.
            </p>
          </div>
        </div>

        <dl className="divide-y divide-border rounded-md border border-border bg-background">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Activity</dt>
            <dd className="font-medium text-foreground">{activity.title}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Activity ID</dt>
            <dd className="font-mono text-foreground">
              {activity.activity_id}
            </dd>
          </div>
          <div className="space-y-1.5 px-3.5 py-2.5">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Lock className="size-3.5 text-amber" aria-hidden="true" />
              <span>Assets to Lock ({activity.asset_ids.length})</span>
            </dt>
            <dd className="flex flex-wrap gap-1.5 font-mono">
              {activity.asset_ids.map((assetId) => (
                <span
                  key={assetId}
                  className="rounded border border-border bg-surface-2 px-2 py-0.5 text-foreground"
                >
                  {assetId}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={handleConfirm}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-amber px-4 text-xs font-semibold text-amber-foreground hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? 'Starting…' : 'Lock Assets & Start'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
