'use client';

import { useState, type FormEvent } from 'react';
import { Info } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useCompleteMaintenanceActivityMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import {
  MAINTENANCE_OUTCOMES,
  type MaintenanceActivity,
  type MaintenanceOutcome,
} from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { MAINTENANCE_OUTCOME_META } from '../../lib/incident-domain-constants';

export function CompleteMaintenanceModal({
  activity,
  onClose,
}: {
  activity: MaintenanceActivity;
  onClose: () => void;
}) {
  const [outcome, setOutcome] = useState<MaintenanceOutcome>('RESOLVED');
  const [summary, setSummary] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useCompleteMaintenanceActivityMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedSummary = summary.trim();
    if (!trimmedSummary) {
      setError('Enter a truthful completion summary (BR-07, BR-08).');
      return;
    }

    const evidenceRefs = Array.from(
      new Set(
        evidenceInput
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );

    setError(null);
    const idempotencyKey = getKeyFor(
      `complete:${activity.activity_id}:${outcome}:${trimmedSummary}:${evidenceRefs.join('|')}`
    );

    mutation.mutate(
      {
        activityId: activity.activity_id,
        payload: {
          outcome,
          summary: trimmedSummary,
          ...(evidenceRefs.length > 0 ? { evidence_refs: evidenceRefs } : {}),
        },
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
      isPending={mutation.isPending}
      maxWidth="max-w-lg"
      title="Complete Maintenance Activity"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="flex items-start gap-2 rounded-md border border-border bg-surface-2 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Completing this activity records maintenance results only (BR-08 /
            BR-11); it does not auto-resolve the Incident or close Ticket #
            {activity.ticket_id}.
          </span>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-foreground">
            Recorded Outcome *
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {MAINTENANCE_OUTCOMES.map((opt) => {
              const selected = outcome === opt;
              return (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
                    selected
                      ? 'border-primary/45 bg-primary/10 font-semibold text-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                  }`}
                >
                  <input
                    type="radio"
                    name="maintenance_outcome"
                    value={opt}
                    checked={selected}
                    onChange={() => setOutcome(opt)}
                    className="accent-primary"
                  />
                  <span>{MAINTENANCE_OUTCOME_META[opt].label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label
            htmlFor="complete-maint-summary"
            className="block text-xs font-medium text-foreground"
          >
            Outcome Summary *
          </label>
          <textarea
            id="complete-maint-summary"
            rows={3}
            maxLength={4000}
            value={summary}
            onChange={(e) => {
              setSummary(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Adjusted container memory limit to 2Gi and restarted worker; awaiting alert hold check."
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="complete-maint-evidence"
            className="block text-xs font-medium text-foreground"
          >
            Evidence Refs (comma-separated, optional)
          </label>
          <input
            id="complete-maint-evidence"
            type="text"
            value={evidenceInput}
            onChange={(e) => setEvidenceInput(e.target.value)}
            placeholder="qr:srv-win-01, loki:restart-ok"
            className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {error ? (
          <p role="alert" className="text-xs text-critical">
            {error}
          </p>
        ) : null}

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
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? 'Completing…' : 'Complete Activity'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
