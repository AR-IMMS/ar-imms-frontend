'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, RotateCcw, Search, Server, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAgent } from '@/types/fleet-inventory';
import type {
  FleetDeploymentTarget,
  FleetDeploymentTargetState,
} from '@/types/fleet-rollout';
import {
  canRollbackDeploymentTarget,
  formatSkipReason,
} from '../../lib/fleet-deployment-utils';
import {
  FLEET_DEPLOYMENT_TARGET_STATE_OPTIONS,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import {
  FleetDeploymentTargetAssignmentStateBadge,
  FleetDeploymentTargetStateBadge,
} from '../shared/fleet-status-badge';

interface DeploymentTargetsSectionProps {
  targets: FleetDeploymentTarget[];
  agentLookup: Map<string, FleetAgent>;
  canExecuteRollout: boolean;
  onInspectAgent: (_agentId: string) => void;
  onRequestRollback: (_target: FleetDeploymentTarget) => void;
}

export function DeploymentTargetsSection({
  targets,
  agentLookup,
  canExecuteRollout,
  onInspectAgent,
  onRequestRollback,
}: DeploymentTargetsSectionProps) {
  const [stateFilter, setStateFilter] = useState<
    FleetDeploymentTargetState | 'ALL'
  >('ALL');
  const [search, setSearch] = useState('');

  const stateCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const target of targets) {
      map[target.state] = (map[target.state] ?? 0) + 1;
    }
    return map;
  }, [targets]);

  const visibleTargets = useMemo(() => {
    const term = search.trim().toLowerCase();
    return targets.filter((target) => {
      if (stateFilter !== 'ALL' && target.state !== stateFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const agentInfo = agentLookup.get(target.agent_id);
      const displayName = target.hostname || agentInfo?.node?.name || '';
      return (
        target.agent_id.toLowerCase().includes(term) ||
        displayName.toLowerCase().includes(term) ||
        (target.last_error ?? '').toLowerCase().includes(term) ||
        (target.skip_reason ?? '').toLowerCase().includes(term)
      );
    });
  }, [agentLookup, search, stateFilter, targets]);

  return (
    <DetailSection
      title="Target Agents"
      rightSlot={
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {visibleTargets.length === targets.length
            ? targets.length
            : `${visibleTargets.length}/${targets.length}`}
        </span>
      }
      icon={<Server className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <div className="space-y-3 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStateFilter('ALL')}
            className={`h-7 cursor-pointer rounded border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              stateFilter === 'ALL'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            All ({targets.length})
          </button>
          {FLEET_DEPLOYMENT_TARGET_STATE_OPTIONS.map((opt) => {
            const count = stateCounts[opt.value] ?? 0;
            const active = stateFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStateFilter(opt.value)}
                className={`h-7 cursor-pointer rounded border px-2.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : count === 0
                      ? 'border-border bg-background text-muted-foreground opacity-60 hover:text-foreground hover:opacity-100'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter target agents"
            placeholder="Search by Agent ID, node name, error, or skip reason…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background pr-8 pl-9 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear target filter"
              className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {visibleTargets.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-background p-6 text-center text-muted-foreground">
            No target agents match the active filter.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-background">
            {visibleTargets.map((target) => {
              const agentInfo = agentLookup.get(target.agent_id);
              const displayName =
                target.hostname || agentInfo?.node?.name || null;
              const rollbackAllowed = canRollbackDeploymentTarget(target);
              const hasSecondaryMeta = Boolean(
                target.skip_reason || target.previous_revision_id
              );

              return (
                <div
                  key={target.agent_id}
                  className="px-3.5 py-2.5 transition-colors hover:bg-surface-1"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono font-semibold text-foreground">
                          {displayName ??
                            `Agent ${target.agent_id.slice(0, 8)}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectAgent(target.agent_id)}
                          title="Open agent in Fleet Inventory"
                          aria-label={`Inspect agent ${target.agent_id}`}
                          className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ArrowUpRight
                            className="size-3.5"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
                        <CopyableUserId value={target.agent_id} size="xs" />
                        {target.updated_at ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatFleetTimestamp(target.updated_at)}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {typeof target.wave_index === 'number' ? (
                        <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                          W{target.wave_index}
                        </span>
                      ) : null}
                      <FleetDeploymentTargetStateBadge state={target.state} />
                      <FleetDeploymentTargetAssignmentStateBadge
                        assignmentState={target.assignment_state}
                      />
                      {target.managed_by ? (
                        <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                          {target.managed_by}
                        </span>
                      ) : null}
                      {canExecuteRollout ? (
                        rollbackAllowed ? (
                          <button
                            type="button"
                            title="Roll back this target to its previous revision"
                            onClick={() => onRequestRollback(target)}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-amber/40 bg-amber/10 px-2 font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <RotateCcw className="size-3" aria-hidden="true" />
                            <span>Rollback</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label="Rollback unavailable"
                            title={
                              target.can_rollback === false
                                ? 'Rollback unavailable for this target'
                                : target.previous_revision_id
                                  ? 'Rollback available only for Dispatched targets'
                                  : 'No previous_revision_id recorded for this target'
                            }
                            className="inline-flex size-7 cursor-not-allowed items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground opacity-45"
                          >
                            <RotateCcw className="size-3" aria-hidden="true" />
                          </button>
                        )
                      ) : null}
                    </div>
                  </div>

                  {hasSecondaryMeta ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2 text-muted-foreground">
                      {target.skip_reason ? (
                        <span className="rounded border border-amber/35 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                          {formatSkipReason(target.skip_reason)}
                        </span>
                      ) : null}
                      {target.previous_revision_id ? (
                        <span className="inline-flex items-center gap-1">
                          <span>Prev rev:</span>
                          <CopyableUserId
                            value={target.previous_revision_id}
                            size="xs"
                          />
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {target.last_error ? (
                    <div
                      role="note"
                      className="mt-2 rounded border border-critical/35 bg-critical/10 px-2.5 py-1.5 font-mono text-xs break-words text-critical"
                    >
                      {target.last_error}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DetailSection>
  );
}
