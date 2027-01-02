'use client';

import { useMemo, useState } from 'react';
import { Lock, Plus, Search } from 'lucide-react';
import type {
  FleetCatalogComponent,
  FleetComponentKind,
} from '@/types/fleet-config';
import type { FleetAgentOs } from '@/types/fleet-inventory';
import {
  FLEET_CATALOG_KIND_TABS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import { isExporterComponentLocked } from '../../lib/fleet-composer-egress';
import {
  matchesPlatformFilter,
  type StackTargetOsFilter,
} from '../../lib/fleet-stack-builder-utils';
import { FLEET_OS_LABEL } from '../../lib/fleet-constants';
import { FLEET_OS_STYLES } from '../../lib/fleet-ui-constants';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetComponentKindBadge } from '../shared/fleet-status-badge';

interface ComposerCatalogRailProps {
  components: FleetCatalogComponent[];
  catalogVersion?: string;
  targetOs?: StackTargetOsFilter;
  onTargetOsChange?: (_os: StackTargetOsFilter) => void;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onAdd: (_component: FleetCatalogComponent) => void;
}

const OS_FILTERS: ReadonlyArray<{ value: StackTargetOsFilter; label: string }> =
  [
    { value: 'all', label: 'All OS' },
    { value: 'linux', label: 'Linux' },
    { value: 'windows', label: 'Windows' },
  ];

export function ComposerCatalogRail({
  components,
  catalogVersion,
  targetOs: controlledOs,
  onTargetOsChange,
  isLoading,
  error,
  onRetry,
  onAdd,
}: ComposerCatalogRailProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<FleetComponentKind | 'all'>('all');
  const [localOs, setLocalOs] = useState<StackTargetOsFilter>('all');

  const activeOs = controlledOs ?? localOs;
  const setActiveOs = onTargetOsChange ?? setLocalOs;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return components.filter((item) => {
      if (tab !== 'all' && item.kind !== tab) {
        return false;
      }
      if (!matchesPlatformFilter(item.platforms, activeOs)) {
        return false;
      }
      return (
        !term ||
        item.type.toLowerCase().includes(term) ||
        (item.display_name ?? '').toLowerCase().includes(term)
      );
    });
  }, [activeOs, components, search, tab]);

  return (
    <div className="flex min-h-0 flex-col border-b border-border bg-surface-1 lg:border-b-0 lg:border-r">
      <div className="space-y-2 border-b border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
            Component Catalog
          </h3>
          {catalogVersion ? (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {catalogVersion}
            </span>
          ) : null}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search catalog components"
            placeholder="Search components…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div
          role="tablist"
          aria-label="Component kind"
          className="flex flex-wrap gap-1"
        >
          {FLEET_CATALOG_KIND_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={`h-7 cursor-pointer rounded border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                tab === item.value
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div
          role="tablist"
          aria-label="Filter catalog by OS"
          className="flex flex-wrap gap-1"
        >
          {OS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={activeOs === item.value}
              onClick={() => setActiveOs(item.value)}
              className={`h-6 cursor-pointer rounded border px-2 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeOs === item.value
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {error ? (
          <FleetErrorState error={error} onRetry={onRetry} />
        ) : isLoading ? (
          <FleetTableSkeleton rows={5} />
        ) : visible.length === 0 ? (
          <p className="p-4 text-center text-xs text-muted-foreground">
            No catalog components match.
          </p>
        ) : (
          visible.map((item) => {
            const composable =
              item.kind !== 'extension' && item.kind !== 'connector';
            const exporterLocked = isExporterComponentLocked(item);
            const lockLabel = item.supervisor_managed
              ? 'Supervisor managed'
              : exporterLocked
                ? 'Managed egress · Raw YAML'
                : composable
                  ? null
                  : 'Raw YAML only';
            return (
              <div
                key={`${item.kind}:${item.type}`}
                className="space-y-1.5 rounded-md border border-border bg-background p-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {item.display_name ?? item.type}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <FleetComponentKindBadge kind={item.kind} />
                      <span className="font-mono text-xs text-muted-foreground">
                        {item.type}
                      </span>
                    </div>
                  </div>
                  {lockLabel ? (
                    <span
                      title={
                        exporterLocked
                          ? 'Managed AR-IMMS egress is pre-wired. Use Raw YAML for custom exporter overrides.'
                          : undefined
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                    >
                      {exporterLocked ? (
                        <Lock
                          className="size-3 text-amber"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{lockLabel}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAdd(item)}
                      aria-label={`Add ${item.display_name ?? item.type}`}
                      className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
                {item.description ? (
                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                ) : null}
                {item.supported_signals?.length || item.platforms?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {item.supported_signals?.map((signal) => (
                      <span
                        key={signal}
                        className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                      >
                        {FLEET_SIGNAL_LABEL[signal]}
                      </span>
                    ))}
                    {item.platforms?.map((os) => {
                      const knownOs: FleetAgentOs | null =
                        os === 'linux'
                          ? 'linux'
                          : os === 'windows'
                            ? 'windows'
                            : null;
                      return (
                        <span
                          key={os}
                          className={`rounded border px-1.5 py-0.5 font-mono text-xs ${
                            knownOs
                              ? FLEET_OS_STYLES[knownOs]
                              : 'border-border bg-surface-2 text-muted-foreground'
                          }`}
                        >
                          {knownOs ? FLEET_OS_LABEL[knownOs] : os}
                        </span>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
