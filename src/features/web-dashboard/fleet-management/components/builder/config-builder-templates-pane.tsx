'use client';

import {
  Check,
  Layers,
  Loader2,
  Monitor,
  Search,
  Terminal,
  X,
} from 'lucide-react';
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
  FleetStarterTemplate,
  FleetTemplateInstantiateResult,
} from '@/types/fleet-config';
import {
  FLEET_COMPOSER_SIGNALS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import {
  FLEET_OS_LABEL,
  FLEET_TEMPLATES_PAGE_LIMIT,
} from '../../lib/fleet-constants';
import {
  extractTemplateBundleConflictInfo,
  FLEET_STACK_MAX_SELECTION,
  getTemplateSignals,
  matchesPlatformFilter,
} from '../../lib/fleet-stack-builder-utils';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import {
  ConfigBuilderTemplateCard,
  formatTemplateDisplayName,
} from './config-builder-template-card';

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
  const [previewTemplate, setPreviewTemplate] =
    useState<FleetStarterTemplate | null>(null);

  const templatesQuery = useFleetTemplateListQuery({
    limit: FLEET_TEMPLATES_PAGE_LIMIT,
  });
  const singleInstantiate = useInstantiateFleetTemplateMutation();
  const bundleInstantiate = useInstantiateFleetTemplateBundleMutation();
  const previewMutation = useInstantiateFleetTemplateMutation();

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

  function handleOpenPreview(template: FleetStarterTemplate) {
    setPreviewTemplate(template);
    const params = paramsById[template.template_id];
    previewMutation.mutate({
      templateId: template.template_id,
      payload: params && Object.keys(params).length > 0 ? { params } : {},
    });
  }

  function handleClosePreview() {
    setPreviewTemplate(null);
    previewMutation.reset();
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
  const previewSelected = previewTemplate
    ? selectedIds.includes(previewTemplate.template_id)
    : false;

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

      <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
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
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-1/50 p-8 text-center text-xs text-muted-foreground">
            No starter templates match the current filters for{' '}
            {platform === 'windows' ? 'Windows' : 'Linux'}.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTemplates.map((tpl) => {
              const selected = selectedIds.includes(tpl.template_id);
              return (
                <ConfigBuilderTemplateCard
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
                  onPreview={() => handleOpenPreview(tpl)}
                />
              );
            })}
          </div>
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

      {previewTemplate ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${formatTemplateDisplayName(previewTemplate.name)}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleClosePreview();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-surface-1 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0 space-y-1.5">
                <h2 className="truncate text-sm font-semibold text-foreground">
                  {formatTemplateDisplayName(previewTemplate.name)}
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {getTemplateSignals(previewTemplate).map((sig) => (
                    <span
                      key={sig}
                      className="rounded-full border border-sky-400/25 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-medium leading-none text-sky-300 light:text-sky-700"
                    >
                      {sig}
                    </span>
                  ))}
                  {(previewTemplate.platforms ?? []).map((os) => (
                    <span
                      key={os}
                      className="rounded-full border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] font-medium leading-none text-muted-foreground"
                    >
                      {os === 'linux'
                        ? FLEET_OS_LABEL.linux
                        : os === 'windows'
                          ? FLEET_OS_LABEL.windows
                          : os}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleClosePreview}
                aria-label="Close template preview"
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {previewTemplate.description ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {previewTemplate.description}
                </p>
              ) : null}

              {previewMutation.isPending ? (
                <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-6 text-xs text-muted-foreground">
                  <Loader2
                    className="size-4 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <span>Generating YAML preview…</span>
                </div>
              ) : previewMutation.isError ? (
                <p
                  role="alert"
                  className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
                >
                  {isApiError(previewMutation.error)
                    ? previewMutation.error.message
                    : 'Failed to load template YAML preview.'}
                </p>
              ) : (
                <FleetCodeViewer
                  content={previewMutation.data?.data.raw_yaml_preview ?? ''}
                  title={`${previewTemplate.template_id}.yaml`}
                  language="yaml"
                  maxHeightClass="max-h-[54vh]"
                  emptyLabel="No YAML preview available."
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-1 px-4 py-3">
              <button
                type="button"
                onClick={handleClosePreview}
                className="inline-flex h-8.5 cursor-pointer items-center rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-surface-2"
              >
                Close
              </button>
              {previewSelected ? (
                <button
                  type="button"
                  onClick={() => toggleTemplate(previewTemplate.template_id)}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 light:text-emerald-700"
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>Added</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={atLimit}
                  onClick={() => toggleTemplate(previewTemplate.template_id)}
                  className="inline-flex h-8.5 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Add to Draft
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
