'use client';

import { useState } from 'react';
import {
  Camera,
  FileCode2,
  GitBranch,
  GitCompareArrows,
  KeyRound,
} from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useReleaseFleetManualLockMutation } from '@/hooks/fleet/use-fleet-rollout-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAssignment } from '@/types/fleet-rollout';
import { injectYamlHeaderComment } from '../../lib/fleet-yaml-metadata';
import { FleetCodeViewer } from '../shared/fleet-code-viewer';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { FleetEnvVarsList } from '../shared/fleet-env-vars-list';
import { FleetTableSkeleton } from '../shared/fleet-state-views';
import { FleetAssignmentStateBadge } from '../shared/fleet-status-badge';
import { FleetYamlDiffViewer } from '../shared/fleet-yaml-diff-viewer';
import { AgentAssignmentGovernance } from './agent-assignment-governance';
import { AgentAssignmentHistory } from './agent-assignment-history';
import { AgentConvergenceStepper } from './agent-convergence-stepper';

interface AgentConfigTabProps {
  agentId: string;
  assignment: FleetAssignment | null;
  assignmentLoading: boolean;
  configuredEnvKeys?: readonly string[];
  canExecuteRollout: boolean;
  canExecuteFleetOps: boolean;
  onOpenAssign: () => void;
  onRollbackToRevision: (_targetRevisionId?: string) => void;
  onOpenPreview: () => void;
}

export function AgentConfigTab({
  agentId,
  assignment,
  assignmentLoading,
  configuredEnvKeys,
  canExecuteRollout,
  canExecuteFleetOps,
  onOpenAssign,
  onRollbackToRevision,
  onOpenPreview,
}: AgentConfigTabProps) {
  const [confirmReleaseOpen, setConfirmReleaseOpen] = useState(false);
  const [diffRevisionPair, setDiffRevisionPair] = useState<string | null>(null);

  const desiredRevisionQuery = useFleetRevisionQuery(
    assignment?.desired_revision_id ?? '',
    Boolean(assignment?.desired_revision_id)
  );

  const activePairKey = assignment
    ? `${assignment.desired_revision_id}:${assignment.previous_revision_id ?? ''}`
    : null;
  const diffActive =
    Boolean(assignment?.previous_revision_id) &&
    diffRevisionPair !== null &&
    diffRevisionPair === activePairKey;

  const previousRevisionQuery = useFleetRevisionQuery(
    assignment?.previous_revision_id ?? '',
    diffActive
  );
  const releaseLockMutation = useReleaseFleetManualLockMutation();

  if (assignmentLoading) {
    return <FleetTableSkeleton rows={4} />;
  }

  if (!assignment) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-6 text-center">
        <FileCode2
          className="mx-auto size-6 text-muted-foreground"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">
            No Configuration Assigned
          </h3>
          <p className="text-xs text-muted-foreground">
            Assign a validated OTel Collector revision to push remote config to
            this agent.
          </p>
        </div>
        {canExecuteRollout ? (
          <button
            type="button"
            onClick={onOpenAssign}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Assign Revision
          </button>
        ) : null}
      </div>
    );
  }

  const desiredRevision = desiredRevisionQuery.data?.data;
  const referencedEnvVars = desiredRevision?.referenced_env_vars ?? [];

  function handleConfirmReleaseLock() {
    releaseLockMutation.mutate(agentId, {
      onSuccess: () => setConfirmReleaseOpen(false),
    });
  }

  function handleToggleDiff() {
    if (!activePairKey) {
      return;
    }
    setDiffRevisionPair((prev) =>
      prev === activePairKey ? null : activePairKey
    );
  }

  const convergenceRightSlot = (
    <div className="flex flex-wrap items-center gap-1.5">
      <FleetAssignmentStateBadge state={assignment.state} />
    </div>
  );

  const yamlRightSlot = (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* {desiredRevision?.source ? (
        <span className="rounded border border-border bg-surface-1 px-2 py-0.5 font-mono text-xs text-muted-foreground">
          {desiredRevision.source}
        </span>
      ) : null} */}
      {assignment.previous_revision_id ? (
        <button
          type="button"
          aria-pressed={diffActive}
          onClick={handleToggleDiff}
          className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            diffActive
              ? 'border-primary/50 bg-primary/10 text-primary'
              : 'border-border bg-surface-1 text-foreground hover:border-primary/50 hover:bg-surface-2'
          }`}
        >
          <GitCompareArrows className="size-3.5" aria-hidden="true" />
          <span>Diff vs Previous</span>
        </button>
      ) : null}
      {canExecuteFleetOps ? (
        <button
          type="button"
          onClick={onOpenPreview}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Camera className="size-3.5 text-primary" aria-hidden="true" />
          <span>Live Preview</span>
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      <DetailSection
        title="Convergence State"
        icon={<GitBranch className="size-3.5 text-primary" strokeWidth={1.8} />}
        rightSlot={convergenceRightSlot}
      >
        <AgentConvergenceStepper assignment={assignment} />
      </DetailSection>

      <AgentAssignmentGovernance
        assignment={assignment}
        canExecuteRollout={canExecuteRollout}
        onRequestReleaseLock={() => {
          releaseLockMutation.reset();
          setConfirmReleaseOpen(true);
        }}
      />

      {referencedEnvVars.length > 0 ? (
        <DetailSection
          title="Referenced Environment Variables"
          count={referencedEnvVars.length}
          icon={<KeyRound className="size-3.5 text-amber" strokeWidth={1.8} />}
        >
          <FleetEnvVarsList
            envVars={referencedEnvVars}
            configuredKeys={configuredEnvKeys}
          />
        </DetailSection>
      ) : null}

      <DetailSection
        title="Assigned Revision YAML"
        icon={<FileCode2 className="size-3.5 text-primary" strokeWidth={1.8} />}
        rightSlot={yamlRightSlot}
      >
        {desiredRevisionQuery.isLoading ||
        (diffActive && previousRevisionQuery.isLoading) ? (
          <div className="px-3.5 py-6 text-xs text-muted-foreground">
            {diffActive ? 'Loading revision diff…' : 'Loading revision YAML…'}
          </div>
        ) : diffActive && assignment.previous_revision_id ? (
          <FleetYamlDiffViewer
            embedded
            previousYaml={previousRevisionQuery.data?.data.raw_yaml ?? ''}
            currentYaml={desiredRevision?.raw_yaml ?? ''}
            previousRevisionId={assignment.previous_revision_id}
            currentRevisionId={assignment.desired_revision_id}
            maxHeightClass="min-h-[280px] max-h-[60vh]"
          />
        ) : (
          <FleetCodeViewer
            embedded
            title="Read-only"
            downloadFilename={`revision-${assignment.desired_revision_id.slice(0, 8)}.yaml`}
            content={desiredRevision?.raw_yaml ?? ''}
            downloadContent={
              desiredRevision?.raw_yaml
                ? injectYamlHeaderComment(desiredRevision.raw_yaml, {
                    mode: 'export',
                    revisionId: desiredRevision.revision_id,
                    sha256: desiredRevision.sha256,
                    source: desiredRevision.source,
                    status: desiredRevision.status,
                    description: desiredRevision.description,
                  })
                : undefined
            }
            maxHeightClass="min-h-[280px] max-h-[60vh]"
          />
        )}
      </DetailSection>

      <AgentAssignmentHistory
        agentId={agentId}
        assignment={assignment}
        canExecuteRollout={canExecuteRollout}
        onRollbackToRevision={(revisionId) => onRollbackToRevision(revisionId)}
      />

      {confirmReleaseOpen ? (
        <FleetConfirmDialog
          title="Release Manual Ownership Lock"
          description="Releasing the MANUAL lock allows matching Fleet Policies to automatically reconcile this agent on the next pass."
          confirmLabel="Release Lock"
          tone="amber"
          isPending={releaseLockMutation.isPending}
          errorMessage={
            releaseLockMutation.isError
              ? isApiError(releaseLockMutation.error)
                ? releaseLockMutation.error.message
                : 'Failed to release manual lock.'
              : undefined
          }
          onCancel={() => setConfirmReleaseOpen(false)}
          onConfirm={handleConfirmReleaseLock}
        />
      ) : null}
    </div>
  );
}
