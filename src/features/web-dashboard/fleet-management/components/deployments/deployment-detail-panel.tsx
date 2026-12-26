'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, RefreshCw, Rocket, RotateCcw, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import {
  useCancelFleetDeploymentMutation,
  useResumeFleetDeploymentMutation,
  useRollbackFleetDeploymentTargetMutation,
} from '@/hooks/fleet/use-fleet-rollout-mutations';
import {
  useFleetDeploymentQuery,
  useFleetDeploymentTargetsQuery,
} from '@/hooks/fleet/use-fleet-rollout-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetDeploymentTarget } from '@/types/fleet-rollout';
import { useFleetAgentLookup } from '../../hooks/useFleetAgentLookup';
import { useFleetStore } from '../../hooks/useFleetStore';
import {
  canCancelDeployment,
  canResumeDeployment,
  extractDeploymentCounts,
  formatShortDeploymentId,
  isDeploymentInProgress,
} from '../../lib/fleet-deployment-utils';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { FleetDeploymentStatusBadge } from '../shared/fleet-status-badge';
import { DeploymentMetadataSection } from './deployment-metadata-section';
import { DeploymentProgressSection } from './deployment-progress-section';
import { DeploymentTargetsSection } from './deployment-targets-section';

interface DeploymentDetailPanelProps {
  deploymentId: string;
  hasExternalModalOpen?: boolean;
  onClose: () => void;
  onRedeployFailed: (_revisionId: string, _failedAgentIds: string[]) => void;
}

export function DeploymentDetailPanel({
  deploymentId,
  hasExternalModalOpen = false,
  onClose,
  onRedeployFailed,
}: DeploymentDetailPanelProps) {
  const router = useRouter();
  const headingId = useId();
  const { canExecuteRollout } = useFleetPermissions();
  const setSelectedAgentId = useFleetStore((s) => s.setSelectedAgentId);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);

  const [rollbackTarget, setRollbackTarget] =
    useState<FleetDeploymentTarget | null>(null);
  const [lifecycleAction, setLifecycleAction] = useState<
    'resume' | 'cancel' | null
  >(null);
  const rollbackIdempotencyRef = useRef<{
    signature: string;
    key: string;
  } | null>(null);
  const lifecycleIdempotencyRef = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const deploymentQuery = useFleetDeploymentQuery(deploymentId, true, {
    pollWhileInProgress: true,
  });
  const deployment = deploymentQuery.data?.data;
  const targetsQuery = useFleetDeploymentTargetsQuery(
    deploymentId,
    { limit: 50 },
    true,
    {
      pollWhileInProgress: true,
      deploymentStatus: deployment?.status,
    }
  );
  const rollbackMutation = useRollbackFleetDeploymentTargetMutation();
  const resumeMutation = useResumeFleetDeploymentMutation();
  const cancelMutation = useCancelFleetDeploymentMutation();

  const targets = useMemo(
    () => targetsQuery.data?.data ?? deployment?.targets ?? [],
    [deployment?.targets, targetsQuery.data?.data]
  );
  const targetAgentIds = useMemo(
    () => targets.map((target) => target.agent_id),
    [targets]
  );
  const agentLookup = useFleetAgentLookup(targetAgentIds, true);
  const inProgress = isDeploymentInProgress(deployment?.status);

  useEffect(() => {
    if (rollbackTarget || lifecycleAction || hasExternalModalOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasExternalModalOpen, lifecycleAction, onClose, rollbackTarget]);

  const counts = useMemo(
    () =>
      extractDeploymentCounts(
        deployment?.summary,
        targets.length > 0 ? targets.length : undefined,
        targets
      ),
    [deployment?.summary, targets]
  );

  const failedAgentIds = useMemo(
    () =>
      targets
        .filter((target) => target.assignment_state === 'ERROR')
        .map((target) => target.agent_id),
    [targets]
  );

  function handleConfirmRollback() {
    if (!rollbackTarget) {
      return;
    }
    const signature = `${deploymentId}:${rollbackTarget.agent_id}:${rollbackTarget.previous_revision_id ?? ''}`;
    if (
      !rollbackIdempotencyRef.current ||
      rollbackIdempotencyRef.current.signature !== signature
    ) {
      rollbackIdempotencyRef.current = {
        signature,
        key: createFleetIdempotencyKey(),
      };
    }

    rollbackMutation.mutate(
      {
        deploymentId,
        agentId: rollbackTarget.agent_id,
        idempotencyKey: rollbackIdempotencyRef.current.key,
      },
      {
        onSuccess: () => {
          rollbackIdempotencyRef.current = null;
          setRollbackTarget(null);
        },
      }
    );
  }

  const rollbackError = rollbackMutation.isError
    ? isApiError(rollbackMutation.error)
      ? rollbackMutation.error.message
      : 'Target rollback failed.'
    : undefined;

  function handleConfirmLifecycleAction() {
    if (!lifecycleAction) {
      return;
    }
    const signature = `${lifecycleAction}:${deploymentId}`;
    if (
      !lifecycleIdempotencyRef.current ||
      lifecycleIdempotencyRef.current.signature !== signature
    ) {
      lifecycleIdempotencyRef.current = {
        signature,
        key: createFleetIdempotencyKey(),
      };
    }

    const mutation =
      lifecycleAction === 'resume' ? resumeMutation : cancelMutation;
    mutation.mutate(
      {
        deploymentId,
        idempotencyKey: lifecycleIdempotencyRef.current.key,
      },
      {
        onSuccess: () => {
          lifecycleIdempotencyRef.current = null;
          setLifecycleAction(null);
        },
      }
    );
  }

  const activeLifecycleMutation =
    lifecycleAction === 'resume' ? resumeMutation : cancelMutation;
  const lifecycleError = activeLifecycleMutation.isError
    ? isApiError(activeLifecycleMutation.error)
      ? activeLifecycleMutation.error.message
      : `Failed to ${lifecycleAction ?? 'update'} deployment.`
    : undefined;

  const shortDeploymentId = formatShortDeploymentId(deploymentId);
  const canResume =
    canExecuteRollout && canResumeDeployment(deployment?.status);
  const canCancel =
    canExecuteRollout && canCancelDeployment(deployment?.status);

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/45 light:bg-slate-900/25"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-border bg-background shadow-xl md:w-[45vw] md:min-w-[460px] md:max-w-[780px]"
      >
        <header className="shrink-0 space-y-3 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-primary">
                  <Rocket className="size-3" aria-hidden="true" />
                  Deployment
                </span>
                {deployment ? (
                  <FleetDeploymentStatusBadge status={deployment.status} />
                ) : null}
                {deployment?.force_override ? (
                  <span className="rounded border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-xs font-medium text-amber">
                    Force Override
                  </span>
                ) : null}
                {inProgress ? (
                  <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary">
                    <Activity
                      className="size-3 animate-pulse"
                      aria-hidden="true"
                    />
                    Polling live
                  </span>
                ) : null}
              </div>

              <h2
                id={headingId}
                className="truncate font-mono text-base font-semibold text-foreground"
              >
                Deployment {shortDeploymentId}
              </h2>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">ID</span>
                <CopyableUserId value={deploymentId} />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="Refresh deployment"
                title="Refresh deployment"
                onClick={() => {
                  void deploymentQuery.refetch();
                  void targetsQuery.refetch();
                }}
                disabled={deploymentQuery.isFetching || targetsQuery.isFetching}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-3.5 ${deploymentQuery.isFetching || targetsQuery.isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close deployment detail panel"
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>

          {deployment ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {canResume ? (
                  <button
                    type="button"
                    onClick={() => {
                      resumeMutation.reset();
                      cancelMutation.reset();
                      lifecycleIdempotencyRef.current = null;
                      setLifecycleAction('resume');
                    }}
                    className="inline-flex h-8 cursor-pointer items-center rounded-md border border-primary/50 bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Resume Rollout
                  </button>
                ) : null}
                {canCancel ? (
                  <button
                    type="button"
                    onClick={() => {
                      resumeMutation.reset();
                      cancelMutation.reset();
                      lifecycleIdempotencyRef.current = null;
                      setLifecycleAction('cancel');
                    }}
                    className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Cancel Rollout
                  </button>
                ) : null}
                {canExecuteRollout && failedAgentIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRedeployFailed(deployment.revision_id, failedAgentIds)
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Re-deploy Failed ({failedAgentIds.length})</span>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </header>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {deploymentQuery.isError ? (
            <FleetErrorState
              error={deploymentQuery.error}
              onRetry={() => void deploymentQuery.refetch()}
              isRetrying={deploymentQuery.isFetching}
            />
          ) : !deployment ? (
            <FleetTableSkeleton rows={5} />
          ) : (
            <>
              <DeploymentProgressSection counts={counts} />

              <DeploymentMetadataSection
                deployment={deployment}
                onOpenRevision={(revId) => {
                  onClose();
                  if (deployment.config_id) {
                    router.push(
                      FLEET_ROUTES.configurationDetail(
                        deployment.config_id,
                        revId
                      )
                    );
                    return;
                  }
                  setSelectedRevisionId(revId);
                  router.push(FLEET_ROUTES.configurations);
                }}
              />

              <DeploymentTargetsSection
                targets={targets}
                agentLookup={agentLookup}
                canExecuteRollout={canExecuteRollout}
                onInspectAgent={(targetAgentId) => {
                  onClose();
                  setSelectedAgentId(targetAgentId);
                  router.push(FLEET_ROUTES.inventory);
                }}
                onRequestRollback={(target) => {
                  rollbackMutation.reset();
                  rollbackIdempotencyRef.current = null;
                  setRollbackTarget(target);
                }}
              />
            </>
          )}
        </div>
      </aside>

      {rollbackTarget ? (
        <FleetConfirmDialog
          title="Roll Back Target Agent?"
          description={`Rolls back agent ${rollbackTarget.agent_id} to previous revision ${rollbackTarget.previous_revision_id ?? 'unknown'}. Other targets in this deployment remain unchanged.`}
          confirmLabel="Confirm Rollback"
          tone="amber"
          errorMessage={rollbackError}
          isPending={rollbackMutation.isPending}
          onCancel={() => {
            rollbackMutation.reset();
            rollbackIdempotencyRef.current = null;
            setRollbackTarget(null);
          }}
          onConfirm={handleConfirmRollback}
        />
      ) : null}
      {lifecycleAction ? (
        <FleetConfirmDialog
          title={
            lifecycleAction === 'resume'
              ? 'Resume paused rollout?'
              : 'Cancel rollout?'
          }
          description={
            lifecycleAction === 'resume'
              ? `Rollout ${shortDeploymentId} will transition back to Rolling out and continue dispatching remaining queued waves.`
              : `Queued targets in rollout ${shortDeploymentId} will be marked SKIPPED (DEPLOYMENT_CANCELLED). Already-dispatched targets keep their current assignment.`
          }
          confirmLabel={
            lifecycleAction === 'resume' ? 'Resume Rollout' : 'Cancel Rollout'
          }
          tone={lifecycleAction === 'resume' ? 'primary' : 'danger'}
          errorMessage={lifecycleError}
          isPending={activeLifecycleMutation.isPending}
          onCancel={() => {
            resumeMutation.reset();
            cancelMutation.reset();
            lifecycleIdempotencyRef.current = null;
            setLifecycleAction(null);
          }}
          onConfirm={handleConfirmLifecycleAction}
        />
      ) : null}
    </>
  );
}
