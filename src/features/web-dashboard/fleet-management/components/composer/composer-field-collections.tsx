'use client';

import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { FLEET_COMPOSER_INPUT_CLASS } from '../../lib/fleet-composer-constants';
import { BooleanField, FieldShell } from './composer-field-primitives';

interface PrimitiveBase {
  label: string;
  required?: boolean;
  hint?: string;
  warning?: string;
}

export function KeyValueField({
  value,
  onChange,
  ...base
}: PrimitiveBase & {
  value: Record<string, string>;
  onChange: (_next: Record<string, string> | undefined) => void;
}) {
  const entries = Object.entries(value);

  function commit(next: Array<[string, string]>) {
    onChange(next.length > 0 ? Object.fromEntries(next) : undefined);
  }

  return (
    <FieldShell {...base}>
      <div className="space-y-1.5">
        {entries.map(([key, val], index) => (
          <div key={index} className="flex items-center gap-1.5">
            <input
              aria-label={`${base.label} key`}
              value={key}
              onChange={(event) =>
                commit(
                  entries.map((entry, i) =>
                    i === index ? [event.target.value, entry[1]] : entry
                  )
                )
              }
              className={FLEET_COMPOSER_INPUT_CLASS}
            />
            <input
              aria-label={`${base.label} value`}
              value={val}
              onChange={(event) =>
                commit(
                  entries.map((entry, i) =>
                    i === index ? [entry[0], event.target.value] : entry
                  )
                )
              }
              className={FLEET_COMPOSER_INPUT_CLASS}
            />
            <button
              type="button"
              aria-label={`Remove ${key}`}
              onClick={() => commit(entries.filter((_, i) => i !== index))}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => commit([...entries, ['', '']])}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add entry</span>
        </button>
      </div>
    </FieldShell>
  );
}

export function ToggleGridField({
  value,
  keys,
  onChange,
  label,
}: {
  label: string;
  keys: string[];
  value: Record<string, unknown>;
  onChange: (_next: Record<string, unknown> | undefined) => void;
}) {
  function toggle(key: string, enabled: boolean) {
    const next = { ...value };
    if (enabled) {
      next[key] = {};
    } else {
      delete next[key];
    }
    onChange(Object.keys(next).length > 0 ? next : undefined);
  }

  return (
    <FieldShell label={label}>
      <div className="grid grid-cols-2 gap-2 rounded-md border border-border bg-background p-2.5">
        {keys.map((key) => (
          <BooleanField
            key={key}
            label={key}
            value={key in value}
            onChange={(enabled) => toggle(key, enabled)}
          />
        ))}
      </div>
    </FieldShell>
  );
}

export function JsonField({
  value,
  onChange,
  ...base
}: PrimitiveBase & {
  value: unknown;
  onChange: (_next: Record<string, unknown> | undefined) => void;
}) {
  const id = useId();
  const [text, setText] = useState(
    value === undefined ? '' : JSON.stringify(value, null, 2)
  );
  const [error, setError] = useState<string | null>(null);

  return (
    <FieldShell {...base} htmlFor={id} warning={error ?? base.warning}>
      <textarea
        id={id}
        rows={4}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (!event.target.value.trim()) {
            setError(null);
            onChange(undefined);
            return;
          }
          try {
            const parsed: unknown = JSON.parse(event.target.value);
            if (
              typeof parsed === 'object' &&
              parsed !== null &&
              !Array.isArray(parsed)
            ) {
              setError(null);
              onChange(parsed as Record<string, unknown>);
            } else {
              setError('Value must be a JSON object.');
            }
          } catch {
            setError('Invalid JSON — changes are not applied yet.');
          }
        }}
        className="custom-scrollbar w-full rounded-md border border-input bg-background p-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </FieldShell>
  );
}
