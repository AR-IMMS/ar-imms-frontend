'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { CreateMaintenanceStepInput } from '@/types/maintenance';

export function MaintenanceChecklistBuilder({
  steps,
  onChange,
}: {
  steps: CreateMaintenanceStepInput[];
  onChange: (_steps: CreateMaintenanceStepInput[]) => void;
}) {
  const handleAdd = () => {
    onChange([
      ...steps,
      { step_id: `step-${steps.length + 1}`, title: '', runbook_ref: null },
    ]);
  };

  const handleRemove = (index: number) => {
    onChange(steps.filter((_, idx) => idx !== index));
  };

  const handlePatch = (
    index: number,
    patch: Partial<CreateMaintenanceStepInput>
  ) => {
    onChange(
      steps.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          Checklist Steps ({steps.length}){' '}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground hover:bg-surface-3"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add Step</span>
        </button>
      </div>

      {steps.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-background px-3 py-3 text-center text-xs text-muted-foreground">
          No steps added. You can create an activity with zero steps or add
          verification steps above.
        </p>
      ) : (
        <div className="space-y-2">
          {steps.map((step, index) => (
            <div
              key={index}
              className="space-y-2 rounded-md border border-border bg-surface-2/60 p-2.5"
            >
              <div className="grid grid-cols-[100px_1fr_auto] items-center gap-2">
                <input
                  type="text"
                  aria-label={`Step ${index + 1} ID`}
                  value={step.step_id ?? ''}
                  onChange={(e) =>
                    handlePatch(index, { step_id: e.target.value })
                  }
                  placeholder="step-1"
                  className="h-8 rounded border border-input bg-background px-2 font-mono text-xs text-foreground"
                />
                <input
                  type="text"
                  aria-label={`Step ${index + 1} title`}
                  value={step.title}
                  onChange={(e) =>
                    handlePatch(index, { title: e.target.value })
                  }
                  placeholder="Describe verification or corrective step"
                  className="h-8 rounded border border-input bg-background px-2.5 text-xs text-foreground"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove step ${index + 1}`}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-border bg-surface-1 text-muted-foreground hover:text-critical"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <input
                type="text"
                aria-label={`Step ${index + 1} runbook ref`}
                value={step.runbook_ref ?? ''}
                onChange={(e) =>
                  handlePatch(index, {
                    runbook_ref: e.target.value || null,
                  })
                }
                placeholder="Runbook ref (optional, e.g. runbooks/oom-recovery.md)"
                className="h-8 w-full rounded border border-input bg-background px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
