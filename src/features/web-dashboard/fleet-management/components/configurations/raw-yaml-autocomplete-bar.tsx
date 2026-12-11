'use client';

import { Info, Sparkles } from 'lucide-react';
import type {
  FleetYamlContextHint,
  FleetYamlSuggestion,
} from '../../lib/fleet-yaml-autocomplete';

interface RawYamlAutocompleteBarProps {
  contextHint: FleetYamlContextHint | null;
  suggestions: readonly FleetYamlSuggestion[];
  onPick: (_suggestion: FleetYamlSuggestion) => void;
}

/**
 * Displays cursor-aware OTel schema hints and clickable autocomplete chips below the YAML editor.
 */
export function RawYamlAutocompleteBar({
  contextHint,
  suggestions,
  onPick,
}: RawYamlAutocompleteBarProps) {
  if (!contextHint && suggestions.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="YAML autocomplete and hints"
      className="space-y-2 rounded-lg border border-border bg-surface-1 p-2.5 text-xs"
    >
      {contextHint ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-1.5">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-foreground">
                  {contextHint.title}
                </span>
                {contextHint.badge ? (
                  <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                    {contextHint.badge}
                  </span>
                ) : null}
              </div>
              {contextHint.description ? (
                <p className="text-muted-foreground">
                  {contextHint.description}
                </p>
              ) : null}
              {contextHint.meta ? (
                <p className="font-mono text-foreground">{contextHint.meta}</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
            <Sparkles className="size-3 text-primary" aria-hidden="true" />
            <span>Suggest:</span>
          </span>
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.detail}
              onClick={() => onPick(item)}
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border border-border bg-background px-2 font-mono text-xs text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
