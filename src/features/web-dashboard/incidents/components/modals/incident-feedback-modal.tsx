'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useSubmitIncidentFeedbackMutation } from '@/hooks/incidents/use-incident-mutations';
import {
  INCIDENT_FEEDBACK_LABELS,
  type IncidentFeedbackLabel,
} from '@/types/incident';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { INCIDENT_FEEDBACK_LABEL_META } from '../../lib/incident-constants';

const TEXTAREA_CLS =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function IncidentFeedbackModal({
  incidentId,
  defaultInvestigationId,
  onClose,
}: {
  incidentId: string;
  defaultInvestigationId?: string | null;
  onClose: () => void;
}) {
  const [label, setLabel] = useState<IncidentFeedbackLabel>('accurate');
  const [confirmedRootCause, setConfirmedRootCause] = useState('');
  const [effectiveStepsInput, setEffectiveStepsInput] = useState('');
  const [verifiedByEngineer, setVerifiedByEngineer] = useState(false);
  const [notes, setNotes] = useState('');
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useSubmitIncidentFeedbackMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const effectiveSteps = effectiveStepsInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 50)
      .map((line) => line.slice(0, 500));

    const trimmedRootCause = confirmedRootCause.trim();
    const trimmedNotes = notes.trim();
    const idempotencyKey = getKeyFor(
      `feedback:${incidentId}:${defaultInvestigationId ?? ''}:${label}:${verifiedByEngineer}:${trimmedRootCause}:${effectiveSteps.join('|')}`
    );

    mutation.mutate(
      {
        incidentId,
        payload: {
          investigation_id: defaultInvestigationId ?? null,
          label,
          confirmed_root_cause: trimmedRootCause || null,
          ...(effectiveSteps.length > 0
            ? { effective_steps: effectiveSteps }
            : {}),
          verified_by_engineer: verifiedByEngineer,
          notes: trimmedNotes || null,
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
      maxWidth="max-w-xl"
      title="Submit AI SRE Feedback"
    >
      <form
        onSubmit={handleSubmit}
        className="custom-scrollbar space-y-4 overflow-y-auto p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-xs text-muted-foreground">
          <span>Incident: {incidentId}</span>
          {defaultInvestigationId ? (
            <span>Run: {defaultInvestigationId}</span>
          ) : null}
        </div>

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-foreground">
            Investigation Verdict *
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {INCIDENT_FEEDBACK_LABELS.map((option) => {
              const selected = label === option;
              const meta = INCIDENT_FEEDBACK_LABEL_META[option];
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 text-xs transition-colors ${
                    selected
                      ? 'border-primary/45 bg-primary/10 text-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                  }`}
                >
                  <input
                    type="radio"
                    name="feedback_label"
                    value={option}
                    checked={selected}
                    onChange={() => setLabel(option)}
                    className="mt-0.5 accent-primary"
                  />
                  <div className="space-y-0.5">
                    <div className="font-semibold text-foreground">
                      {meta.label}
                    </div>
                    <div className="text-muted-foreground">
                      {meta.description}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label
            htmlFor="feedback-root-cause"
            className="block text-xs font-medium text-foreground"
          >
            Confirmed Root Cause (optional)
          </label>
          <textarea
            id="feedback-root-cause"
            rows={2}
            maxLength={2000}
            value={confirmedRootCause}
            onChange={(e) => setConfirmedRootCause(e.target.value)}
            placeholder="Describe the actual root cause verified during triage."
            className={TEXTAREA_CLS}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="feedback-effective-steps"
            className="block text-xs font-medium text-foreground"
          >
            Effective Remediation Steps (one per line, optional)
          </label>
          <textarea
            id="feedback-effective-steps"
            rows={3}
            value={effectiveStepsInput}
            onChange={(e) => setEffectiveStepsInput(e.target.value)}
            placeholder={
              'Raised container memory limit to 2Gi\nRestarted edge-worker pod'
            }
            className={`${TEXTAREA_CLS} font-mono`}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface-2/60 p-3 text-xs">
          <input
            type="checkbox"
            checked={verifiedByEngineer}
            onChange={(e) => setVerifiedByEngineer(e.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="leading-relaxed text-foreground">
            Verified by engineer — promotes this case into Qdrant{' '}
            <span className="font-mono">incident_cases</span> for future AI
            retrieval.
          </span>
        </label>

        <div className="space-y-1.5">
          <label
            htmlFor="feedback-notes"
            className="block text-xs font-medium text-foreground"
          >
            Additional Notes (optional)
          </label>
          <textarea
            id="feedback-notes"
            rows={2}
            maxLength={4000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Context for evaluation or runbook improvements."
            className={TEXTAREA_CLS}
          />
        </div>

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
            {mutation.isPending ? 'Submitting…' : 'Submit Feedback'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
