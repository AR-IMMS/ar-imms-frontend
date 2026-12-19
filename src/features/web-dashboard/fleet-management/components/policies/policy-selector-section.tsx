'use client';

import { useId } from 'react';
import type { FleetPolicyView } from '@/types/fleet-rollout';
import type { SelectorRow } from './policy-selector-builder';

export function toInitialPolicyRows(
  policy: FleetPolicyView | null
): SelectorRow[] {
  const entries = Object.entries(policy?.selector ?? {});
  if (entries.length === 0) {
    return policy?.selector_cel
      ? []
      : [{ id: 'row-0', key: 'os', value: 'linux' }];
  }
  return entries.map(([key, value], index) => ({
    id: `row-${index}`,
    key,
    value,
  }));
}

export const DEFAULT_POLICY_KEY_SUGGESTIONS = [
  'os',
  'env',
  'region',
  'rack',
  'role',
];
export const DEFAULT_POLICY_VALUE_SUGGESTIONS: Record<string, string[]> = {
  os: ['linux', 'windows'],
  env: ['prod', 'staging', 'dev'],
};

interface PolicySelectorSectionProps {
  priority: string;
  selectorCel: string;
  clearSelectorCel: boolean;
  hadInitialCel: boolean;
  priorityError?: string | null;
  onPriorityChange: (_next: string) => void;
  onSelectorCelChange: (_next: string) => void;
  onClearSelectorCelChange: (_checked: boolean) => void;
}

export function PolicySelectorSection({
  priority,
  selectorCel,
  clearSelectorCel,
  hadInitialCel,
  priorityError,
  onPriorityChange,
  onSelectorCelChange,
  onClearSelectorCelChange,
}: PolicySelectorSectionProps) {
  const priorityId = useId();
  const celId = useId();

  return (
    <div className="space-y-3 rounded-md border border-border bg-background p-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={priorityId} className="font-medium text-foreground">
            Priority (-1000 to 10000)
          </label>
          <span className="font-mono text-muted-foreground">
            Higher priority wins
          </span>
        </div>
        <input
          id={priorityId}
          type="number"
          min={-1000}
          max={10000}
          value={priority}
          onChange={(event) => onPriorityChange(event.target.value)}
          className="h-8 w-full rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {priorityError ? (
          <p role="alert" className="text-xs text-critical">
            {priorityError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5 border-t border-border/60 pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={celId} className="font-medium text-foreground">
            CEL Selector Expression (optional)
          </label>
          {hadInitialCel ? (
            <label className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-amber">
              <input
                type="checkbox"
                checked={clearSelectorCel}
                onChange={(event) =>
                  onClearSelectorCelChange(event.target.checked)
                }
                className="size-3.5 cursor-pointer accent-primary"
              />
              <span>Clear existing CEL</span>
            </label>
          ) : null}
        </div>
        <textarea
          id={celId}
          rows={2}
          maxLength={512}
          disabled={clearSelectorCel}
          value={clearSelectorCel ? '' : selectorCel}
          onChange={(event) => onSelectorCelChange(event.target.value)}
          placeholder='e.g. os == "linux" && host_tags["env"] == "prod"'
          className="custom-scrollbar w-full rounded-md border border-input bg-surface-1 p-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
        <p className="text-xs text-muted-foreground">
          Server evaluates CEL against runtime host metadata on policy sync.
        </p>
      </div>
    </div>
  );
}
