'use client';

import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgent, FleetAgentRuntime } from '@/types/fleet-inventory';
import type { FleetAssignment } from '@/types/fleet-rollout';
import type { FleetRollbackCandidate } from '../../lib/fleet-rollback-candidates';
import type { MappedNodeInfo } from '../inventory/fleet-inventory-table';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { AgentAssignModal } from './agent-assign-modal';
import { AgentRollbackModal } from './agent-rollback-modal';
import { AgentUnlinkModal } from './agent-unlink-modal';
import { AgentUpgradeModal } from './agent-upgrade-modal';
import { LivePreviewModal } from './live-preview-modal';

interface AgentDetailModalsProps {
  agentId: string;
  agent?: FleetAgent;
  runtime?: FleetAgentRuntime;
  assignment: FleetAssignment | null;
  nodeLookup: Map<string, MappedNodeInfo>;
  rollbackCandidates: readonly FleetRollbackCandidate[];
  assignModalOpen: boolean;
  rollbackModalOpen: boolean;
  rollbackTargetRevisionId?: string;
  previewModalOpen: boolean;
  confirmRestartOpen: boolean;
  upgradeModalOpen: boolean;
  unlinkModalOpen: boolean;
  restartPending: boolean;
  restartError: unknown;
  onCloseAssign: () => void;
  onCloseRollback: () => void;
  onClosePreview: () => void;
  onCloseRestart: () => void;
  onConfirmRestart: () => void;
  onCloseUpgrade: () => void;
  onConfirmUpgrade: (_targetVersion: string) => void;
  onCloseUnlink: () => void;
}

export function AgentDetailModals({
  agentId,
  agent,
  runtime,
  assignment,
  nodeLookup,
  rollbackCandidates,
  assignModalOpen,
  rollbackModalOpen,
  rollbackTargetRevisionId,
  previewModalOpen,
  confirmRestartOpen,
  upgradeModalOpen,
  unlinkModalOpen,
  restartPending,
  restartError,
  onCloseAssign,
  onCloseRollback,
  onClosePreview,
  onCloseRestart,
  onConfirmRestart,
  onCloseUpgrade,
  onConfirmUpgrade,
  onCloseUnlink,
}: AgentDetailModalsProps) {
  return (
    <>
      {assignModalOpen ? (
        <AgentAssignModal
          agentId={agentId}
          currentRevisionId={assignment?.desired_revision_id}
          onClose={onCloseAssign}
        />
      ) : null}

      {rollbackModalOpen ? (
        <AgentRollbackModal
          agentId={agentId}
          currentRevisionId={assignment?.desired_revision_id}
          candidates={rollbackCandidates}
          initialTargetRevisionId={rollbackTargetRevisionId}
          onClose={onCloseRollback}
        />
      ) : null}

      {previewModalOpen ? (
        <LivePreviewModal agentId={agentId} onClose={onClosePreview} />
      ) : null}

      {confirmRestartOpen ? (
        <FleetConfirmDialog
          title="Restart Collector via OpAMP"
          description="Sends a native Supervisor restart command to the OTel Collector on this agent. Telemetry collection will pause briefly during restart."
          confirmLabel="Confirm Restart"
          tone="amber"
          isPending={restartPending}
          errorMessage={
            restartError
              ? isApiError(restartError)
                ? restartError.message
                : 'Failed to issue Collector restart.'
              : undefined
          }
          onCancel={onCloseRestart}
          onConfirm={onConfirmRestart}
        />
      ) : null}

      {upgradeModalOpen ? (
        <AgentUpgradeModal
          agentId={agentId}
          runtime={runtime}
          isPending={restartPending}
          error={restartError}
          onCancel={onCloseUpgrade}
          onConfirm={onConfirmUpgrade}
        />
      ) : null}

      {unlinkModalOpen && agent ? (
        <AgentUnlinkModal
          agent={agent}
          nodeName={
            agent.node?.id
              ? (agent.node.name ?? nodeLookup.get(agent.node.id)?.name)
              : undefined
          }
          onClose={onCloseUnlink}
        />
      ) : null}
    </>
  );
}
