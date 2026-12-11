'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import Stat from '@/components/common/stat';
import type { FleetAgent } from '@/types/fleet-inventory';
import { DeploymentPreflightRow } from './deployment-preflight-row';
import type {
  PreflightAgentEntry,
  PreflightStats,
} from './hooks/use-deployment-preflight';

type PreflightQuickFilter = 'ALL' | 'ISSUES' | 'MANUAL' | 'OFFLINE';

interface DeploymentStepPreflightProps {
  revisionId: string;
  agentIds: readonly string[];
  agentLookup: Map<string, FleetAgent>;
  entriesByAgent: Record<string, PreflightAgentEntry>;
  stats: PreflightStats;
  isRunning: boolean;
  excludedIds: ReadonlySet<string>;
  forceOverride: boolean;
  onToggleInclude: (_agentId: string) => void;
  onToggleForceOverride: (_next: boolean) => void;
  onRetryAgent: (_agentId: string) => void;
  onRerunAll: () => void;
}

export function DeploymentStepPreflight({
  revisionId,
  agentIds,
  agentLookup,
  entriesByAgent,
  stats,
  isRunning,
  excludedIds,
  forceOverride,
  onToggleInclude,
  onToggleForceOverride,
  onRetryAgent,
  onRerunAll,
}: DeploymentStepPreflightProps) {
  const [filter, setFilter] = useState<PreflightQuickFilter>('ALL');

  const visibleIds = useMemo(() => {
    if (filter === 'ALL') {
      return agentIds;
    }
    return agentIds.filter((id) => {
      const entry = entriesByAgent[id];
      if (!entry) return false;
      if (filter === 'ISSUES') {
        return (
          entry.status === 'error' || entry.compatibility?.compatible === false
        );
      }
      if (filter === 'MANUAL') {
        return entry.assignment?.managed_by === 'MANUAL';
      }
      return Boolean(entry.runtime && !entry.runtime.live);
    });
  }, [agentIds, entriesByAgent, filter]);

  return (
    <div className="space-y-3.5 text-xs">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        <Stat label="Total" value={String(stats.total)} />
        <Stat
          label="Ready (Online)"
          value={String(stats.readyOnline)}
          tone={stats.readyOnline > 0 ? 'text-neon-green' : undefined}
        />
        <Stat label="Already Current" value={String(stats.alreadyCurrent)} />
        <Stat label="Offline Pending" value={String(stats.offlinePending)} />
        <Stat
          label="Manual Locked"
          value={String(stats.manualLocked)}
          tone={stats.manualLocked > 0 ? 'text-amber' : undefined}
        />
        <Stat
          label="Incompatible"
          value={String(stats.incompatible)}
          tone={stats.incompatible > 0 ? 'text-critical' : undefined}
        />
      </div>

      {stats.manualLocked > 0 ? (
        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-amber/40 bg-amber/10 px-3.5 py-2.5">
          <input
            type="checkbox"
            checked={forceOverride}
            onChange={(event) => onToggleForceOverride(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-amber"
          />
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 font-semibold text-amber">
              <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Force Override MANUAL Locks ({stats.manualLocked}{' '}
                {stats.manualLocked === 1 ? 'agent' : 'agents'})
              </span>
            </div>
            <p className="text-muted-foreground">
              When unchecked, included MANUAL-locked agents are safely skipped
              by the backend with{' '}
              <span className="font-mono text-foreground">OWNED_BY_MANUAL</span>
              . Enabling this sets{' '}
              <span className="font-mono text-foreground">
                force_override: true
              </span>{' '}
              for the deployment.
            </p>
          </div>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${agentIds.length})` },
              {
                id: 'ISSUES',
                label: `Issues (${stats.incompatible + stats.checkErrors})`,
              },
              { id: 'MANUAL', label: `Manual (${stats.manualLocked})` },
              { id: 'OFFLINE', label: `Offline (${stats.offlinePending})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                filter === tab.id
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRerunAll}
          disabled={isRunning}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isRunning ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRunning ? 'Running checks…' : 'Re-run Checks'}</span>
        </button>
      </div>

      <div className="custom-scrollbar max-h-72 overflow-auto rounded-lg border border-border bg-background">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-2">
            <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="px-3 py-2">
                Agent
              </th>
              <th scope="col" className="px-3 py-2">
                Compatibility
              </th>
              <th scope="col" className="px-3 py-2">
                Runtime
              </th>
              <th scope="col" className="px-3 py-2">
                Managed By
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleIds.map((agentId) => (
              <DeploymentPreflightRow
                key={agentId}
                agentId={agentId}
                revisionId={revisionId}
                entry={entriesByAgent[agentId]}
                agent={agentLookup.get(agentId)}
                isIncluded={!excludedIds.has(agentId)}
                onToggleInclude={onToggleInclude}
                onRetryAgent={onRetryAgent}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
