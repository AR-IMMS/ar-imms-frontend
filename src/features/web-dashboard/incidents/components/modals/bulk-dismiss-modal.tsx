'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useBulkDismissIncidentsMutation } from '@/hooks/incidents/use-incident-mutations';
import type { BulkDismissIncidentsResponse } from '@/types/incident';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';

export function BulkDismissCandidatesModal({
  incidentIds,
  onCompleted,
  onClose,
}: {
  incidentIds: string[];
  onCompleted: () => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkDismissIncidentsResponse | null>(
    null
  );
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useBulkDismissIncidentsMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('A dismissal reason is required for audit trail.');
      return;
    }
    setError(null);
    const idempotencyKey = getKeyFor(
      `bulk-dismiss:${incidentIds.slice().sort().join(',')}:${trimmed}`
    );

    mutation.mutate(
      {
        payload: {
          incident_ids: incidentIds,
          reason: trimmed,
        },
        idempotencyKey,
      },
      {
        onSuccess: (res) => {
          resetKey();
          if (res.skipped_count > 0) {
            setResult(res);
          } else {
            onCompleted();
            onClose();
          }
        },
      }
    );
  };

  return (
    <ModalLayout
      title={`Bulk Dismiss ${incidentIds.length} Candidate(s)`}
      isPending={mutation.isPending}
      onClose={onClose}
      maxWidth="max-w-lg"
    >
      <p className="mb-3 text-xs text-muted-foreground">
        Only CANDIDATE incidents can be dismissed. Confirmed or resolved records
        are safely skipped.
      </p>
      {result ? (
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            Dismissed{' '}
            <strong className="font-mono text-neon-green">
              {result.dismissed_count}
            </strong>{' '}
            candidate(s); skipped{' '}
            <strong className="font-mono text-amber">
              {result.skipped_count}
            </strong>
            .
          </p>
          <ul className="max-h-48 space-y-1.5 overflow-auto rounded-md border border-border bg-surface-2/60 p-3 text-xs">
            {result.skipped.map((item) => (
              <li
                key={item.incident_id}
                className="flex flex-col gap-0.5 border-b border-border/60 pb-1.5 last:border-b-0 last:pb-0"
              >
                <span className="font-mono text-amber">
                  {item.incident_id} · {item.code}
                </span>
                <span className="text-muted-foreground">{item.message}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onCompleted();
                onClose();
              }}
              className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="bulk-dismiss-reason"
              className="block text-xs font-medium text-foreground"
            >
              Dismissal reason
            </label>
            <p
              id="bulk-dismiss-reason-hint"
              className="text-xs text-muted-foreground"
            >
              Recorded in audit trail for all dismissed candidates (max 1000
              characters).
            </p>
            <textarea
              id="bulk-dismiss-reason"
              rows={3}
              maxLength={1000}
              required
              aria-describedby="bulk-dismiss-reason-hint"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Expected maintenance noise during patch verification"
              className="w-full rounded-md border border-input bg-surface-1 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {error ? (
              <p role="alert" className="text-xs text-critical">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex h-9 cursor-pointer items-center rounded-md border border-amber/50 bg-amber/15 px-3.5 text-xs font-semibold text-amber transition-colors hover:bg-amber/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {mutation.isPending
                ? 'Dismissing…'
                : `Dismiss ${incidentIds.length} Candidate(s)`}
            </button>
          </div>
        </form>
      )}
    </ModalLayout>
  );
}
