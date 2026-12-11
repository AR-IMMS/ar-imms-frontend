'use client';

import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { FLEET_POLICY_MAX_SELECTOR_KEYS } from '../../lib/fleet-constants';

export interface SelectorRow {
  id: string;
  key: string;
  value: string;
}

interface PolicySelectorBuilderProps {
  rows: SelectorRow[];
  keySuggestions: string[];
  valueSuggestionsByKey: Record<string, string[]>;
  onChange: (_next: SelectorRow[]) => void;
}

export function PolicySelectorBuilder({
  rows,
  keySuggestions,
  valueSuggestionsByKey,
  onChange,
}: PolicySelectorBuilderProps) {
  const baseId = useId();
  const keyCounts = new Map<string, number>();
  for (const row of rows) {
    const k = row.key.trim();
    if (k) {
      keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
    }
  }

  const usedKeys = new Set(rows.map((r) => r.key.trim()).filter(Boolean));
  const quickKeys = keySuggestions.filter((k) => !usedKeys.has(k)).slice(0, 6);

  function addRow(initialKey = '') {
    if (rows.length >= FLEET_POLICY_MAX_SELECTOR_KEYS) {
      return;
    }
    onChange([
      ...rows,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        key: initialKey,
        value: '',
      },
    ]);
  }

  function updateRow(id: string, patch: Partial<Omit<SelectorRow, 'id'>>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function removeRow(id: string) {
    if (rows.length <= 1) {
      return;
    }
    onChange(rows.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-foreground">
          Exact-Match Selector (1–{FLEET_POLICY_MAX_SELECTOR_KEYS} keys)
        </span>
        <button
          type="button"
          onClick={() => addRow()}
          disabled={rows.length >= FLEET_POLICY_MAX_SELECTOR_KEYS}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-2 font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add Tag</span>
        </button>
      </div>

      {quickKeys.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground">Quick add:</span>
          {quickKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => addRow(key)}
              disabled={rows.length >= FLEET_POLICY_MAX_SELECTOR_KEYS}
              className="cursor-pointer rounded border border-border bg-background px-2 py-0.5 font-mono text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              +{key}
            </button>
          ))}
        </div>
      ) : null}

      <datalist id={`${baseId}-keys`}>
        {keySuggestions.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>

      <div className="space-y-2">
        {rows.map((row, idx) => {
          const cleanKey = row.key.trim();
          const isDuplicate =
            cleanKey.length > 0 && (keyCounts.get(cleanKey) ?? 0) > 1;
          const valListId = `${baseId}-vals-${idx}`;
          const valSuggestions = valueSuggestionsByKey[cleanKey] ?? [];

          return (
            <div key={row.id} className="space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  list={`${baseId}-keys`}
                  aria-label={`Selector key ${idx + 1}`}
                  placeholder="key (e.g. os, env)"
                  value={row.key}
                  onChange={(event) =>
                    updateRow(row.id, { key: event.target.value })
                  }
                  className={`h-9 min-w-0 flex-1 rounded-md border bg-background px-2.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isDuplicate ? 'border-critical' : 'border-input'
                  }`}
                />
                <span className="font-mono text-muted-foreground">=</span>
                <input
                  type="text"
                  list={valSuggestions.length > 0 ? valListId : undefined}
                  aria-label={`Selector value ${idx + 1}`}
                  placeholder="exact value"
                  value={row.value}
                  onChange={(event) =>
                    updateRow(row.id, { value: event.target.value })
                  }
                  className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {valSuggestions.length > 0 ? (
                  <datalist id={valListId}>
                    {valSuggestions.map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                ) : null}
                <button
                  type="button"
                  disabled={rows.length <= 1}
                  onClick={() => removeRow(row.id)}
                  aria-label={`Remove selector row ${idx + 1}`}
                  className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-critical/40 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              {isDuplicate ? (
                <p className="text-critical">
                  Duplicate selector key &ldquo;{cleanKey}&rdquo;.
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
