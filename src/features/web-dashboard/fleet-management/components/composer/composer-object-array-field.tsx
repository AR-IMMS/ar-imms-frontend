'use client';

import type { ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import type { ConfigRecord } from '../../lib/fleet-composer-values';

interface ObjectArrayFieldProps {
  label: string;
  required: boolean;
  value: ConfigRecord[];
  onChange: (_next: ConfigRecord[] | undefined) => void;
  renderItemFields: (
    _item: ConfigRecord,
    _onItemChange: (_next: ConfigRecord) => void
  ) => ReactNode;
}

export function ObjectArrayField({
  label,
  required,
  value,
  onChange,
  renderItemFields,
}: ObjectArrayFieldProps) {
  const commit = (next: ConfigRecord[]) =>
    onChange(next.length > 0 ? next : undefined);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-muted-foreground">
          {label}
          {required ? <span className="text-critical"> *</span> : null}
        </span>
        <button
          type="button"
          onClick={() => commit([...value, {}])}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add item</span>
        </button>
      </div>
      {value.map((item, index) => (
        <div
          key={index}
          className="space-y-3 rounded-md border border-border bg-background p-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              #{index + 1}
            </span>
            <button
              type="button"
              aria-label={`Remove ${label} item ${index + 1}`}
              onClick={() => commit(value.filter((_, i) => i !== index))}
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          {renderItemFields(item, (next) =>
            commit(value.map((entry, i) => (i === index ? next : entry)))
          )}
        </div>
      ))}
    </div>
  );
}
