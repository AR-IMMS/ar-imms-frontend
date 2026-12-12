'use client';

import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type {
  FleetCatalogComponent,
  FleetComponentKind,
} from '@/types/fleet-config';
import {
  FLEET_CATALOG_KIND_TABS,
  FLEET_SIGNAL_LABEL,
} from '../../lib/fleet-composer-constants';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetComponentKindBadge } from '../shared/fleet-status-badge';

interface ComposerCatalogRailProps {
  components: FleetCatalogComponent[];
  catalogVersion?: string;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onAdd: (_component: FleetCatalogComponent) => void;
}

export function ComposerCatalogRail({
  components,
  catalogVersion,
  isLoading,
  error,
  onRetry,
  onAdd,
}: ComposerCatalogRailProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<FleetComponentKind | 'all'>('all');

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return components.filter((item) => {
      if (tab !== 'all' && item.kind !== tab) {
        return false;
      }
      return (
        !term ||
        item.type.toLowerCase().includes(term) ||
        (item.display_name ?? '').toLowerCase().includes(term)
      );
    });
  }, [components, search, tab]);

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
            const lockLabel = item.supervisor_managed
              ? 'Supervisor managed'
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
                    <span className="shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {lockLabel}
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
                {item.supported_signals?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {item.supported_signals.map((signal) => (
                      <span
                        key={signal}
                        className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                      >
                        {FLEET_SIGNAL_LABEL[signal]}
                      </span>
                    ))}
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
