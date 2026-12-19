'use client';

import { ArrowUpRight, ChevronRight, Rocket } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetDeploymentSummary } from '@/types/fleet-rollout';
import { extractDeploymentCounts } from '../../lib/fleet-deployment-utils';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetDeploymentStatusBadge } from '../shared/fleet-status-badge';
import { DeploymentProgressBar } from './deployment-progress-bar';

interface DeploymentTableProps {
  deployments: FleetDeploymentSummary[];
  selectedDeploymentId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canExecuteRollout: boolean;
  onRetry: () => void;
  onSelectDeployment: (_deploymentId: string) => void;
  onOpenRevision: (_revisionId: string) => void;
  onNewDeployment: () => void;
}

export function DeploymentTable({
  deployments,
  selectedDeploymentId,
  isLoading,
  isError,
  error,
  isFetching,
  canExecuteRollout,
  onRetry,
  onSelectDeployment,
  onOpenRevision,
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
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-2.5">
                  Deployment
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Revision
                </th>
                <th scope="col" className="w-56 px-3 py-2.5">
                  Rollout Progress
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Status
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Created By
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Created At
                </th>
                <th scope="col" className="w-9 px-4 py-2.5 text-right">
                  <span className="sr-only">Inspect deployment</span>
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

                return (
                  <tr
                    key={deployment.deployment_id}
                    onClick={() => onSelectDeployment(deployment.deployment_id)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2'
                    }`}
                  >
                    <td className="px-4 py-2.5 align-top">
                      <div className="space-y-1">
                        <CopyableUserId
                          value={deployment.deployment_id}
                          size="xs"
                        />
                        <div className="flex flex-wrap items-center gap-1.5">
                          {deployment.strategy &&
                          deployment.strategy !== 'immediate' ? (
                            <span className="inline-flex items-center rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-primary">
                              {deployment.strategy}
                              {typeof deployment.total_waves === 'number' &&
                              deployment.total_waves > 0
                                ? ` · W${deployment.current_wave ?? 0}/${deployment.total_waves}`
                                : ''}
                            </span>
                          ) : null}
                          {deployment.force_override ? (
                            <span className="inline-flex items-center rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-xs font-medium text-amber">
                              Force Override
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td
                      className="px-3 py-2.5 align-top"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1">
                          <CopyableUserId
                            value={deployment.revision_id}
                            size="xs"
                          />
                          <button
                            type="button"
                            title="Open revision in Configuration Library"
                            aria-label={`Open revision ${deployment.revision_id}`}
                            onClick={() =>
                              onOpenRevision(deployment.revision_id)
                            }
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
                          <div className="font-mono tabular-nums text-muted-foreground">
                            SHA {deployment.revision_hash.slice(0, 12)}
                          </div>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <div className="space-y-1.5">
                        <DeploymentProgressBar counts={counts} compact />
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                          <span className="text-foreground">
                            {counts.converged}/{counts.total} converged
                          </span>
                          <span className="flex items-center gap-2">
                            {counts.error > 0 ? (
                              <span className="text-critical">
                                {counts.error} error
                              </span>
                            ) : null}
                            {counts.skipped > 0 ? (
                              <span className="text-amber">
                                {counts.skipped} skipped
                              </span>
                            ) : null}
                            {counts.queued > 0 ? (
                              <span>{counts.queued} queued</span>
                            ) : null}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <FleetDeploymentStatusBadge status={deployment.status} />
                    </td>

                    <td className="px-3 py-2.5 align-top">
                      <FleetActorIdentity
                        actorId={deployment.created_by}
                        layout="stacked"
                      />
                    </td>

                    <td className="px-3 py-2.5 align-middle whitespace-nowrap font-mono tabular-nums text-foreground">
                      {formatFleetTimestamp(deployment.created_at)}
                    </td>

                    <td className="px-4 py-2.5 align-middle text-right">
                      <ChevronRight
                        aria-hidden="true"
                        className={`ml-auto size-4 transition-colors ${
                          isSelected
                            ? 'text-primary'
                            : 'text-muted-foreground group-hover:text-primary'
                        }`}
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
  );
}
