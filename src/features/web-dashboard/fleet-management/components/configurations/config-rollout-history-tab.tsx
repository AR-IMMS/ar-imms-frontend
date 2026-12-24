'use client';

import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check, Copy, Rocket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFleetDeploymentListQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import type { FleetDeploymentStatus } from '@/types/fleet-rollout';
import { useFleetStore } from '../../hooks/useFleetStore';
import {
  FLEET_DEPLOYMENTS_PAGE_LIMIT,
  FLEET_ROLLOUT_STRATEGY_LABEL,
} from '../../lib/fleet-constants';
import { extractDeploymentCounts } from '../../lib/fleet-deployment-utils';
import {
  FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS,
  FLEET_ROUTES,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetDeploymentStatusBadge } from '../shared/fleet-status-badge';

function DeploymentIdCopy({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-1">
      <span
        title={id}
        className="font-mono text-xs font-semibold tabular-nums text-foreground"
      >
        {id.slice(0, 8)}
      </span>
      <button
        type="button"
        onClick={(e) => void handleCopy(e)}
        aria-label={`Copy deployment ID ${id.slice(0, 8)}`}
        className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        {copied ? (
          <Check className="size-3 text-neon-green" aria-hidden="true" />
        ) : (
          <Copy className="size-3" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface ConfigRolloutHistoryTabProps {
  configId: string;
}

export function ConfigRolloutHistoryTab({
  configId,
}: ConfigRolloutHistoryTabProps) {
  const router = useRouter();
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );
  const [statusFilter, setStatusFilter] = useState<
    FleetDeploymentStatus | 'ALL'
  >('ALL');
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [history, setHistory] = useState<Array<string | undefined>>([]);

  const deploymentsQuery = useFleetDeploymentListQuery({
    config_id: configId,
    limit: FLEET_DEPLOYMENTS_PAGE_LIMIT,
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    ...(cursor ? { cursor } : {}),
  });

  const deployments = deploymentsQuery.data?.data ?? [];
  const nextCursor = deploymentsQuery.data?.pagination.next_cursor ?? null;

  function resetPagination() {
    setCursor(undefined);
    setHistory([]);
  }

  function goToNext() {
    if (!nextCursor) return;
    setHistory((prev) => [...prev, cursor]);
    setCursor(nextCursor);
  }

  function goToPrevious() {
    if (history.length === 0) return;
    const prevCursor = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCursor(prevCursor);
  }

  function openDeployment(deploymentId: string) {
    setSelectedDeploymentId(deploymentId);
    router.push(FLEET_ROUTES.deployments);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('ALL');
              resetPagination();
            }}
            className={`h-7.5 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors ${
              statusFilter === 'ALL'
                ? 'border-primary/45 bg-primary/15 text-primary'
                : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
            }`}
          >
            All
          </button>
          {FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.value);
                  resetPagination();
                }}
                className={`h-7.5 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-primary/45 bg-primary/15 text-primary'
                    : 'border-border bg-surface-1 text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
        {deploymentsQuery.isError ? (
          <FleetErrorState
            error={deploymentsQuery.error}
            fallbackMessage="Unable to load rollout history for this configuration."
            onRetry={() => void deploymentsQuery.refetch()}
            isRetrying={deploymentsQuery.isFetching}
          />
        ) : deploymentsQuery.isLoading ? (
          <FleetTableSkeleton rows={4} />
        ) : deployments.length === 0 ? (
          <FleetEmptyState
            icon={Rocket}
            title="No rollouts found"
            description={
              statusFilter === 'ALL'
                ? 'This configuration has not been rolled out yet.'
                : 'No deployments match the selected status filter.'
            }
          />
        ) : (
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead className="bg-surface-2">
                <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Deployment ID
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Version
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Strategy
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Targets (Conv / Err / Total)
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Created At
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Created By
                  </th>
                  <th scope="col" className="w-10 px-4 py-3 text-right">
                    <span className="sr-only">Open deployment</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-xs">
                {deployments.map((dep) => {
                  const counts = extractDeploymentCounts(
                    dep.summary,
                    dep.total_targets
                  );
                  const versionLabel =
                    typeof dep.revision_version === 'number'
                      ? `v${dep.revision_version}`
                      : dep.revision_hash?.slice(0, 7) ||
                        dep.revision_id.slice(0, 7);
                  const strategyLabel =
                    dep.strategy && dep.strategy in FLEET_ROLLOUT_STRATEGY_LABEL
                      ? FLEET_ROLLOUT_STRATEGY_LABEL[
                          dep.strategy as keyof typeof FLEET_ROLLOUT_STRATEGY_LABEL
                        ]
                      : dep.strategy || 'Immediate';

                  return (
                    <tr
                      key={dep.deployment_id}
                      onClick={() => openDeployment(dep.deployment_id)}
                      className="group cursor-pointer transition-colors hover:bg-surface-2/60"
                    >
                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        <DeploymentIdCopy id={dep.deployment_id} />
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                          {versionLabel}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs text-foreground/90">
                        <span>{strategyLabel}</span>
                        {typeof dep.total_waves === 'number' &&
                        dep.total_waves > 1 ? (
                          <span className="ml-1.5 text-muted-foreground tabular-nums">
                            (w{dep.current_wave ?? 0}/{dep.total_waves})
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <FleetDeploymentStatusBadge status={dep.status} />
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs tabular-nums">
                        <span className="font-semibold text-neon-green">
                          {counts.converged}
                        </span>
                        <span className="px-1 text-muted-foreground">/</span>
                        <span
                          className={
                            counts.error > 0
                              ? 'font-semibold text-critical'
                              : 'text-muted-foreground'
                          }
                        >
                          {counts.error}
                        </span>
                        <span className="px-1 text-muted-foreground">/</span>
                        <span className="text-foreground">{counts.total}</span>
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs tabular-nums text-foreground/90">
                        {formatFleetTimestamp(dep.created_at)}
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <FleetActorIdentity
                          actorId={dep.created_by}
                          layout="compact"
                        />
                      </td>
                      <td className="px-4 py-3 align-middle text-right">
                        <ArrowUpRight
                          className="ml-auto size-4 text-muted-foreground transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FleetCursorPagination
        pageIndex={history.length}
        itemCount={deployments.length}
        hasPrevious={history.length > 0}
        nextCursor={nextCursor}
        canQuery
        isLoading={deploymentsQuery.isLoading}
        isFetching={deploymentsQuery.isFetching}
        isError={deploymentsQuery.isError}
        onPrevious={goToPrevious}
        onNext={goToNext}
      />
    </div>
  );
}
