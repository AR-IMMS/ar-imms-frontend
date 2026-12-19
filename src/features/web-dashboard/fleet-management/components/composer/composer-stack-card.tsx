'use client';

import { ChevronDown, ChevronRight, Layers } from 'lucide-react';
import type { FleetStarterTemplate } from '@/types/fleet-config';
import type { FleetAgentOs } from '@/types/fleet-inventory';
import { FLEET_OS_LABEL } from '../../lib/fleet-constants';
import { FLEET_OS_STYLES } from '../../lib/fleet-ui-constants';
import { getTemplateSignals } from '../../lib/fleet-stack-builder-utils';
import { SchemaFields } from './composer-schema-fields';

interface ComposerStackCardProps {
  template: FleetStarterTemplate;
  selected: boolean;
  disabledSelection: boolean;
  expanded: boolean;
  params: Record<string, unknown>;
  onToggleSelect: () => void;
  onToggleExpand: () => void;
  onChangeParams: (_next: Record<string, unknown>) => void;
}

export function ComposerStackCard({
  template,
  selected,
  disabledSelection,
  expanded,
  params,
  onToggleSelect,
  onToggleExpand,
  onChangeParams,
}: ComposerStackCardProps) {
  const signals = getTemplateSignals(template);
  const platforms = template.platforms ?? [];
  const hasParams =
    Object.keys(template.params_schema?.properties ?? {}).length > 0;

  return (
    <div
      className={`rounded-md border transition-colors ${
        selected
          ? 'border-primary/60 bg-primary/5'
          : 'border-border bg-background hover:border-border/80'
      }`}
    >
      <div className="flex items-start gap-2.5 p-2.5">
        <input
          type="checkbox"
          aria-label={`Select template ${template.name}`}
          checked={selected}
          disabled={!selected && disabledSelection}
          onChange={onToggleSelect}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-40"
        />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground">
              {template.name}
            </span>
            {signals.map((sig) => (
              <span
                key={sig}
                className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-primary"
              >
                {sig}
              </span>
            ))}
            {platforms.map((os) => {
              const knownOs: FleetAgentOs | null =
                os === 'linux' ? 'linux' : os === 'windows' ? 'windows' : null;
              const label = knownOs ? FLEET_OS_LABEL[knownOs] : os;
              const style = knownOs
                ? FLEET_OS_STYLES[knownOs]
                : 'border-border bg-surface-2 text-muted-foreground';
              return (
                <span
                  key={os}
                  className={`rounded border px-1.5 py-0.5 font-mono text-xs ${style}`}
                >
                  {label}
                </span>
              );
            })}
          </div>

          {template.description ? (
            <p className="text-xs text-muted-foreground">
              {template.description}
            </p>
          ) : null}

          {hasParams && selected ? (
            <button
              type="button"
              onClick={onToggleExpand}
              className="inline-flex cursor-pointer items-center gap-1 pt-0.5 font-mono text-xs text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {expanded ? (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
              <Layers className="size-3" aria-hidden="true" />
              <span>Configure parameters</span>
            </button>
          ) : null}
        </div>
      </div>

      {hasParams && selected && expanded && template.params_schema ? (
        <div className="border-t border-border bg-surface-1/60 p-3">
          <SchemaFields
            schema={template.params_schema}
            value={params}
            onChange={onChangeParams}
          />
        </div>
      ) : null}
    </div>
  );
}
