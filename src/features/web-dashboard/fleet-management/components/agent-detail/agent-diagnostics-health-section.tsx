'use client';

import { useMemo, useState } from 'react';
import { Activity, Copy, Check } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetComponentHealth } from '@/types/fleet-rollout';
import { formatUnixNanoTimestamp } from '../../lib/fleet-diagnostics-utils';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface AgentDiagnosticsHealthSectionProps {
  componentsHealth: FleetComponentHealth[];
  overallHealthy?: boolean;
  isLoading: boolean;
  conflictMessage: string | null;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
  onFilterLogsByComponent: (_componentId: string) => void;
}

export function AgentDiagnosticsHealthSection({
  componentsHealth,
  overallHealthy,
  isLoading,
  conflictMessage,
  isError,
  error,
  isFetching,
  onRetry,
  onFilterLogsByComponent,
}: AgentDiagnosticsHealthSectionProps) {
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [copiedErrorKey, setCopiedErrorKey] = useState<string | null>(null);

  const unhealthyCount = useMemo(
    () =>
      componentsHealth.filter(
        (c) => c.healthy === false || Boolean(c.last_error)
      ).length,
    [componentsHealth]
  );

  const distinctKinds = useMemo(() => {
    const kinds = new Set<string>();
    for (const item of componentsHealth) {
      if (item.kind?.trim()) {
        kinds.add(item.kind.trim().toLowerCase());
      }
    }
    return Array.from(kinds).sort();
  }, [componentsHealth]);

  const visibleComponents = useMemo(() => {
    if (filterMode === 'ALL') {
      return componentsHealth;
    }
    if (filterMode === 'UNHEALTHY') {
      return componentsHealth.filter(
        (c) => c.healthy === false || Boolean(c.last_error)
      );
    }
    return componentsHealth.filter(
      (c) => (c.kind ?? '').toLowerCase() === filterMode
    );
  }, [componentsHealth, filterMode]);

  async function handleCopyError(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedErrorKey(key);
      window.setTimeout(() => setCopiedErrorKey(null), 1200);
    } catch {
      setCopiedErrorKey(null);
    }
  }

  return (
    <DetailSection
      title="Component Health"
      count={componentsHealth.length}
      icon={<Activity className="size-3.5 text-primary" strokeWidth={1.8} />}
      rightSlot={
        overallHealthy !== undefined ? (
          <span
            className={`rounded border px-2 py-0.5 font-mono text-xs font-medium ${
              overallHealthy
                ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                : 'border-critical/35 bg-critical/10 text-critical'
            }`}
          >
            {overallHealthy ? 'Healthy' : 'Unhealthy'}
          </span>
        ) : null
      }
    >
      {conflictMessage ? (
        <div className="p-3.5 text-xs text-muted-foreground">
          Live component health is unavailable while the agent reports a
          diagnostics capability or connection conflict.
        </div>
      ) : isError ? (
        <FleetErrorState
          error={error}
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={3} />
      ) : componentsHealth.length === 0 ? (
        <div className="p-3.5 text-xs text-muted-foreground">
          No component health data reported by this agent.
        </div>
      ) : (
        <div className="space-y-3 p-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode('ALL')}
              className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium tabular-nums transition-colors ${
                filterMode === 'ALL'
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              All ({componentsHealth.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('UNHEALTHY')}
              className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium tabular-nums transition-colors ${
                filterMode === 'UNHEALTHY'
                  ? 'border-critical/40 bg-critical/10 text-critical'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              Unhealthy ({unhealthyCount})
            </button>
            {distinctKinds.length >= 2
              ? distinctKinds.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setFilterMode(kind)}
                    className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium capitalize transition-colors ${
                      filterMode === kind
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {kind}
                  </button>
                ))
              : null}
          </div>

          {visibleComponents.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-background p-4 text-center text-muted-foreground">
              No components match this health filter.
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-background">
              {visibleComponents.map((entry, idx) => {
                const name = entry.component_id || `Component ${idx + 1}`;
                const status = entry.status || 'UNKNOWN';
                const meta = [entry.kind, entry.pipeline]
                  .filter(Boolean)
                  .join(' · ');
                const statusTime = entry.status_time_unix_nano
                  ? formatUnixNanoTimestamp(entry.status_time_unix_nano)
                  : null;
                const rowKey = `${name}-${idx}`;

                return (
                  <div key={rowKey} className="space-y-2 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="truncate font-mono font-medium text-foreground">
                          {name}
                        </div>
                        {meta ? (
                          <div className="truncate font-mono text-muted-foreground">
                            {meta}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.component_id ? (
                          <button
                            type="button"
                            onClick={() =>
                              onFilterLogsByComponent(entry.component_id)
                            }
                            className="h-6 cursor-pointer rounded border border-border bg-surface-1 px-2 font-mono text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                          >
                            Filter logs
                          </button>
                        ) : null}
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-xs ${
                            entry.healthy === false
                              ? 'border-critical/35 bg-critical/10 text-critical'
                              : entry.healthy === true
                                ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                                : 'border-border bg-surface-2 text-foreground'
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>

                    {statusTime ? (
                      <div className="font-mono tabular-nums text-muted-foreground">
                        Reported: {statusTime}
                      </div>
                    ) : null}

                    {entry.last_error ? (
                      <div className="flex items-start justify-between gap-2 rounded border border-critical/35 bg-critical/10 px-2.5 py-1.5 font-mono text-xs text-critical">
                        <span className="min-w-0 break-words">
                          {entry.last_error}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyError(rowKey, entry.last_error!)
                          }
                          aria-label={`Copy error for ${name}`}
                          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-critical/15"
                        >
                          {copiedErrorKey === rowKey ? (
                            <Check className="size-3.5" aria-hidden="true" />
                          ) : (
                            <Copy className="size-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DetailSection>
  );
}
