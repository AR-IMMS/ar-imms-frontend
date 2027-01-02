'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useConfirmIncidentMutation,
  useDismissIncidentMutation,
} from '@/hooks/incidents/use-incident-mutations';
import type { IncidentSummary } from '@/types/incident';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { IncidentSeverityBadge, IncidentStatusBadge } from '../shared/incident-badges';

export type CandidateReviewMode = 'confirm' | 'dismiss';

export function ConfirmDismissIncidentModal({
  incident,
  mode,
  onClose,
}: {
  incident: IncidentSummary;
  mode: CandidateReviewMode;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();

  const confirmMutation = useConfirmIncidentMutation();
  const dismissMutation = useDismissIncidentMutation();
  const isPending = confirmMutation.isPending || dismissMutation.isPending;

  const isConfirm = mode === 'confirm';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();

    if (!isConfirm && !trimmed) {
      setValidationError('Enter a reason for dismissing this candidate.');
      return;
    }

    setValidationError(null);
    const idempotencyKey = getKeyFor(
      `${mode}:${incident.incident_id}:${trimmed}`
    );

    if (isConfirm) {
      confirmMutation.mutate(
        {
          incidentId: incident.incident_id,
          payload: trimmed ? { reason: trimmed } : {},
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

    dismissMutation.mutate(
      {
        incidentId: incident.incident_id,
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
        isConfirm
          ? 'Confirm Incident Candidate'
          : 'Dismiss Incident Candidate'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="rounded-md border border-border bg-surface-2 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-muted-foreground">
              {incident.incident_id}
            </span>
            <div className="flex items-center gap-1.5">
              <IncidentSeverityBadge
                severity={incident.severity}
                derivedSeverity={incident.derived_severity}
              />
              <IncidentStatusBadge status={incident.status} />
            </div>
          </div>
          <p className="text-sm font-medium text-foreground">{incident.title}</p>
          <p className="text-xs text-muted-foreground">
            {isConfirm
              ? 'Confirming promotes this candidate to OPEN and dispatches the read-only AI SRE investigation (F3-BR-05). No Ticket is auto-created.'
              : 'Dismissing closes this candidate as non-actionable while preserving the decision and reason in the audit log.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="candidate-review-reason"
            className="block text-xs font-medium text-foreground"
          >
            {isConfirm ? 'Operator note (optional)' : 'Dismissal reason *'}
          </label>
          <textarea
            id="candidate-review-reason"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={
              isConfirm
                ? 'Confirmed burst alerts impacting rack-a1 workloads.'
                : 'Planned maintenance window; synthetic spike expected.'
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
            className={`inline-flex h-9 cursor-pointer items-center rounded-md px-4 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
              isConfirm
                ? 'bg-primary text-primary-foreground'
                : 'bg-destructive text-destructive-foreground'
            }`}
          >
            {isPending
              ? isConfirm
                ? 'Confirming…'
                : 'Dismissing…'
              : isConfirm
                ? 'Confirm & Dispatch AI SRE'
                : 'Dismiss Candidate'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
