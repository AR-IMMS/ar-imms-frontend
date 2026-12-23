'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useInfiniteFleetAgentAuditListQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useRestartFleetAgentMutation } from '@/hooks/fleet/use-fleet-ops-mutations';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import { useFleetAgentAssignmentQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import { useAgentRevocationSync } from '../../hooks/useAgentRevocationSync';
import { buildAgentRollbackCandidates } from '../../lib/fleet-rollback-candidates';
import { FLEET_ASSIGNMENT_HISTORY_AUDIT_LIMIT } from '../../lib/fleet-ui-constants';
import {
  createFleetIdempotencyKey,
  extractOperationIdFromLocation,
} from '../../lib/fleet-utils';
import { useFleetStore } from '../../hooks/useFleetStore';
import type { MappedNodeInfo } from '../inventory/fleet-inventory-table';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { AgentConfigTab } from './agent-config-tab';
import { AgentDetailHeader } from './agent-detail-header';
import { AgentDetailModals } from './agent-detail-modals';
import { AgentDiagnosticsTab } from './agent-diagnostics-tab';
import { AgentOperationBanner } from './agent-operation-banner';
import { AgentOverviewTab } from './agent-overview-tab';

type DetailTab = 'overview' | 'config' | 'diagnostics';

interface AgentDetailPanelProps {
  agentId: string;
  nodeLookup: Map<string, MappedNodeInfo>;
  onClose: () => void;
}

export function AgentDetailPanel({
  agentId,
  nodeLookup,
  onClose,
}: AgentDetailPanelProps) {
  const headingId = useId();
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [rollbackModalOpen, setRollbackModalOpen] = useState(false);
  const [rollbackTargetRevisionId, setRollbackTargetRevisionId] = useState<
    string | undefined
  >();
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [unlinkModalOpen, setUnlinkModalOpen] = useState(false);
  const [reEnrollModalOpen, setReEnrollModalOpen] = useState(false);

  const { canManageEnrollment, canExecuteRollout, canExecuteFleetOps } =
    useFleetPermissions();
  const activeOperation = useFleetStore((s) => s.activeOperation);
  const setActiveOperation = useFleetStore((s) => s.setActiveOperation);

  const {
    agentQuery,
    runtimeQuery,
    agent,
    runtime,
    isAwaitingRevocationSync,
    syncTimedOut,
    markRevoked,
    retrySync,
  } = useAgentRevocationSync(agentId);
  const assignmentQuery = useFleetAgentAssignmentQuery(agentId, true, {
    pollWhileInProgress: true,
  });
  const restartMutation = useRestartFleetAgentMutation();

  const assignment = assignmentQuery.data?.data ?? null;
  const auditQuery = useInfiniteFleetAgentAuditListQuery(
    agentId,
    { limit: FLEET_ASSIGNMENT_HISTORY_AUDIT_LIMIT },
    Boolean(assignment)
  );
  const auditEvents = useMemo(
    () => auditQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [auditQuery.data?.pages]
  );
  const rollbackCandidates = useMemo(
    () => buildAgentRollbackCandidates(assignment, auditEvents),
    [assignment, auditEvents]
  );
  const hasOpenModal =
    assignModalOpen ||
    rollbackModalOpen ||
    previewModalOpen ||
    confirmRestartOpen ||
    upgradeModalOpen ||
    unlinkModalOpen ||
    reEnrollModalOpen;

  useEffect(() => {
    if (hasOpenModal || restartMutation.isPending) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasOpenModal, onClose, restartMutation.isPending]);

  function handleConfirmRestart() {
    restartMutation.mutate(
      { agentId, idempotencyKey: createFleetIdempotencyKey() },
      {
        onSuccess: (result) => {
          const operationId =
            result.data.operation_id ||
            extractOperationIdFromLocation(result.headers);
          if (operationId)
            setActiveOperation({ operationId, type: 'RESTART', agentId });
          setConfirmRestartOpen(false);
        },
      }
    );
  }

  function handleConfirmUpgrade(targetVersion: string) {
    restartMutation.mutate(
      {
        agentId,
        idempotencyKey: createFleetIdempotencyKey(),
        payload: { upgrade_binary: true, target_version: targetVersion },
      },
      {
        onSuccess: (result) => {
          const operationId =
            result.data.operation_id ||
            extractOperationIdFromLocation(result.headers);
          if (operationId)
            setActiveOperation({
              operationId,
              type: 'BINARY_UPGRADE',
              agentId,
              targetVersion,
            });
          setUpgradeModalOpen(false);
        },
      }
    );
  }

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
        <AgentDetailHeader
          headingId={headingId}
          agentId={agentId}
          agent={agent}
          hasAssignment={Boolean(assignment)}
          hasRollbackTarget={rollbackCandidates.length > 0}
          hasActiveAssociation={
            agent?.asset_association?.association_status === 'ACTIVE'
          }
          isRevocationSyncing={isAwaitingRevocationSync}
          canManageEnrollment={canManageEnrollment}
          canExecuteRollout={canExecuteRollout}
          canExecuteFleetOps={canExecuteFleetOps}
          onClose={onClose}
          onAssign={() => setAssignModalOpen(true)}
          onRollback={() => {
            setRollbackTargetRevisionId(undefined);
            setRollbackModalOpen(true);
          }}
          onRestart={() => {
            restartMutation.reset();
            setConfirmRestartOpen(true);
          }}
          onUpgradeBinary={() => {
            restartMutation.reset();
            setUpgradeModalOpen(true);
          }}
          onUnlink={() => setUnlinkModalOpen(true)}
          onReEnroll={() => setReEnrollModalOpen(true)}
        />

        {isAwaitingRevocationSync ? (
          <div
            role="status"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber/35 bg-amber/10 px-5 py-2 text-xs text-amber"
          >
            <span>
              {syncTimedOut
                ? 'Revocation is still propagating to Fleet Manager.'
                : 'Revocation syncing with Fleet Manager — waiting for trust status and OpAMP disconnect…'}
            </span>
            {syncTimedOut ? (
              <button
                type="button"
                onClick={retrySync}
                className="cursor-pointer rounded border border-amber/40 bg-surface-1 px-2 py-0.5 font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Refresh
              </button>
            ) : null}
          </div>
        ) : null}

        {activeOperation?.agentId === agentId ? (
          <AgentOperationBanner
            operation={activeOperation}
            onDismiss={() => setActiveOperation(null)}
          />
        ) : null}

        <div
          role="tablist"
          aria-label="Agent detail sections"
          className="flex shrink-0 border-b border-border bg-surface-1 px-5"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'config', label: 'Config & Preview' },
              { id: 'diagnostics', label: 'Diagnostics & Activity' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer border-b-2 px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="custom-scrollbar flex-1 min-h-0 overflow-y-auto p-4">
          {agentQuery.isError ? (
            <FleetErrorState
              error={agentQuery.error}
              onRetry={() => void agentQuery.refetch()}
              isRetrying={agentQuery.isFetching}
            />
          ) : agentQuery.isLoading || !agent ? (
            <FleetTableSkeleton rows={5} />
          ) : activeTab === 'overview' ? (
            <AgentOverviewTab
              agent={agent}
              nodeInfo={
                agent.node?.id ? nodeLookup.get(agent.node.id) : undefined
              }
              runtime={runtime}
              runtimeLoading={runtimeQuery.isLoading}
              runtimeError={runtimeQuery.isError}
            />
          ) : activeTab === 'config' ? (
            <AgentConfigTab
              agentId={agentId}
              assignment={assignment}
              assignmentLoading={assignmentQuery.isLoading}
              configuredEnvKeys={runtime?.configured_env_keys}
              canExecuteRollout={canExecuteRollout}
              canExecuteFleetOps={canExecuteFleetOps}
              onOpenAssign={() => setAssignModalOpen(true)}
              onRollbackToRevision={(revId) => {
                setRollbackTargetRevisionId(revId);
                setRollbackModalOpen(true);
              }}
              onOpenPreview={() => setPreviewModalOpen(true)}
            />
          ) : (
            <AgentDiagnosticsTab agentId={agentId} />
          )}
        </div>
      </aside>

      <AgentDetailModals
        agentId={agentId}
        agent={agent}
        runtime={runtime}
        assignment={assignment}
        nodeLookup={nodeLookup}
        rollbackCandidates={rollbackCandidates}
        assignModalOpen={assignModalOpen}
        rollbackModalOpen={rollbackModalOpen}
        rollbackTargetRevisionId={rollbackTargetRevisionId}
        previewModalOpen={previewModalOpen}
        confirmRestartOpen={confirmRestartOpen}
        upgradeModalOpen={upgradeModalOpen}
        unlinkModalOpen={unlinkModalOpen}
        reEnrollModalOpen={reEnrollModalOpen}
        restartPending={restartMutation.isPending}
        restartError={restartMutation.isError ? restartMutation.error : null}
        onCloseAssign={() => setAssignModalOpen(false)}
        onCloseRollback={() => {
          setRollbackTargetRevisionId(undefined);
          setRollbackModalOpen(false);
        }}
        onClosePreview={() => setPreviewModalOpen(false)}
        onCloseRestart={() => setConfirmRestartOpen(false)}
        onConfirmRestart={handleConfirmRestart}
        onCloseUpgrade={() => setUpgradeModalOpen(false)}
        onConfirmUpgrade={handleConfirmUpgrade}
        onCloseUnlink={() => setUnlinkModalOpen(false)}
        onRevoked={markRevoked}
        onCloseReEnroll={() => setReEnrollModalOpen(false)}
      />
    </>
  );
}
