'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Plus, Rocket, X } from 'lucide-react';
import { useFleetConfigurationListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import {
  useCancelFleetDeploymentMutation,
  useResumeFleetDeploymentMutation,
} from '@/hooks/fleet/use-fleet-rollout-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetDeploymentSummary } from '@/types/fleet-rollout';
import { useFleetStore } from '../../hooks/useFleetStore';
import { formatShortDeploymentId } from '../../lib/fleet-deployment-utils';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { createFleetIdempotencyKey } from '../../lib/fleet-utils';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { DeploymentDetailPanel } from './deployment-detail-panel';
import { DeploymentFilters } from './deployment-filters';
import { DeploymentTable } from './deployment-table';
import { useDeploymentList } from './hooks/use-deployment-list';
import {
  NewDeploymentWizardModal,
  type WizardStep,
} from './new-deployment-wizard-modal';

interface WizardConfig {
  step: WizardStep;
  revisionId: string;
  agentIds: string[];
}

export default function DeploymentListView() {
  const router = useRouter();
  const { canReadFleet, canExecuteRollout } = useFleetPermissions();

  const selectedDeploymentId = useFleetStore((s) => s.selectedDeploymentId);
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);
  const selectedBulkAgentIds = useFleetStore((s) => s.selectedBulkAgentIds);
  const clearBulkAgentIds = useFleetStore((s) => s.clearBulkAgentIds);
  const selectedDeployRevisionId = useFleetStore(
    (s) => s.selectedDeployRevisionId
  );
  const setSelectedDeployRevisionId = useFleetStore(
    (s) => s.setSelectedDeployRevisionId
  );

  const [wizardConfig, setWizardConfig] = useState<WizardConfig | null>(() => {
    if (!canExecuteRollout) {
      return null;
    }
    const hasRevision = Boolean(selectedDeployRevisionId);
    const hasAgents = selectedBulkAgentIds.length > 0;
    if (!hasRevision && !hasAgents) {
      return null;
    }
    return {
      step: hasRevision ? 2 : 1,
      revisionId: selectedDeployRevisionId ?? '',
      agentIds: selectedBulkAgentIds,
    };
  });
  const [dedupNotice, setDedupNotice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    kind: 'resume' | 'cancel';
    deployment: FleetDeploymentSummary;
  } | null>(null);
  const actionIdempotencyRef = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const configsQuery = useFleetConfigurationListQuery(
    { limit: 100 },
    canReadFleet
  );
  const configNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const cfg of configsQuery.data?.data ?? []) {
      map.set(cfg.config_id, cfg.name);
    }
    return map;
  }, [configsQuery.data?.data]);

  const list = useDeploymentList(canReadFleet, configNameById);
  const resumeMutation = useResumeFleetDeploymentMutation();
  const cancelMutation = useCancelFleetDeploymentMutation();
  const hasQueuedHandoff =
    Boolean(selectedDeployRevisionId) || selectedBulkAgentIds.length > 0;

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

    const mutation = kind === 'resume' ? resumeMutation : cancelMutation;
    mutation.mutate(
      {
        deploymentId: deployment.deployment_id,
        idempotencyKey: actionIdempotencyRef.current.key,
      },
      {
        onSuccess: () => {
          actionIdempotencyRef.current = null;
          setPendingAction(null);
        },
      }
    );
  }

  const activeActionMutation =
    pendingAction?.kind === 'resume' ? resumeMutation : cancelMutation;
  const actionError = activeActionMutation.isError
    ? isApiError(activeActionMutation.error)
      ? activeActionMutation.error.message
      : `Failed to ${pendingAction?.kind ?? 'update'} deployment.`
    : undefined;

  function openNewWizard(overrides?: Partial<WizardConfig>) {
    setDedupNotice(null);
    const revisionId = overrides?.revisionId ?? selectedDeployRevisionId ?? '';
    const agentIds = overrides?.agentIds ?? selectedBulkAgentIds;
    const step: WizardStep = overrides?.step ?? (revisionId ? 2 : 1);
    setWizardConfig({ step, revisionId, agentIds });
  }

  function clearQueuedHandoff() {
    clearBulkAgentIds();
    setSelectedDeployRevisionId(null);
  }

  function handleCreated(summary: FleetDeploymentSummary) {
    clearQueuedHandoff();
    setWizardConfig(null);
    setSelectedDeploymentId(summary.deployment_id);
    if (summary.deduplicated) {
      setDedupNotice(
        `Idempotent replay matched existing deployment ${summary.deployment_id.slice(0, 8)}….`
      );
    }
  }

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Bulk Deployments
        </h1>

        {canExecuteRollout ? (
          <button
            type="button"
            onClick={() =>
              openNewWizard({ step: 1, revisionId: '', agentIds: [] })
            }
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>New Deployment</span>
          </button>
        ) : null}
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-hidden p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view Bulk Deployments.
          </p>
        ) : (
          <>
            <div className="shrink-0 space-y-3">
              <DeploymentFilters
                status={list.statusFilter}
                searchValue={list.searchValue}
                isExactLookup={list.isExactUuidLookup}
                onStatusChange={(next) => {
                  list.setStatusFilter(next);
                  list.pagination.reset();
                  setSelectedDeploymentId(null);
                }}
                onSearchChange={(val) => {
                  list.setSearchValue(val);
                  setSelectedDeploymentId(null);
                }}
              />

              {hasQueuedHandoff && !wizardConfig && canExecuteRollout ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/35 bg-primary/10 px-4 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-foreground">
                    {selectedDeployRevisionId ? (
                      <span>
                        Revision {selectedDeployRevisionId.slice(0, 8)}… queued
                      </span>
                    ) : null}
                    {selectedBulkAgentIds.length > 0 ? (
                      <span className="tabular-nums">
                        {selectedBulkAgentIds.length}{' '}
                        {selectedBulkAgentIds.length === 1 ? 'agent' : 'agents'}{' '}
                        queued
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={clearQueuedHandoff}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewWizard()}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Rocket className="size-3.5" aria-hidden="true" />
                      <span>Resume Wizard</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {dedupNotice ? (
                <div
                  role="status"
                  className="flex items-center justify-between gap-2 rounded-md border border-amber/35 bg-amber/10 px-3 py-2 text-xs text-amber"
                >
                  <span>{dedupNotice}</span>
                  <button
                    type="button"
                    onClick={() => setDedupNotice(null)}
                    aria-label="Dismiss notice"
                    className="inline-flex size-5 cursor-pointer items-center justify-center rounded hover:bg-amber/15"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-1 min-h-0 flex-col">
              <DeploymentTable
                deployments={list.visibleDeployments}
                configNameById={configNameById}
                selectedDeploymentId={selectedDeploymentId}
                isLoading={list.tableLoading}
                isError={list.tableError}
                error={list.tableErrorObj}
                isFetching={list.tableFetching}
                canExecuteRollout={canExecuteRollout}
                onRetry={list.retry}
                onSelectDeployment={(id) =>
                  setSelectedDeploymentId(
                    selectedDeploymentId === id ? null : id
                  )
                }
                onOpenRevision={(dep) => {
                  if (dep.config_id) {
                    router.push(
                      FLEET_ROUTES.configurationDetail(
                        dep.config_id,
                        dep.revision_id
                      )
                    );
                    return;
                  }
                  setSelectedRevisionId(dep.revision_id);
                  router.push(FLEET_ROUTES.configurations);
                }}
                onRequestResume={(dep) => openActionDialog('resume', dep)}
                onRequestCancel={(dep) => openActionDialog('cancel', dep)}
                onNewDeployment={() =>
                  openNewWizard({ step: 1, revisionId: '', agentIds: [] })
                }
              />
            </div>

            {!list.isExactUuidLookup ? (
              <div className="shrink-0">
                <FleetCursorPagination
                  pageIndex={list.pagination.pageIndex}
                  itemCount={list.visibleDeployments.length}
                  hasPrevious={list.pagination.hasPrevious}
                  nextCursor={list.pagination.nextCursor}
                  canQuery={canReadFleet}
                  itemLabel={{
                    singular: 'deployment',
                    plural: 'deployments',
                  }}
                  isLoading={list.tableLoading}
                  isFetching={list.pagination.isFetching}
                  isError={list.pagination.isError}
                  onPrevious={() => {
                    setSelectedDeploymentId(null);
                    list.pagination.goToPrevious();
                  }}
                  onNext={() => {
                    setSelectedDeploymentId(null);
                    list.pagination.goToNext(list.pagination.nextCursor);
                  }}
                />
              </div>
            ) : null}
          </>
        )}
      </div>

      {selectedDeploymentId && canReadFleet ? (
        <DeploymentDetailPanel
          key={selectedDeploymentId}
          deploymentId={selectedDeploymentId}
          hasExternalModalOpen={Boolean(wizardConfig)}
          onClose={() => setSelectedDeploymentId(null)}
          onRedeployFailed={(revisionId, failedAgentIds) =>
            openNewWizard({
              step: 3,
              revisionId,
              agentIds: failedAgentIds,
            })
          }
        />
      ) : null}

      {wizardConfig && canExecuteRollout ? (
        <NewDeploymentWizardModal
          initialStep={wizardConfig.step}
          initialRevisionId={wizardConfig.revisionId}
          initialAgentIds={wizardConfig.agentIds}
          onClose={() => setWizardConfig(null)}
          onCreated={handleCreated}
        />
      ) : null}

      {pendingAction ? (
        <FleetConfirmDialog
          title={
            pendingAction.kind === 'resume'
              ? 'Resume paused rollout?'
              : 'Cancel rollout?'
          }
          description={
            pendingAction.kind === 'resume'
              ? `Rollout ${formatShortDeploymentId(pendingAction.deployment.deployment_id)} will transition back to Rolling out and continue dispatching remaining queued waves.`
              : `Queued targets in rollout ${formatShortDeploymentId(pendingAction.deployment.deployment_id)} will be marked SKIPPED (DEPLOYMENT_CANCELLED). Already-dispatched targets keep their current assignment.`
          }
          confirmLabel={
            pendingAction.kind === 'resume'
              ? 'Resume Rollout'
              : 'Cancel Rollout'
          }
          tone={pendingAction.kind === 'resume' ? 'primary' : 'danger'}
          errorMessage={actionError}
          isPending={activeActionMutation.isPending}
          onCancel={closeActionDialog}
          onConfirm={confirmPendingAction}
        />
      ) : null}
    </div>
  );
}
