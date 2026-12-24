'use client';

import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check, Copy, RefreshCw, Rocket } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFleetConfigurationRevisionsQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import {
  useCancelFleetDeploymentMutation,
  useResumeFleetDeploymentMutation,
} from '@/hooks/fleet/use-fleet-rollout-mutations';
import { useFleetDeploymentListQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetDeploymentStatus,
  FleetDeploymentSummary,
} from '@/types/fleet-rollout';
import { useCursorPagination } from '../../hooks/useCursorPagination';
import { useFleetStore } from '../../hooks/useFleetStore';
import {
  FLEET_DEPLOYMENTS_PAGE_LIMIT,
  FLEET_DEPLOYMENT_STATUS_LABEL,
} from '../../lib/fleet-constants';
import {
  canCancelDeployment,
  canResumeDeployment,
  extractDeploymentCounts,
  formatDeploymentStrategy,
  formatDeploymentWave,
  formatShortDeploymentId,
} from '../../lib/fleet-deployment-utils';
import {
  FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS,
  FLEET_ROUTES,
  formatFleetShortTimestamp,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import {
  FleetFilterChipsBar,
  FleetFilterSelectMenu,
  useFilterMenuDismiss,
  type FleetActiveFilterChip,
  type FleetFilterOption,
} from '../shared/fleet-filter-menu';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetDeploymentStatusBadge } from '../shared/fleet-status-badge';
import { RolloutProgressCell } from './rollout-progress-cell';

type PendingRolloutAction = {
  kind: 'resume' | 'cancel';
  deployment: FleetDeploymentSummary;
};

function DeploymentIdCopy({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const shortId = formatShortDeploymentId(id);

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
    <div className="inline-flex items-center gap-1.5">
      <span
        translate="no"
        title={id}
        className="font-mono text-xs font-semibold tabular-nums text-foreground"
      >
        {shortId}
      </span>
      <button
        type="button"
        onClick={(e) => void handleCopy(e)}
        aria-label={`Copy rollout ID ${shortId}`}
        title={copied ? 'Copied' : 'Copy full deployment ID'}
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
  const { canExecuteRollout } = useFleetPermissions();
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );

  const [statusFilter, setStatusFilter] = useState<
    FleetDeploymentStatus | 'ALL'
  >('ALL');
  const [revisionFilter, setRevisionFilter] = useState<string | 'ALL'>('ALL');
  const [openMenu, setOpenMenu] = useState<'status' | 'version' | null>(null);
  const [pendingAction, setPendingAction] =
    useState<PendingRolloutAction | null>(null);

  const filterBarRef = useRef<HTMLDivElement>(null);
  const actionIdempotencyRef = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const closeMenus = useCallback(() => setOpenMenu(null), []);
  useFilterMenuDismiss(filterBarRef, openMenu !== null, closeMenus);

  const pagination = useCursorPagination();
  const resumeMutation = useResumeFleetDeploymentMutation();
  const cancelMutation = useCancelFleetDeploymentMutation();

  const revisionsQuery = useFleetConfigurationRevisionsQuery(configId, {
    limit: 100,
  });

  const versionOptions = useMemo<FleetFilterOption<string>[]>(() => {
    const revisions = revisionsQuery.data?.data ?? [];
    return revisions.map((rev, index) => ({
      value: rev.revision_id,
      label: index === 0 ? `v${rev.version} (latest)` : `v${rev.version}`,
    }));
  }, [revisionsQuery.data?.data]);

  const deploymentsQuery = useFleetDeploymentListQuery(
    {
      config_id: configId,
      limit: FLEET_DEPLOYMENTS_PAGE_LIMIT,
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      ...(revisionFilter !== 'ALL' ? { revision_id: revisionFilter } : {}),
      ...(pagination.cursor ? { cursor: pagination.cursor } : {}),
    },
    true,
    { pollWhileAnyInProgress: true }
  );

  const deployments = deploymentsQuery.data?.data ?? [];
  const nextCursor = deploymentsQuery.data?.pagination.next_cursor ?? null;

  const activeChips: FleetActiveFilterChip[] = [];
  if (statusFilter !== 'ALL') {
    activeChips.push({
      key: 'status',
      label: `Status: ${FLEET_DEPLOYMENT_STATUS_LABEL[statusFilter]}`,
      onClear: () => {
        setStatusFilter('ALL');
        pagination.reset();
      },
    });
  }
  if (revisionFilter !== 'ALL') {
    const selectedLabel =
      versionOptions.find((opt) => opt.value === revisionFilter)?.label ??
      revisionFilter.slice(0, 8);
    activeChips.push({
      key: 'version',
      label: `Version: ${selectedLabel}`,
      onClear: () => {
        setRevisionFilter('ALL');
        pagination.reset();
      },
    });
  }

  function openDeployment(deploymentId: string) {
    setSelectedDeploymentId(deploymentId);
    router.push(FLEET_ROUTES.deployments);
  }

  function openActionDialog(
    kind: 'resume' | 'cancel',
    deployment: FleetDeploymentSummary
  ) {
    resumeMutation.reset();
    cancelMutation.reset();
    actionIdempotencyRef.current = null;
    setPendingAction({ kind, deployment });
  }

  function closeActionDialog() {
    resumeMutation.reset();
    cancelMutation.reset();
    actionIdempotencyRef.current = null;
    setPendingAction(null);
  }

  function confirmPendingAction() {
    if (!pendingAction) return;
    const { kind, deployment } = pendingAction;
    const signature = `${kind}:${deployment.deployment_id}`;
    if (
      !actionIdempotencyRef.current ||
      actionIdempotencyRef.current.signature !== signature
    ) {
      actionIdempotencyRef.current = {
        signature,
        key: createFleetIdempotencyKey(),
      };
    }

    const variables = {
      deploymentId: deployment.deployment_id,
      idempotencyKey: actionIdempotencyRef.current.key,
    };

    const mutation = kind === 'resume' ? resumeMutation : cancelMutation;
    mutation.mutate(variables, {
      onSuccess: () => {
        actionIdempotencyRef.current = null;
        setPendingAction(null);
      },
    });
  }

  const activeMutation =
    pendingAction?.kind === 'resume' ? resumeMutation : cancelMutation;
  const actionError = activeMutation.isError
    ? isApiError(activeMutation.error)
      ? activeMutation.error.message
      : `Failed to ${pendingAction?.kind ?? 'update'} rollout.`
    : undefined;

  const totalCountLabel =
    deployments.length === 1 && !nextCursor
      ? '1 rollout'
      : `${deployments.length}${nextCursor ? '+' : ''} rollouts`;

  return (
    <div className="space-y-3">
      <div ref={filterBarRef} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <FleetFilterSelectMenu
              label="Status"
              allLabel="All statuses"
              value={statusFilter}
              options={FLEET_DEPLOYMENT_STATUS_FILTER_OPTIONS}
              isOpen={openMenu === 'status'}
              onToggleOpen={() =>
                setOpenMenu((prev) => (prev === 'status' ? null : 'status'))
              }
              onSelect={(next) => {
                setStatusFilter(next);
                setOpenMenu(null);
                pagination.reset();
              }}
            />

            <FleetFilterSelectMenu
              label="Version"
              allLabel="All versions"
              value={revisionFilter}
              options={versionOptions}
              isOpen={openMenu === 'version'}
              onToggleOpen={() =>
                setOpenMenu((prev) => (prev === 'version' ? null : 'version'))
              }
              onSelect={(next) => {
                setRevisionFilter(next);
                setOpenMenu(null);
                pagination.reset();
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            {deploymentsQuery.data ? (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {totalCountLabel}
              </span>
            ) : null}
            <button
              type="button"
              aria-label="Refresh rollout history"
              title="Refresh rollout history"
              onClick={() => void deploymentsQuery.refetch()}
              disabled={deploymentsQuery.isFetching}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <RefreshCw
                className={`size-3.5 ${deploymentsQuery.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <FleetFilterChipsBar chips={activeChips} />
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
          <FleetTableSkeleton rows={5} />
        ) : deployments.length === 0 ? (
          <FleetEmptyState
            icon={Rocket}
            title="No rollouts found"
            description={
              statusFilter === 'ALL' && revisionFilter === 'ALL'
                ? 'This configuration has not been rolled out yet.'
                : 'No deployments match the selected filters.'
            }
          />
        ) : (
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead className="bg-surface-2">
                <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Rollout
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Version
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Progress
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Strategy
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Started
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    By
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right whitespace-nowrap"
                  >
                    Actions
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
                  const waveLabel = formatDeploymentWave(
                    dep.current_wave,
                    dep.total_waves
                  );
                  const strategyLabel = formatDeploymentStrategy(dep);
                  const showResume =
                    canExecuteRollout && canResumeDeployment(dep.status);
                  const showCancel =
                    canExecuteRollout && canCancelDeployment(dep.status);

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

                      <td className="px-3 py-3 align-middle">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <FleetDeploymentStatusBadge status={dep.status} />
                            {dep.status === 'ROLLED_BACK' &&
                            dep.auto_rollback ? (
                              <span
                                title="Automatic rollback triggered"
                                className="inline-flex items-center rounded-full border border-amber/35 bg-amber/10 px-2 py-0.5 text-[11px] font-medium text-amber"
                              >
                                Auto
                              </span>
                            ) : null}
                          </div>

                          {dep.status === 'IN_PROGRESS' && waveLabel ? (
                            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                              Wave {waveLabel}
                            </p>
                          ) : dep.status === 'SCHEDULED' && dep.scheduled_at ? (
                            <p
                              title={formatFleetTimestamp(dep.scheduled_at)}
                              className="font-mono text-[11px] tabular-nums text-muted-foreground"
                            >
                              Runs {formatFleetShortTimestamp(dep.scheduled_at)}
                            </p>
                          ) : dep.status === 'PAUSED' && dep.paused_reason ? (
                            <p
                              title={dep.paused_reason}
                              className="max-w-[210px] truncate text-[11px] text-muted-foreground"
                            >
                              {dep.paused_reason}
                            </p>
                          ) : dep.status === 'COMPLETED_WITH_FAILURES' &&
                            counts.error > 0 ? (
                            <p className="font-mono text-[11px] tabular-nums text-critical">
                              {counts.error} failed
                            </p>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-3 py-3 align-middle">
                        <RolloutProgressCell
                          counts={counts}
                          isRollingOut={dep.status === 'IN_PROGRESS'}
                        />
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs text-foreground/90">
                        {strategyLabel}
                      </td>

                      <td
                        title={formatFleetTimestamp(dep.created_at)}
                        className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs tabular-nums text-foreground/90"
                      >
                        {formatFleetShortTimestamp(dep.created_at)}
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        <FleetActorIdentity
                          actorId={dep.created_by}
                          layout="compact"
                        />
                      </td>

                      <td
                        className="px-4 py-3 align-middle text-right whitespace-nowrap"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {showResume ? (
                            <button
                              type="button"
                              onClick={() => openActionDialog('resume', dep)}
                              className="inline-flex h-7 cursor-pointer items-center rounded border border-primary/50 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              Resume
                            </button>
                          ) : null}
                          {showCancel ? (
                            <button
                              type="button"
                              onClick={() => openActionDialog('cancel', dep)}
                              className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2/60 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              Cancel
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openDeployment(dep.deployment_id)}
                            aria-label={`Open rollout ${dep.deployment_id.slice(0, 8)}`}
                            title="Open deployment detail"
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ArrowUpRight
                              className="size-4"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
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
        pageIndex={pagination.pageIndex}
        itemCount={deployments.length}
        hasPrevious={pagination.hasPrevious}
        nextCursor={nextCursor}
        canQuery
        itemLabel={{ singular: 'rollout', plural: 'rollouts' }}
        isLoading={deploymentsQuery.isLoading}
        isFetching={deploymentsQuery.isFetching}
        isError={deploymentsQuery.isError}
        onPrevious={pagination.goToPrevious}
        onNext={() => pagination.goToNext(nextCursor)}
      />

      {pendingAction ? (
        <FleetConfirmDialog
          title={
            pendingAction.kind === 'resume'
              ? 'Resume paused rollout?'
              : 'Cancel rollout?'
          }
          description={
            pendingAction.kind === 'resume'
              ? `Rollout ${pendingAction.deployment.deployment_id.slice(0, 8)} will transition back to Rolling out and continue dispatching remaining queued waves.`
              : `Queued targets in rollout ${pendingAction.deployment.deployment_id.slice(0, 8)} will be marked SKIPPED (DEPLOYMENT_CANCELLED). Already-dispatched targets keep their current assignment.`
          }
          confirmLabel={
            pendingAction.kind === 'resume'
              ? 'Resume Rollout'
              : 'Cancel Rollout'
          }
          tone={pendingAction.kind === 'resume' ? 'primary' : 'danger'}
          errorMessage={actionError}
          isPending={activeMutation.isPending}
          onCancel={closeActionDialog}
          onConfirm={confirmPendingAction}
        />
      ) : null}
    </div>
  );
}
