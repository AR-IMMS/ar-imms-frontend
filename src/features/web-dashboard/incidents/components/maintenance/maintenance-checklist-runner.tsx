'use client';

import { useState, type FormEvent } from 'react';
import { Check, PencilLine } from 'lucide-react';
import { useRecordMaintenanceStepMutation } from '@/hooks/maintenance/use-maintenance-mutations';
import {
  MAINTENANCE_STEP_RESULT_STATUSES,
  type MaintenanceActivity,
  type MaintenanceChecklistStep,
  type MaintenanceStepResultStatus,
} from '@/types/maintenance';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { MaintenanceStepStatusBadge } from '../shared/incident-badges';

function StepRecordForm({
  activityId,
  step,
  onDone,
}: {
  activityId: string;
  step: MaintenanceChecklistStep;
  onDone: () => void;
}) {
  const [status, setStatus] = useState<MaintenanceStepResultStatus>(
    step.status === 'PENDING' ? 'DONE' : step.status
  );
  const [note, setNote] = useState(step.note ?? '');
  const [evidenceInput, setEvidenceInput] = useState(
    (step.evidence_refs ?? []).join(', ')
  );
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useRecordMaintenanceStepMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedNote = note.trim();
    const evidenceRefs = Array.from(
      new Set(
        evidenceInput
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
    const idempotencyKey = getKeyFor(
      `step:${activityId}:${step.step_id}:${status}:${trimmedNote}:${evidenceRefs.join('|')}`
    );

    mutation.mutate(
      {
        activityId,
        stepId: step.step_id,
        payload: {
          status,
          ...(trimmedNote ? { note: trimmedNote } : {}),
          ...(evidenceRefs.length > 0 ? { evidence_refs: evidenceRefs } : {}),
        },
        idempotencyKey,
      },
      {
        onSuccess: () => {
          resetKey();
          onDone();
        },
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-2.5 rounded-md border border-border bg-surface-2 p-3 text-xs"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-foreground">Result:</span>
        {MAINTENANCE_STEP_RESULT_STATUSES.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={status === opt}
            onClick={() => setStatus(opt)}
            className={`h-7 cursor-pointer rounded border px-2.5 font-mono text-xs font-medium ${
              status === opt
                ? 'border-primary/45 bg-primary/12 text-primary'
                : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        maxLength={2000}
        aria-label={`Execution note for ${step.step_id}`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Observation or verification notes (optional)"
        className="w-full rounded border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
      />

      <input
        type="text"
        aria-label={`Evidence refs for ${step.step_id}`}
        value={evidenceInput}
        onChange={(e) => setEvidenceInput(e.target.value)}
        placeholder="Evidence refs comma-separated (optional)"
        className="h-8 w-full rounded border border-input bg-background px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
      />

      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={onDone}
          className="h-7 cursor-pointer rounded border border-border bg-surface-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          <Check className="size-3.5" aria-hidden="true" />
          <span>{mutation.isPending ? 'Saving…' : 'Save Step'}</span>
        </button>
      </div>
    </form>
  );
}

export function MaintenanceChecklistRunner({
  activity,
  canExecuteMaintenance,
}: {
  activity: MaintenanceActivity;
  canExecuteMaintenance: boolean;
}) {
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const canRecordSteps =
    canExecuteMaintenance && activity.status === 'IN_PROGRESS';

  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-surface-1">
      {activity.checklist.map((step, index) => {
        const isEditing = canRecordSteps && editingStepId === step.step_id;

        return (
          <div key={step.step_id} className="p-3.5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {index + 1}. {step.step_id}
                  </span>
                  <span className="font-medium text-foreground">
                    {step.title}
                  </span>
                </div>
                {step.runbook_ref ? (
                  <div className="font-mono text-muted-foreground">
                    Runbook: {step.runbook_ref}
                  </div>
                ) : null}
                {step.note ? (
                  <p className="text-muted-foreground">Note: {step.note}</p>
                ) : null}
                {step.evidence_refs && step.evidence_refs.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {step.evidence_refs.map((ev) => (
                      <span
                        key={ev}
                        className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-muted-foreground"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <MaintenanceStepStatusBadge status={step.status} />
                {canRecordSteps && !isEditing ? (
                  <button
                    type="button"
                    onClick={() => setEditingStepId(step.step_id)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-2 text-xs font-medium text-foreground hover:bg-surface-3"
                  >
                    <PencilLine className="size-3" aria-hidden="true" />
                    <span>Record</span>
                  </button>
                ) : null}
              </div>
            </div>

            {isEditing ? (
              <StepRecordForm
                activityId={activity.activity_id}
                step={step}
                onDone={() => setEditingStepId(null)}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
