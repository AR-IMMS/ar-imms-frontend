'use client';

import { useState } from 'react';
import { LayoutTemplate } from 'lucide-react';
import { useInstantiateFleetTemplateMutation } from '@/hooks/fleet/use-fleet-config-mutations';
import { useFleetTemplateListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetTemplateInstantiateResult } from '@/types/fleet-config';
import { FLEET_TEMPLATES_PAGE_LIMIT } from '../../lib/fleet-constants';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { SchemaFields } from './composer-schema-fields';

interface ComposerTemplatePickerProps {
  hasDraft: boolean;
  onInstantiated: (_result: FleetTemplateInstantiateResult) => void;
}

export function ComposerTemplatePicker({
  hasDraft,
  onInstantiated,
}: ComposerTemplatePickerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, unknown>>({});
  const templatesQuery = useFleetTemplateListQuery({
    limit: FLEET_TEMPLATES_PAGE_LIMIT,
  });
  const instantiate = useInstantiateFleetTemplateMutation();

  const templates = templatesQuery.data?.data ?? [];
  const selected = templates.find((item) => item.template_id === selectedId);

  function handleInstantiate() {
    if (!selected) {
      return;
    }
    instantiate.mutate(
      {
        templateId: selected.template_id,
        payload: Object.keys(params).length > 0 ? { params } : undefined,
      },
      { onSuccess: (result) => onInstantiated(result.data) }
    );
  }

  const errorText = instantiate.isError
    ? isApiError(instantiate.error)
      ? instantiate.error.message
      : 'Failed to instantiate template.'
    : null;

  return (
    <div className="absolute right-0 top-full z-30 mt-1.5 w-[min(480px,90vw)] space-y-3 rounded-lg border border-border bg-popover p-3.5 shadow-md">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <LayoutTemplate className="size-3.5 text-primary" aria-hidden="true" />
        <span>Starter Templates</span>
      </div>

      {templatesQuery.isError ? (
        <FleetErrorState
          error={templatesQuery.error}
          onRetry={() => void templatesQuery.refetch()}
        />
      ) : templatesQuery.isLoading ? (
        <FleetTableSkeleton rows={3} />
      ) : (
        <div className="custom-scrollbar max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {templates.map((template) => (
            <button
              key={template.template_id}
              type="button"
              onClick={() => {
                setSelectedId(template.template_id);
                setParams({});
                instantiate.reset();
              }}
              className={`w-full cursor-pointer space-y-1 rounded-md border p-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selectedId === template.template_id
                  ? 'border-primary/50 bg-primary/10'
                  : 'border-border bg-background hover:bg-surface-2'
              }`}
            >
              <div className="font-semibold text-foreground">
                {template.name}
              </div>
              {template.description ? (
                <div className="text-muted-foreground">
                  {template.description}
                </div>
              ) : null}
              {template.required_components?.length ? (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {template.required_components.map((item) => (
                    <span
                      key={`${item.kind}:${item.type}`}
                      className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                    >
                      {item.kind}/{item.type}
                    </span>
                  ))}
                </div>
              ) : null}
            </button>
          ))}
        </div>
      )}

      {selected?.params_schema ? (
        <div className="space-y-2 border-t border-border pt-3">
          <div className="text-xs font-semibold text-foreground">
            Parameters (optional)
          </div>
          <SchemaFields
            key={selected.template_id}
            schema={selected.params_schema}
            value={params}
            onChange={setParams}
          />
        </div>
      ) : null}

      {hasDraft && selected ? (
        <p className="rounded-md border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-xs text-amber">
          Instantiating replaces the current draft graph.
        </p>
      ) : null}
      {errorText ? (
        <p role="alert" className="text-xs text-critical">
          {errorText}
        </p>
      ) : null}

      <button
        type="button"
        onClick={handleInstantiate}
        disabled={!selected || instantiate.isPending}
        className="inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        {instantiate.isPending ? 'Instantiating…' : 'Instantiate Draft'}
      </button>
    </div>
  );
}
