'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { CreateMaintenanceChecklistItemInput } from '@/types/maintenance';

export function MaintenanceChecklistBuilder({
  steps,
  onChange,
}: {
  steps: CreateMaintenanceChecklistItemInput[];
  onChange: (_steps: CreateMaintenanceChecklistItemInput[]) => void;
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
    patch: Partial<CreateMaintenanceChecklistItemInput>
  ) => {
    onChange(
      steps.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          Checklist Steps ({steps.length}) *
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

      <div className="space-y-2">
        {steps.map((step, index) => (
          <div
            key={index}
            className="grid grid-cols-[100px_1fr_auto] items-center gap-2 rounded-md border border-border bg-surface-2/60 p-2"
          >
            <input
              type="text"
              aria-label={`Step ${index + 1} ID`}
              value={step.step_id}
              onChange={(e) => handlePatch(index, { step_id: e.target.value })}
              placeholder="step-1"
              className="h-8 rounded border border-input bg-background px-2 font-mono text-xs text-foreground"
            />
            <input
              type="text"
              aria-label={`Step ${index + 1} title`}
              value={step.title}
              onChange={(e) => handlePatch(index, { title: e.target.value })}
              placeholder="Describe verification or corrective step"
              className="h-8 rounded border border-input bg-background px-2.5 text-xs text-foreground"
            />
            <button
              type="button"
              disabled={steps.length <= 1}
              onClick={() => handleRemove(index)}
              aria-label={`Remove step ${index + 1}`}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-border bg-surface-1 text-muted-foreground hover:text-critical disabled:opacity-40"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
