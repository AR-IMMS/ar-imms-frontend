'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useCloseIncidentMutation,
  useResolveIncidentMutation,
} from '@/hooks/incidents/use-incident-mutations';
import type { IncidentSummary } from '@/types/incident';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { RecoveryObservedBadge } from '../shared/incident-badges';

export type IncidentCompletionMode = 'resolve' | 'close';

export function ResolveCloseIncidentModal({
  incident,
  mode,
  onClose,
}: {
  incident: IncidentSummary;
  mode: IncidentCompletionMode;
  onClose: () => void;
}) {
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();

  const resolveMutation = useResolveIncidentMutation();
  const closeMutation = useCloseIncidentMutation();
  const isPending = resolveMutation.isPending || closeMutation.isPending;

  const isResolve = mode === 'resolve';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = note.trim();

    if (isResolve && !trimmed) {
      setValidationError(
        'Enter a resolution summary before resolving this incident.'
      );
      return;
    }

    setValidationError(null);
    const idempotencyKey = getKeyFor(
      `${mode}:${incident.incident_id}:${trimmed}`
    );

    if (isResolve) {
      resolveMutation.mutate(
        {
          incidentId: incident.incident_id,
          payload: { resolution_summary: trimmed },
          idempotencyKey,
        },
        {
          onSuccess: () => {
            resetKey();
            onClose();
          },
        }
      );
      return;
    }

    closeMutation.mutate(
      {
        incidentId: incident.incident_id,
        payload: trimmed ? { closure_note: trimmed } : {},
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
      title={isResolve ? 'Resolve Incident' : 'Close Incident & Archive'}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="rounded-md border border-border bg-surface-2 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-muted-foreground">
              {incident.incident_id}
            </span>
            <RecoveryObservedBadge observed={incident.recovery_observed} />
          </div>
          <p className="text-sm font-medium text-foreground">
            {incident.title}
          </p>
          <p className="text-xs text-muted-foreground">
            {isResolve
              ? 'Transitions OPEN / INVESTIGATING / REMEDIATING / VERIFYING -> RESOLVED (BR-11). Resolution requires explicit human verification; linked Tickets remain owned by Flow 04.'
              : 'Transitions RESOLVED -> CLOSED, emits an Audit record, and persists the episode to Data Platform L0 for offline evaluation & learning.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="incident-completion-note"
            className="block text-xs font-medium text-foreground"
          >
            {isResolve ? 'Resolution summary *' : 'Closure note (optional)'}
          </label>
          <textarea
            id="incident-completion-note"
            rows={4}
            maxLength={2000}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={
              isResolve
                ? 'Memory limit increased and container restarted; OOM alerts cleared and metrics fresh for 60s.'
                : 'Post-incident review completed; linked ticket #1042 closed.'
            }
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {validationError ? (
            <p role="alert" className="text-xs text-critical">
              {validationError}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {isPending
              ? isResolve
                ? 'Resolving…'
                : 'Closing…'
              : isResolve
                ? 'Mark Resolved'
                : 'Close Incident'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
