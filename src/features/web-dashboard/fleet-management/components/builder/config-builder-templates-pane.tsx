'use client';

import { Layers, Loader2, Search, Terminal, Monitor } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  useInstantiateFleetTemplateBundleMutation,
  useInstantiateFleetTemplateMutation,
} from '@/hooks/fleet/use-fleet-config-mutations';
import { useFleetTemplateListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetComposerSignal,
  FleetConfigurationPlatform,
  FleetTemplateInstantiateResult,
} from '@/types/fleet-config';
import {
  FLEET_COMPOSER_SIGNALS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import { FLEET_TEMPLATES_PAGE_LIMIT } from '../../lib/fleet-constants';
import {
  extractTemplateBundleConflictInfo,
  FLEET_STACK_MAX_SELECTION,
  groupTemplatesByStack,
  matchesPlatformFilter,
} from '../../lib/fleet-stack-builder-utils';
import { ComposerStackCard } from '../composer/composer-stack-card';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface ConfigBuilderTemplatesPaneProps {
  platform: FleetConfigurationPlatform;
  onInstantiated: (_result: FleetTemplateInstantiateResult) => void;
}

const STACK_FILTER_OPTIONS = [
  { id: 'all', label: 'All Stacks' },
  { id: 'host', label: 'Host' },
  { id: 'docker', label: 'Docker' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'redis', label: 'Redis' },
  { id: 'application', label: 'Application' },
] as const;

export function ConfigBuilderTemplatesPane({
  platform,
  onInstantiated,
}: ConfigBuilderTemplatesPaneProps) {
  const [search, setSearch] = useState('');
  const [stackFilter, setStackFilter] = useState<string>('all');
  const [signalFilter, setSignalFilter] = useState<'all' | FleetComposerSignal>(
    'all'
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [paramsById, setParamsById] = useState<
    Record<string, Record<string, unknown>>
  >({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const templatesQuery = useFleetTemplateListQuery({
    limit: FLEET_TEMPLATES_PAGE_LIMIT,
  });
  const singleInstantiate = useInstantiateFleetTemplateMutation();
  const bundleInstantiate = useInstantiateFleetTemplateBundleMutation();

  const filteredTemplates = useMemo(() => {
    const items = templatesQuery.data?.data ?? [];
    const term = search.trim().toLowerCase();
    return items.filter((tpl) => {
      if (!matchesPlatformFilter(tpl.platforms, platform)) {
        return false;
      }
      if (
        stackFilter !== 'all' &&
        (tpl.stack ?? 'application') !== stackFilter
      ) {
        return false;
      }
      if (signalFilter !== 'all' && tpl.signal !== signalFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      return (
        tpl.name.toLowerCase().includes(term) ||
        tpl.template_id.toLowerCase().includes(term) ||
        (tpl.description ?? '').toLowerCase().includes(term)
      );
    });
  }, [platform, search, signalFilter, stackFilter, templatesQuery.data?.data]);

  const stackGroups = useMemo(
    () => groupTemplatesByStack(filteredTemplates),
    [filteredTemplates]
  );

  const isPending = singleInstantiate.isPending || bundleInstantiate.isPending;
  const activeError = singleInstantiate.error ?? bundleInstantiate.error;
  const atLimit = selectedIds.length >= FLEET_STACK_MAX_SELECTION;

  function toggleTemplate(templateId: string) {
    singleInstantiate.reset();
    bundleInstantiate.reset();
    setSelectedIds((prev) => {
      if (prev.includes(templateId)) {
        return prev.filter((id) => id !== templateId);
      }
      if (prev.length >= FLEET_STACK_MAX_SELECTION) {
        return prev;
      }
      return [...prev, templateId];
    });
  }

  function handleInstantiate() {
    if (selectedIds.length === 0) {
      return;
    }

    if (selectedIds.length === 1) {
      const id = selectedIds[0];
      const params = paramsById[id];
      singleInstantiate.mutate(
        {
          templateId: id,
          payload: params && Object.keys(params).length > 0 ? { params } : {},
        },
        {
          onSuccess: ({ data }) => onInstantiated(data),
        }
      );
      return;
    }

    bundleInstantiate.mutate(
      {
        items: selectedIds.map((id) => {
          const params = paramsById[id];
          return {
            template_id: id,
            ...(params && Object.keys(params).length > 0 ? { params } : {}),
          };
        }),
      },
      {
        onSuccess: ({ data }) => onInstantiated(data),
      }
    );
  }

  const conflictInfo =
    activeError && isApiError(activeError) && activeError.status === 409
      ? extractTemplateBundleConflictInfo(activeError.message)
      : null;

  const OsIcon = platform === 'windows' ? Monitor : Terminal;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <div className="shrink-0 space-y-3 border-b border-border bg-surface-1/70 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Starter Templates &amp; Blueprint Bundler
            </h2>
            <p className="text-xs text-muted-foreground">
              Select 1 to {FLEET_STACK_MAX_SELECTION} templates to merge into a
              single pipeline draft. Shared exporters and processors are
              deduplicated automatically.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/35 bg-primary/10 px-2.5 py-1 font-mono text-xs font-medium text-primary">
            <OsIcon className="size-3.5" aria-hidden="true" />
            <span>
              Filtered: {platform === 'windows' ? 'Windows' : 'Linux'}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search templates"
              placeholder="Search blueprints..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by stack"
            className="flex flex-wrap items-center gap-1"
          >
            {STACK_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={stackFilter === opt.id}
                onClick={() => setStackFilter(opt.id)}
                className={`h-7 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  stackFilter === opt.id
                    ? 'border-primary/45 bg-primary/15 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter by signal"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={signalFilter === 'all'}
              onClick={() => setSignalFilter('all')}
              className={`h-7 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors ${
                signalFilter === 'all'
                  ? 'border-primary/45 bg-primary/15 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              All Signals
            </button>
            {FLEET_COMPOSER_SIGNALS.map((sig) => (
              <button
                key={sig}
                type="button"
                aria-pressed={signalFilter === sig}
                onClick={() => setSignalFilter(sig)}
                className={`h-7 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  signalFilter === sig
                    ? 'border-primary/45 bg-primary/15 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {FLEET_SIGNAL_LABEL[sig]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        {conflictInfo ? (
          <div
            role="alert"
            className="space-y-1 rounded-lg border border-critical/40 bg-critical/10 p-3.5 text-xs"
          >
            <p className="font-semibold text-critical">
              Template bundle conflict
            </p>
            <p className="text-foreground">{conflictInfo.reason}</p>
            <p className="text-muted-foreground">{conflictInfo.guidance}</p>
          </div>
        ) : activeError ? (
          <p
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs text-critical"
          >
            {isApiError(activeError)
              ? activeError.message
              : 'Failed to instantiate selected template(s).'}
          </p>
        ) : null}

        {templatesQuery.error ? (
          <FleetErrorState
            error={templatesQuery.error}
            onRetry={() => void templatesQuery.refetch()}
          />
        ) : templatesQuery.isLoading ? (
          <FleetTableSkeleton rows={6} />
        ) : stackGroups.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-1/50 p-8 text-center text-xs text-muted-foreground">
            No starter templates match the current filters for{' '}
            {platform === 'windows' ? 'Windows' : 'Linux'}.
          </div>
        ) : (
          stackGroups.map((group) => (
            <section key={group.stack} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground/70">
                  ({group.items.length})
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {group.items.map((tpl) => {
                  const selected = selectedIds.includes(tpl.template_id);
                  return (
                    <ComposerStackCard
                      key={tpl.template_id}
                      template={tpl}
                      selected={selected}
                      disabledSelection={atLimit}
                      expanded={expandedId === tpl.template_id}
                      params={paramsById[tpl.template_id] ?? {}}
                      onToggleSelect={() => toggleTemplate(tpl.template_id)}
                      onToggleExpand={() =>
                        setExpandedId((prev) =>
                          prev === tpl.template_id ? null : tpl.template_id
                        )
                      }
                      onChangeParams={(next) =>
                        setParamsById((prev) => ({
                          ...prev,
                          [tpl.template_id]: next,
                        }))
                      }
                    />
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-1 px-5 py-3">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {selectedIds.length} selected
          </span>
          <span className="text-muted-foreground">
            (max {FLEET_STACK_MAX_SELECTION})
          </span>
          {selectedIds.length > 0 ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setSelectedIds([]);
                setExpandedId(null);
                singleInstantiate.reset();
                bundleInstantiate.reset();
              }}
              className="cursor-pointer font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              Clear
            </button>
          ) : null}
        </div>

        <button
          type="button"
          disabled={selectedIds.length === 0 || isPending}
          onClick={handleInstantiate}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Layers className="size-3.5" aria-hidden="true" />
          )}
          <span>
            {isPending
              ? 'Instantiating…'
              : selectedIds.length > 1
                ? `Instantiate ${selectedIds.length} & Open in Visual Builder`
                : 'Instantiate & Open in Visual Builder'}
          </span>
        </button>
      </div>
    </div>
  );
}
