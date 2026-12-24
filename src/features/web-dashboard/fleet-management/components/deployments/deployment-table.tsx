'use client';

import { ArrowUpRight, Check, ChevronRight, Copy, Rocket } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FleetDeploymentSummary } from '@/types/fleet-rollout';
import {
  canCancelDeployment,
  canResumeDeployment,
  extractDeploymentCounts,
  formatDeploymentStrategy,
  formatDeploymentWave,
  formatShortDeploymentId,
} from '../../lib/fleet-deployment-utils';
import {
  formatFleetShortTimestamp,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { RolloutProgressCell } from '../configurations/rollout-progress-cell';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetDeploymentStatusBadge } from '../shared/fleet-status-badge';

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
    <div className="inline-flex items-center gap-1">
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
        aria-label={`Copy deployment ID ${shortId}`}
        title={copied ? 'Copied' : 'Copy full deployment ID'}
        className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

interface DeploymentTableProps {
  deployments: FleetDeploymentSummary[];
  configNameById: ReadonlyMap<string, string>;
  selectedDeploymentId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canExecuteRollout: boolean;
  onRetry: () => void;
  onSelectDeployment: (_deploymentId: string) => void;
  onOpenRevision: (_deployment: FleetDeploymentSummary) => void;
  onRequestResume?: (_deployment: FleetDeploymentSummary) => void;
  onRequestCancel?: (_deployment: FleetDeploymentSummary) => void;
  onNewDeployment: () => void;
}

export function DeploymentTable({
  deployments,
  configNameById,
  selectedDeploymentId,
  isLoading,
  isError,
  error,
  isFetching,
  canExecuteRollout,
  onRetry,
  onSelectDeployment,
  onOpenRevision,
  onRequestResume,
  onRequestCancel,
  onNewDeployment,
}: DeploymentTableProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load bulk deployments. Check your permissions and try again."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={5} />
      ) : deployments.length === 0 ? (
        <FleetEmptyState
          icon={Rocket}
          title="No bulk deployments found"
          description="Launch a bulk rollout to push a validated configuration revision across multiple Fleet agents with pre-flight compatibility checks."
          action={
            canExecuteRollout ? (
              <button
                type="button"
                onClick={onNewDeployment}
                className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                New Deployment
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                  Deployment
                </th>
                <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                  Revision
                </th>
                <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                  Rollout Progress
                </th>
                <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                  Status
                </th>
                <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                  Created By
                </th>
                <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                  Created At
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-right whitespace-nowrap"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {deployments.map((deployment) => {
                const isSelected =
                  selectedDeploymentId === deployment.deployment_id;
                const counts = extractDeploymentCounts(
                  deployment.summary,
                  deployment.total_targets
                );
                const strategyLabel = formatDeploymentStrategy(deployment);
                const waveLabel = formatDeploymentWave(
                  deployment.current_wave,
                  deployment.total_waves
                );
                const configName = deployment.config_id
                  ? configNameById.get(deployment.config_id)
                  : undefined;
                const versionPart =
                  typeof deployment.revision_version === 'number'
                    ? `v${deployment.revision_version}`
                    : deployment.revision_hash
                      ? `rev-${deployment.revision_hash.slice(0, 7)}`
                      : `rev-${formatShortDeploymentId(deployment.revision_id)}`;
                const revisionDisplay = configName
                  ? `${configName} · ${versionPart}`
                  : versionPart;

                const showResume =
                  canExecuteRollout &&
                  Boolean(onRequestResume) &&
                  canResumeDeployment(deployment.status);
                const showCancel =
                  canExecuteRollout &&
                  Boolean(onRequestCancel) &&
                  canCancelDeployment(deployment.status);

                return (
                  <tr
                    key={deployment.deployment_id}
                    onClick={() => onSelectDeployment(deployment.deployment_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2'
                    }`}
                  >
                    <td className="px-4 py-2.5 align-middle whitespace-nowrap">
                      <div className="space-y-1">
                        <DeploymentIdCopy id={deployment.deployment_id} />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                            {strategyLabel}
                          </span>
                          {deployment.force_override ? (
                            <span className="inline-flex items-center rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber">
                              Force Override
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1">
                          <span
                            title={deployment.revision_id}
                            className="max-w-[240px] truncate font-mono text-xs font-medium text-foreground"
                          >
                            {revisionDisplay}
                          </span>
                          <button
                            type="button"
                            title="Open revision in Configuration Detail"
                            aria-label={`Open revision ${revisionDisplay}`}
                            onClick={() => onOpenRevision(deployment)}
                            className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ArrowUpRight
                              className="size-3.5"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                        {deployment.revision_hash ? (
                          <div
                            title={deployment.revision_hash}
                            className="font-mono text-[11px] tabular-nums text-muted-foreground"
                          >
                            SHA {deployment.revision_hash.slice(0, 7)}
                          </div>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <RolloutProgressCell
                        counts={counts}
                        isRollingOut={deployment.status === 'IN_PROGRESS'}
                      />
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <FleetDeploymentStatusBadge
                            status={deployment.status}
                          />
                          {deployment.status === 'ROLLED_BACK' &&
                          deployment.auto_rollback ? (
                            <span
                              title="Automatic rollback triggered"
                              className="inline-flex items-center rounded-full border border-amber/35 bg-amber/10 px-2 py-0.5 text-[11px] font-medium text-amber"
                            >
                              Auto
                            </span>
                          ) : null}
                        </div>

                        {deployment.status === 'IN_PROGRESS' && waveLabel ? (
                          <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            Wave {waveLabel}
                          </p>
                        ) : deployment.status === 'SCHEDULED' &&
                          deployment.scheduled_at ? (
                          <p
                            title={formatFleetTimestamp(
                              deployment.scheduled_at
                            )}
                            className="font-mono text-[11px] tabular-nums text-muted-foreground"
                          >
                            Runs{' '}
                            {formatFleetShortTimestamp(deployment.scheduled_at)}
                          </p>
                        ) : deployment.status === 'PAUSED' &&
                          deployment.paused_reason ? (
                          <p
                            title={deployment.paused_reason}
                            className="max-w-[210px] truncate text-[11px] text-muted-foreground"
                          >
                            {deployment.paused_reason}
                          </p>
                        ) : deployment.status === 'COMPLETED_WITH_FAILURES' &&
                          counts.error > 0 ? (
                          <p className="font-mono text-[11px] tabular-nums text-critical">
                            {counts.error} failed
                          </p>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <FleetActorIdentity
                        actorId={deployment.created_by}
                        layout="compact"
                      />
                    </td>

                    <td
                      title={formatFleetTimestamp(deployment.created_at)}
                      className="px-3 py-2.5 align-middle whitespace-nowrap font-mono tabular-nums text-foreground/90"
                    >
                      {formatFleetShortTimestamp(deployment.created_at)}
                    </td>

                    <td
                      className="px-4 py-2.5 align-middle text-right whitespace-nowrap"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {showResume ? (
                          <button
                            type="button"
                            onClick={() => onRequestResume?.(deployment)}
                            className="inline-flex h-7 cursor-pointer items-center rounded border border-primary/50 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Resume
                          </button>
                        ) : null}
                        {showCancel ? (
                          <button
                            type="button"
                            onClick={() => onRequestCancel?.(deployment)}
                            className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2/60 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Cancel
                          </button>
                        ) : null}
                        <button
                          type="button"
                          aria-label={`Inspect deployment ${formatShortDeploymentId(deployment.deployment_id)}`}
                          title="Open deployment detail"
                          onClick={() =>
                            onSelectDeployment(deployment.deployment_id)
                          }
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ChevronRight
                            aria-hidden="true"
                            className={`size-4 transition-colors ${
                              isSelected
                                ? 'text-primary'
                                : 'text-muted-foreground group-hover:text-primary'
                            }`}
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
  );
}
