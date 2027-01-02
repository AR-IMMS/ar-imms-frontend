'use client';

import {
  Activity,
  ArrowRightToLine,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  KeyRound,
  Puzzle,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  FleetComponentKind,
  FleetComponentRef,
  FleetComposerSignal,
} from '@/types/fleet-config';
import {
  extractEnvVarReferences,
  parseConfigPipelineGraph,
  type ParsedPipeline,
  type ParsedPipelineNode,
} from '../../lib/fleet-pipeline-graph-parser';
import { FLEET_COMPONENT_KIND_ORDER } from '../../lib/fleet-ui-constants';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import {
  ConfigPipelineFlowCanvas,
  renderComponentKindIcon,
} from './config-pipeline-flow-canvas';

const SIGNALS: ReadonlyArray<{
  id: FleetComposerSignal;
  label: string;
  dotClass: string;
}> = [
  { id: 'metrics', label: 'Metrics', dotClass: 'bg-sky-400' },
  { id: 'logs', label: 'Logs', dotClass: 'bg-emerald-400' },
  { id: 'traces', label: 'Traces', dotClass: 'bg-violet-400' },
];

const KIND_PLURAL: Record<FleetComponentKind, string> = {
  receiver: 'Receivers',
  processor: 'Processors',
  exporter: 'Exporters',
  extension: 'Extensions',
  connector: 'Connectors',
};

const COMPONENTS_PER_PAGE = 8;

function EnvVarRow({ envVar, paths }: { envVar: string; paths: string[] }) {
  const [copiedKey, setCopiedKey] = useState<'name' | 'cli' | null>(null);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1200);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  async function copy(text: string, mode: 'name' | 'cli') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(mode);
    } catch {
      setCopiedKey(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-1.5">
          <KeyRound
            className="size-3.5 shrink-0 text-amber"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <code className="truncate font-mono text-xs font-semibold text-foreground">
            {envVar}
          </code>
          <button
            type="button"
            onClick={() => void copy(envVar, 'name')}
            aria-label={`Copy variable name ${envVar}`}
            title={copiedKey === 'name' ? 'Copied' : 'Copy variable name'}
            className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            {copiedKey === 'name' ? (
              <Check className="size-3 text-neon-green" aria-hidden="true" />
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="truncate pl-5 font-mono text-[11px] text-muted-foreground">
          {paths.length > 0
            ? `Used in: ${paths.join(', ')}`
            : 'Referenced via ${env:...} placeholder'}
        </p>
      </div>

      <button
        type="button"
        onClick={() =>
          void copy(`printf '%s' '<VALUE>' | agentctl env set ${envVar}`, 'cli')
        }
        title={`Copy: printf '%s' '<VALUE>' | agentctl env set ${envVar}`}
        className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded border border-border bg-surface-1 px-2 font-mono text-[11px] text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2"
      >
        {copiedKey === 'cli' ? (
          <>
            <Check className="size-3 text-neon-green" aria-hidden="true" />
            <span className="text-neon-green">Copied CLI</span>
          </>
        ) : (
          <>
            <Copy className="size-3" aria-hidden="true" />
            <span>agentctl env set</span>
          </>
        )}
      </button>
    </div>
  );
}

interface ConfigPipelineGraphTabProps {
  rawYaml: string;
  requiredComponents: FleetComponentRef[];
  referencedEnvVars: string[];
}

export function ConfigPipelineGraphTab({
  rawYaml,
  requiredComponents,
  referencedEnvVars,
}: ConfigPipelineGraphTabProps) {
  const parsedOutcome = useMemo(
    () => parseConfigPipelineGraph(rawYaml),
    [rawYaml]
  );
  const envPathsByVar = useMemo(
    () => extractEnvVarReferences(rawYaml),
    [rawYaml]
  );

  const effectiveEnvVars = useMemo(() => {
    const merged = new Set<string>(referencedEnvVars);
    for (const key of Object.keys(envPathsByVar)) {
      merged.add(key);
    }
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [envPathsByVar, referencedEnvVars]);

  const firstSignal = useMemo<FleetComposerSignal>(() => {
    if (!parsedOutcome.ok) return 'metrics';
    const available = SIGNALS.find(
      (s) => parsedOutcome.data.pipelinesBySignal[s.id].length > 0
    );
    return available?.id ?? 'metrics';
  }, [parsedOutcome]);

  const [selectedSignal, setSelectedSignal] =
    useState<FleetComposerSignal>(firstSignal);
  const [selectedPipelineName, setSelectedPipelineName] = useState<
    string | null
  >(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [compSearch, setCompSearch] = useState('');
  const [compKindFilter, setCompKindFilter] = useState<
    FleetComponentKind | 'ALL'
  >('ALL');
  const [compPage, setCompPage] = useState(0);

  const effectiveSignal: FleetComposerSignal =
    parsedOutcome.ok &&
    parsedOutcome.data.pipelinesBySignal[selectedSignal].length > 0
      ? selectedSignal
      : firstSignal;

  const signalPipelines = useMemo(() => {
    if (!parsedOutcome.ok) return [];
    return parsedOutcome.data.pipelinesBySignal[effectiveSignal];
  }, [effectiveSignal, parsedOutcome]);

  const activePipeline = useMemo<ParsedPipeline | null>(() => {
    if (signalPipelines.length === 0) return null;
    if (selectedPipelineName) {
      const match = signalPipelines.find(
        (p) => p.name === selectedPipelineName
      );
      if (match) return match;
    }
    return signalPipelines[0] ?? null;
  }, [selectedPipelineName, signalPipelines]);

  const inspectedNode = useMemo<ParsedPipelineNode | null>(() => {
    if (!parsedOutcome.ok || !selectedNodeId) return null;
    const colonIdx = selectedNodeId.indexOf(':');
    if (colonIdx <= 0) return null;
    const kind = selectedNodeId.slice(0, colonIdx) as FleetComponentKind;
    const key = selectedNodeId.slice(colonIdx + 1);
    return parsedOutcome.data.nodes[kind]?.[key] ?? null;
  }, [parsedOutcome, selectedNodeId]);

  useEffect(() => {
    if (!inspectedNode) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedNodeId(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [inspectedNode]);

  const dedupedComponents = useMemo(() => {
    const seen = new Set<string>();
    const items: FleetComponentRef[] = [];
    for (const comp of requiredComponents) {
      const key = `${comp.kind}:${comp.type}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push(comp);
      }
    }
    return items.sort((a, b) => {
      const idxA = FLEET_COMPONENT_KIND_ORDER.indexOf(a.kind);
      const idxB = FLEET_COMPONENT_KIND_ORDER.indexOf(b.kind);
      if (idxA !== idxB) return idxA - idxB;
      return a.type.localeCompare(b.type);
    });
  }, [requiredComponents]);

  const kindCounts = useMemo(() => {
    const counts: Partial<Record<FleetComponentKind, number>> = {};
    for (const comp of dedupedComponents) {
      counts[comp.kind] = (counts[comp.kind] ?? 0) + 1;
    }
    return counts;
  }, [dedupedComponents]);

  const filteredComponents = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    return dedupedComponents.filter((comp) => {
      if (compKindFilter !== 'ALL' && comp.kind !== compKindFilter) {
        return false;
      }
      if (!q) return true;
      return (
        comp.type.toLowerCase().includes(q) ||
        comp.kind.toLowerCase().includes(q)
      );
    });
  }, [compKindFilter, compSearch, dedupedComponents]);

  const totalCompPages = Math.max(
    1,
    Math.ceil(filteredComponents.length / COMPONENTS_PER_PAGE)
  );
  const safeCompPage = Math.min(compPage, totalCompPages - 1);
  const pagedComponents = filteredComponents.slice(
    safeCompPage * COMPONENTS_PER_PAGE,
    (safeCompPage + 1) * COMPONENTS_PER_PAGE
  );

  const extensions = parsedOutcome.ok
    ? parsedOutcome.data.serviceExtensions.length > 0
      ? parsedOutcome.data.serviceExtensions
      : parsedOutcome.data.declaredExtensions
    : [];
  const connectors = parsedOutcome.ok
    ? parsedOutcome.data.declaredConnectors
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-stretch" style={{ flexWrap: 'wrap', gap: 12 }}>
        <section
          className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface-1"
          style={{ flex: '2 1 560px', minWidth: 0 }}
        >
          <div
            className="relative bg-background"
            style={{ width: '100%', height: 520 }}
          >
            <div className="absolute top-3.5 left-3.5 z-10 flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Pipeline signals"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-1/90 p-1 shadow-sm backdrop-blur-sm"
              >
                {SIGNALS.map((sig) => {
                  const count = parsedOutcome.ok
                    ? parsedOutcome.data.pipelinesBySignal[sig.id].length
                    : 0;
                  const active = effectiveSignal === sig.id;
                  const disabled = count === 0;
                  return (
                    <button
                      key={sig.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSignal(sig.id);
                        setSelectedPipelineName(null);
                        setSelectedNodeId(null);
                      }}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        active
                          ? 'bg-primary/15 text-primary'
                          : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          active ? sig.dotClass : 'bg-muted-foreground/40'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{sig.label}</span>
                      {count > 1 ? (
                        <span className="font-mono text-[10px] opacity-80">
                          ({count})
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {signalPipelines.length > 1 ? (
                <div className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-1/95 p-1 shadow-sm backdrop-blur-sm">
                  {signalPipelines.map((pipe) => {
                    const isActive = activePipeline?.name === pipe.name;
                    return (
                      <button
                        key={pipe.name}
                        type="button"
                        onClick={() => {
                          setSelectedPipelineName(pipe.name);
                          setSelectedNodeId(null);
                        }}
                        className={`h-7 cursor-pointer rounded px-2 font-mono text-[11px] font-medium transition-colors ${
                          isActive
                            ? 'bg-surface-2 text-foreground ring-1 ring-primary/40'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {pipe.name}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {!parsedOutcome.ok ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted-foreground">
                <Activity className="size-6 text-amber" aria-hidden="true" />
                <p className="font-medium text-foreground">
                  Unable to render pipeline graph
                </p>
                <p className="max-w-md font-mono text-[11px]">
                  {parsedOutcome.error}
                </p>
              </div>
            ) : !activePipeline ||
              activePipeline.receivers.length +
                activePipeline.processors.length +
                activePipeline.exporters.length ===
                0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted-foreground">
                <FileText className="size-6 opacity-60" aria-hidden="true" />
                <p>
                  No {effectiveSignal} pipeline is defined in this revision.
                </p>
              </div>
            ) : (
              <ConfigPipelineFlowCanvas
                pipeline={activePipeline}
                nodesByKind={parsedOutcome.data.nodes}
                selectedNodeId={selectedNodeId}
                layoutKey={inspectedNode ? 'split' : 'full'}
                onToggleNode={(nodeId) =>
                  setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId))
                }
                onClearSelection={() => setSelectedNodeId(null)}
              />
            )}
          </div>

          {extensions.length > 0 || connectors.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-surface-1 px-4 py-2.5 text-xs">
              {extensions.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Puzzle
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-muted-foreground">
                    Extensions:
                  </span>
                  {extensions.map((ext) => (
                    <button
                      key={ext}
                      type="button"
                      onClick={() => {
                        if (
                          parsedOutcome.ok &&
                          parsedOutcome.data.nodes.extension[ext]
                        ) {
                          setSelectedNodeId((prev) =>
                            prev === `extension:${ext}`
                              ? null
                              : `extension:${ext}`
                          );
                        }
                      }}
                      className="cursor-pointer rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary/50"
                    >
                      {ext}
                    </button>
                  ))}
                </div>
              ) : null}

              {connectors.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <ArrowRightToLine
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-muted-foreground">
                    Connectors:
                  </span>
                  {connectors.map((conn) => (
                    <span
                      key={conn}
                      className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {conn}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {inspectedNode ? (
          <aside
            aria-label="Component YAML inspector"
            className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface-1"
            style={{
              flex: '1 1 320px',
              minWidth: 300,
              height:
                extensions.length > 0 || connectors.length > 0 ? 566 : 520,
            }}
          >
            <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border bg-surface-1 px-4 py-3">
              <div className="min-w-0 space-y-0.5">
                <div
                  title={`${inspectedNode.kind} / ${inspectedNode.key}`}
                  className="truncate font-mono text-xs font-semibold text-foreground"
                >
                  {inspectedNode.kind} / {inspectedNode.key}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Read-only component configuration
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                aria-label="Close component inspector"
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <FleetCodeViewer
                content={inspectedNode.configYaml}
                language="yaml"
                title={`${inspectedNode.key}.yaml`}
                fullHeight
              />
            </div>
          </aside>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="flex flex-col rounded-lg border border-border bg-surface-1">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h3 className="text-xs font-semibold text-foreground">
              Required Components ({dedupedComponents.length})
            </h3>
            <div className="relative w-full sm:w-52">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search required components"
                value={compSearch}
                onChange={(event) => {
                  setCompSearch(event.target.value);
                  setCompPage(0);
                }}
                placeholder="Search components..."
                className="h-7.5 w-full rounded-md border border-input bg-background pr-2.5 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCompKindFilter('ALL');
                  setCompPage(0);
                }}
                className={`h-6.5 cursor-pointer rounded-md border px-2.5 text-[11px] font-medium transition-colors ${
                  compKindFilter === 'ALL'
                    ? 'border-primary/45 bg-primary/15 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                All ({dedupedComponents.length})
              </button>
              {FLEET_COMPONENT_KIND_ORDER.filter(
                (kind) => (kindCounts[kind] ?? 0) > 0
              ).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    setCompKindFilter(kind);
                    setCompPage(0);
                  }}
                  className={`h-6.5 cursor-pointer rounded-md border px-2.5 text-[11px] font-medium transition-colors ${
                    compKindFilter === kind
                      ? 'border-primary/45 bg-primary/15 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {KIND_PLURAL[kind]} ({kindCounts[kind]})
                </button>
              ))}
            </div>

            {pagedComponents.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-background px-3 py-5 text-center text-xs text-muted-foreground">
                No components match the current filter.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pagedComponents.map((comp) => (
                  <div
                    key={`${comp.kind}:${comp.type}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {renderComponentKindIcon(
                        comp.kind,
                        'size-3.5 shrink-0 text-muted-foreground'
                      )}
                      <span className="truncate font-mono text-xs font-medium text-foreground">
                        {comp.type}
                      </span>
                    </div>
                    <span className="shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {comp.kind}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {filteredComponents.length > COMPONENTS_PER_PAGE ? (
              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span className="font-mono tabular-nums">
                  Showing {safeCompPage * COMPONENTS_PER_PAGE + 1}-
                  {Math.min(
                    (safeCompPage + 1) * COMPONENTS_PER_PAGE,
                    filteredComponents.length
                  )}{' '}
                  of {filteredComponents.length}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeCompPage === 0}
                    onClick={() => setCompPage((p) => Math.max(0, p - 1))}
                    aria-label="Previous components page"
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-background hover:bg-surface-2 disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-1.5 font-mono tabular-nums">
                    {safeCompPage + 1}/{totalCompPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeCompPage >= totalCompPages - 1}
                    onClick={() =>
                      setCompPage((p) => Math.min(totalCompPages - 1, p + 1))
                    }
                    aria-label="Next components page"
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-background hover:bg-surface-2 disabled:opacity-40"
                  >
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col rounded-lg border border-border bg-surface-1">
          <div className="border-b border-border px-4 py-3">
            <h3 className="text-xs font-semibold text-foreground">
              Referenced Environment Variables ({effectiveEnvVars.length})
            </h3>
          </div>
          <div className="space-y-2 p-4">
            {effectiveEnvVars.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-background px-3 py-5 text-center text-xs text-muted-foreground">
                No runtime environment variables are required by this revision.
              </p>
            ) : (
              effectiveEnvVars.map((envVar) => (
                <EnvVarRow
                  key={envVar}
                  envVar={envVar}
                  paths={envPathsByVar[envVar] ?? []}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
