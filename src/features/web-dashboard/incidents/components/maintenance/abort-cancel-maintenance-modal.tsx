'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useAbortMaintenanceActivityMutation,
  useCancelMaintenanceActivityMutation,
} from '@/hooks/maintenance/use-maintenance-mutations';
import type { MaintenanceActivity } from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';

export function AbortCancelMaintenanceModal({
  activity,
  mode,
  onClose,
}: {
  activity: MaintenanceActivity;
  mode: 'abort' | 'cancel';
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();

  const abortMutation = useAbortMaintenanceActivityMutation();
  const cancelMutation = useCancelMaintenanceActivityMutation();
  const isPending = abortMutation.isPending || cancelMutation.isPending;
  const isAbort = mode === 'abort';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError(
        `Enter a reason before ${isAbort ? 'aborting' : 'cancelling'} this activity.`
      );
      return;
    }

    setError(null);
    const idempotencyKey = getKeyFor(
      `${mode}:${activity.activity_id}:${trimmed}`
    );
    const mutation = isAbort ? abortMutation : cancelMutation;

    mutation.mutate(
      {
        activityId: activity.activity_id,
        payload: { reason: trimmed },
        idempotencyKey,
      },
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
      isPending={isPending}
      maxWidth="max-w-lg"
      title={
        isAbort
          ? 'Abort In-Progress Maintenance (BR-13)'
          : 'Cancel Planned Maintenance'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="rounded-md border border-border bg-surface-2 p-3 text-xs space-y-1">
          <div className="font-mono text-muted-foreground">
            {activity.activity_id}
          </div>
          <div className="font-medium text-foreground">{activity.title}</div>
          <p className="text-muted-foreground">
            {isAbort
              ? `Stops execution (IN_PROGRESS -> ABORTED) and preserves safety concerns for operator escalation.${
                  activity.requires_asset_lock
                    ? ' Aborting does NOT automatically unlock assets from MAINTENANCE state.'
                    : ''
                }`
              : 'Cancels scheduled work (PLANNED -> CANCELLED) before execution begins. Never touches asset lifecycle state.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="abort-cancel-reason"
            className="block text-xs font-medium text-foreground"
          >
            {isAbort ? 'Abort reason *' : 'Cancellation reason *'}
          </label>
          <textarea
            id="abort-cancel-reason"
            rows={3}
            maxLength={2000}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              isAbort
                ? 'Target asset temperature exceeded safety threshold during verification.'
                : 'Superseded by updated runbook revision.'
            }
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {error ? (
            <p role="alert" className="text-xs text-critical">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-destructive px-4 text-xs font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-50"
          >
            {isPending
              ? 'Submitting…'
              : isAbort
                ? 'Abort Activity'
                : 'Cancel Activity'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
