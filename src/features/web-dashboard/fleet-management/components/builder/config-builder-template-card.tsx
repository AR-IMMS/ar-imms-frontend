'use client';

import {
  Check,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import type { FleetStarterTemplate } from '@/types/fleet-config';
import { FLEET_OS_LABEL } from '../../lib/fleet-constants';
import { getTemplateSignals } from '../../lib/fleet-stack-builder-utils';
import { SchemaFields } from '../composer/composer-schema-fields';

interface ConfigBuilderTemplateCardProps {
  template: FleetStarterTemplate;
  selected: boolean;
  disabledSelection: boolean;
  expanded: boolean;
  params: Record<string, unknown>;
  onToggleSelect: () => void;
  onToggleExpand: () => void;
  onChangeParams: (_next: Record<string, unknown>) => void;
  onPreview: () => void;
}

export function formatTemplateDisplayName(name: string): string {
  return name.replace(/\s*->\s*/g, ' → ');
}

export function ConfigBuilderTemplateCard({
  template,
  selected,
  disabledSelection,
  expanded,
  params,
  onToggleSelect,
  onToggleExpand,
  onChangeParams,
  onPreview,
}: ConfigBuilderTemplateCardProps) {
  const signals = getTemplateSignals(template);
  const platforms = template.platforms ?? [];
  const hasParams =
    Object.keys(template.params_schema?.properties ?? {}).length > 0;
  const displayName = formatTemplateDisplayName(template.name);

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-xl border p-4 transition-all ${
        selected
          ? 'border-primary/80 bg-primary/[0.06] shadow-[0_0_0_1px_rgba(56,189,248,0.22),0_0_20px_-6px_rgba(56,189,248,0.35)] light:border-primary light:bg-primary/[0.05] light:shadow-sm'
          : 'border-border bg-surface-1/75 hover:border-border/90 hover:bg-surface-1'
      }`}
    >
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold leading-snug tracking-tight text-foreground">
          {displayName}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          {signals.map((sig) => (
            <span
              key={sig}
              className="rounded-full border border-sky-400/25 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-medium leading-none text-sky-300 light:border-sky-600/25 light:bg-sky-500/10 light:text-sky-700"
            >
              {sig}
            </span>
          ))}
          {platforms.map((os) => {
            const label =
              os === 'linux'
                ? FLEET_OS_LABEL.linux
                : os === 'windows'
                  ? FLEET_OS_LABEL.windows
                  : os;
            return (
              <span
                key={os}
                className="rounded-full border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] font-medium leading-none text-muted-foreground"
              >
                {label}
              </span>
            );
          })}
        </div>

        {template.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {template.description}
          </p>
        ) : null}

        {hasParams && selected ? (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={onToggleExpand}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {expanded ? (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
              <SlidersHorizontal className="size-3" aria-hidden="true" />
              <span>Configure parameters</span>
            </button>

            {expanded && template.params_schema ? (
              <div className="mt-2 rounded-lg border border-border bg-background/80 p-3">
                <SchemaFields
                  schema={template.params_schema}
                  value={params}
                  onChange={onChangeParams}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2/80 px-3 text-xs font-medium text-foreground transition-colors hover:border-border/80 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Preview
        </button>

        {selected ? (
          <button
            type="button"
            onClick={onToggleSelect}
            aria-pressed="true"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring light:text-emerald-700"
          >
            <Check className="size-3.5" aria-hidden="true" />
            <span>Added</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={disabledSelection}
            onClick={onToggleSelect}
            aria-pressed="false"
            className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45"
          >
            Add to Draft
          </button>
        )}
      </div>
    </article>
  );
}
