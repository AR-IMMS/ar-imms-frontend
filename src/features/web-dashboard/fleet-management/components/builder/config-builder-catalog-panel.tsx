'use client';

import { ChevronDown, ChevronRight, Layers, Lock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  FleetCatalogComponent,
  FleetComponentKind,
  FleetConfigurationPlatform,
} from '@/types/fleet-config';
import { isVisualExporterAllowed } from '../../lib/fleet-composer-egress';
import {
  getCatalogDisplayPlatforms,
  isComponentCompatibleWithPlatform,
} from '../../lib/fleet-config-builder-utils';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface ConfigBuilderCatalogPanelProps {
  components: FleetCatalogComponent[];
  catalogVersion?: string;
  platform: FleetConfigurationPlatform;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onAddComponent: (_component: FleetCatalogComponent) => void;
  onOpenTemplates: () => void;
}

const CATALOG_GROUPS: ReadonlyArray<{
  kind: FleetComponentKind;
  label: string;
  dotClass: string;
}> = [
  { kind: 'receiver', label: 'RECEIVERS', dotClass: 'bg-emerald-400' },
  { kind: 'processor', label: 'PROCESSORS', dotClass: 'bg-amber-400' },
  { kind: 'exporter', label: 'EXPORTERS', dotClass: 'bg-sky-400' },
  { kind: 'extension', label: 'EXTENSIONS', dotClass: 'bg-violet-400' },
];

export function ConfigBuilderCatalogPanel({
  components,
  catalogVersion,
  platform,
  isLoading,
  error,
  onRetry,
  onAddComponent,
  onOpenTemplates,
}: ConfigBuilderCatalogPanelProps) {
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<
    Partial<Record<FleetComponentKind, boolean>>
  >({});

  const grouped = useMemo(() => {
    const term = search.trim().toLowerCase();
    return CATALOG_GROUPS.map((group) => {
      const items = components.filter((item) => {
        if (item.kind !== group.kind) {
          return false;
        }
        if (!term) {
          return true;
        }
        return (
          item.type.toLowerCase().includes(term) ||
          (item.display_name ?? '').toLowerCase().includes(term)
        );
      });
      return { ...group, items };
    });
  }, [components, search]);

  function toggleGroup(kind: FleetComponentKind) {
    setCollapsed((prev) => ({ ...prev, [kind]: !prev[kind] }));
  }

  return (
    <aside className="flex h-full min-h-0 w-full shrink-0 flex-col border-b border-border bg-surface-1 lg:w-[272px] lg:border-b-0 lg:border-r">
      <div className="shrink-0 space-y-2.5 border-b border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-tight text-foreground">
            Component Catalog
          </h2>
          {catalogVersion ? (
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {catalogVersion}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onOpenTemplates}
          className="inline-flex h-8.5 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary/45 bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Layers className="size-3.5" aria-hidden="true" />
          <span>Bundle from Templates</span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search catalog components"
            placeholder="Search components..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {error ? (
          <FleetErrorState error={error} onRetry={onRetry} />
        ) : isLoading ? (
          <FleetTableSkeleton rows={6} />
        ) : (
          grouped.map((group) => {
            const isCollapsed = Boolean(collapsed[group.kind]);
            if (search.trim() && group.items.length === 0) {
              return null;
            }
            return (
              <section key={group.kind} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.kind)}
                  className="flex w-full cursor-pointer items-center justify-between rounded px-1 py-0.5 text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span className="inline-flex items-center gap-1">
                    {isCollapsed ? (
                      <ChevronRight className="size-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-3" aria-hidden="true" />
                    )}
                    <span>
                      {group.label} ({group.items.length})
                    </span>
                  </span>
                </button>

                {!isCollapsed ? (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const displayPlatforms = getCatalogDisplayPlatforms(
                        item.platforms
                      );
                      const compatible = isComponentCompatibleWithPlatform(
                        item.platforms,
                        platform
                      );
                      const isExtension = item.kind === 'extension';
                      const isManagedLock = Boolean(item.supervisor_managed);
                      const isOtherExporter =
                        item.kind === 'exporter' &&
                        !isVisualExporterAllowed(item);
                      const readOnlyRaw =
                        isExtension || isManagedLock || isOtherExporter;

                      const tooltip = !compatible
                        ? `Requires ${displayPlatforms.join(' / ')} — switch target OS to add`
                        : isManagedLock
                          ? 'Managed exclusively by OpAMP Supervisor'
                          : isExtension
                            ? 'Extensions are edited directly in Raw YAML mode'
                            : isOtherExporter
                              ? 'Use Raw YAML mode for custom exporters'
                              : item.kind === 'exporter'
                                ? item.type === 'otlp_http'
                                  ? 'Click to inspect managed otlp_http exporter'
                                  : `Add ${item.type} exporter to pipeline`
                                : item.description ||
                                  `Add ${item.type} to pipeline`;

                      return (
                        <button
                          key={`${item.kind}:${item.type}`}
                          type="button"
                          title={tooltip}
                          disabled={!compatible}
                          onClick={() => onAddComponent(item)}
                          className={`group flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            !compatible
                              ? 'cursor-not-allowed border-border/50 bg-background/40 opacity-45'
                              : readOnlyRaw
                                ? 'cursor-pointer border-border/70 bg-background/70 hover:border-border hover:bg-surface-2/60'
                                : 'cursor-pointer border-border bg-background hover:border-primary/50 hover:bg-surface-2'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${group.dotClass}`}
                              aria-hidden="true"
                            />
                            <span className="truncate font-mono text-xs font-medium text-foreground">
                              {item.type}
                            </span>
                            {readOnlyRaw ? (
                              <Lock
                                className="size-3 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {isExtension ? (
                              <span className="rounded border border-border bg-surface-2 px-1 py-0.5 font-mono text-[9px] text-muted-foreground">
                                YAML
                              </span>
                            ) : (
                              displayPlatforms.map((os) => (
                                <span
                                  key={os}
                                  className={`rounded border px-1 py-0.5 font-mono text-[9px] leading-none ${
                                    os === platform
                                      ? 'border-border bg-surface-2 text-foreground/85'
                                      : 'border-border/60 bg-background text-muted-foreground/70'
                                  }`}
                                >
                                  {os === 'windows' ? 'win' : 'linux'}
                                </span>
                              ))
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </section>
            );
          })
        )}
      </div>
    </aside>
  );
}
