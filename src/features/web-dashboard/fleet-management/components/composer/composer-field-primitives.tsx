'use client';

import { useId, type ReactNode } from 'react';
import { FLEET_COMPOSER_INPUT_CLASS } from '../../lib/fleet-composer-constants';

export function FieldShell({
  label,
  required,
  hint,
  warning,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  warning?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1 font-mono text-xs font-medium text-muted-foreground"
      >
        <span>{label}</span>
        {required ? (
          <span className="text-critical" aria-label="required">
            *
          </span>
        ) : null}
      </label>
      {children}
      {warning ? (
        <p className="text-xs text-amber" role="status">
          {warning}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

interface PrimitiveBase {
  label: string;
  required?: boolean;
  hint?: string;
  warning?: string;
}

export function TextField({
  value,
  onChange,
  placeholder,
  ...base
}: PrimitiveBase & {
  value: string;
  placeholder?: string;
  onChange: (_next: string) => void;
}) {
  const id = useId();
  return (
    <FieldShell {...base} htmlFor={id}>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={FLEET_COMPOSER_INPUT_CLASS}
      />
    </FieldShell>
  );
}

export function NumberField({
  value,
  min,
  max,
  onChange,
  ...base
}: PrimitiveBase & {
  value: number | undefined;
  min?: number;
  max?: number;
  onChange: (_next: number | undefined) => void;
}) {
  const id = useId();
  return (
    <FieldShell {...base} htmlFor={id}>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value ?? ''}
        onChange={(event) =>
          onChange(
            event.target.value === '' ? undefined : Number(event.target.value)
          )
        }
        className={`${FLEET_COMPOSER_INPUT_CLASS} tabular-nums`}
      />
    </FieldShell>
  );
}

export function SelectField({
  value,
  options,
  onChange,
  ...base
}: PrimitiveBase & {
  value: string;
  options: ReadonlyArray<string>;
  onChange: (_next: string | undefined) => void;
}) {
  const id = useId();
  return (
    <FieldShell {...base} htmlFor={id}>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value || undefined)}
        className={`${FLEET_COMPOSER_INPUT_CLASS} cursor-pointer`}
      >
        <option value="">Not set</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function BooleanField({
  value,
  onChange,
  label,
  hint,
}: {
  value: boolean;
  label: string;
  hint?: string;
  onChange: (_next: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 cursor-pointer accent-primary"
      />
      <label htmlFor={id} className="cursor-pointer font-mono text-xs">
        <span className="text-foreground">{label}</span>
        {hint ? (
          <span className="block text-muted-foreground">{hint}</span>
        ) : null}
      </label>
    </div>
  );
}

export function StringListField({
  value,
  onChange,
  ...base
}: PrimitiveBase & {
  value: string[];
  onChange: (_next: string[] | undefined) => void;
}) {
  const id = useId();
  return (
    <FieldShell
      {...base}
      hint={base.hint ?? 'One value per line.'}
      htmlFor={id}
    >
      <textarea
        id={id}
        rows={3}
        value={value.join('\n')}
        onChange={(event) => {
          const items = event.target.value
            .split('\n')
            .map((item) => item.trim())
            .filter(Boolean);
          onChange(items.length > 0 ? items : undefined);
        }}
        className="custom-scrollbar w-full rounded-md border border-input bg-background p-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </FieldShell>
  );
}
