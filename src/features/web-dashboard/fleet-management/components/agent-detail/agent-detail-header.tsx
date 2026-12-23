'use client';

import {
  ArrowUpCircle,
  FileCode2,
  RotateCcw,
  RotateCw,
  Server,
  Unlink,
  UserPlus,
  X,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetAgent } from '@/types/fleet-inventory';

interface AgentDetailHeaderProps {
  headingId: string;
  agentId: string;
  agent?: FleetAgent;
  hasAssignment: boolean;
  hasRollbackTarget: boolean;
  hasActiveAssociation: boolean;
  isRevocationSyncing: boolean;
  canManageEnrollment: boolean;
  canExecuteRollout: boolean;
  canExecuteFleetOps: boolean;
  onClose: () => void;
  onAssign: () => void;
  onRollback: () => void;
  onRestart: () => void;
  onUpgradeBinary: () => void;
  onUnlink: () => void;
  onReEnroll: () => void;
}

export function AgentDetailHeader({
  headingId,
  agentId,
  agent,
  hasAssignment,
  hasRollbackTarget,
  hasActiveAssociation,
  isRevocationSyncing,
  canManageEnrollment,
  canExecuteRollout,
  canExecuteFleetOps,
  onClose,
  onAssign,
  onRollback,
  onRestart,
  onUpgradeBinary,
  onUnlink,
  onReEnroll,
}: AgentDetailHeaderProps) {
  return (
    <header className="shrink-0 space-y-3 border-b border-border bg-surface-1 px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-primary">
            <Server className="size-3" aria-hidden="true" />
            Agent
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={headingId}
              className="truncate font-mono text-base font-semibold text-foreground"
            >
              {agent?.node?.name || `Agent ${agentId.slice(0, 8)}`}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">ID</span>
            <CopyableUserId value={agentId} />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close agent detail panel"
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      {agent ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {canExecuteRollout ? (
              <button
                type="button"
                onClick={onAssign}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <FileCode2 className="size-3.5" aria-hidden="true" />
                <span>Assign Revision</span>
              </button>
            ) : null}

            {canManageEnrollment &&
            (agent.trust_status === 'REVOKED' || isRevocationSyncing) ? (
              <button
                type="button"
                disabled={agent.trust_status !== 'REVOKED'}
                title={
                  agent.trust_status !== 'REVOKED'
                    ? 'Waiting for Fleet Manager to finish revoking credentials and disconnecting OpAMP'
                    : undefined
                }
                onClick={onReEnroll}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-primary/10"
              >
                <UserPlus className="size-3.5" aria-hidden="true" />
                <span>
                  {agent.trust_status !== 'REVOKED'
                    ? 'Syncing revoke…'
                    : 'Re-enroll'}
                </span>
              </button>
            ) : null}

            {canExecuteRollout && hasAssignment ? (
              <button
                type="button"
                disabled={!hasRollbackTarget}
                title={
                  hasRollbackTarget
                    ? 'Rollback to a previous revision'
                    : 'No previous revision available to roll back to'
                }
                onClick={onRollback}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-amber/50 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-border disabled:hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Rollback</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canExecuteFleetOps && agent.trust_status !== 'REVOKED' ? (
              <>
                <button
                  type="button"
                  onClick={onUpgradeBinary}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpCircle className="size-3.5" aria-hidden="true" />
                  <span>Upgrade Binary</span>
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-amber/40 bg-amber/10 px-3 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCw className="size-3.5" aria-hidden="true" />
                  <span>Remote Restart</span>
                </button>
              </>
            ) : null}

            {canExecuteFleetOps && hasActiveAssociation ? (
              <button
                type="button"
                onClick={onUnlink}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-critical/40 bg-critical/10 px-3 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Unlink className="size-3.5" aria-hidden="true" />
                <span>Revoke Agent</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
