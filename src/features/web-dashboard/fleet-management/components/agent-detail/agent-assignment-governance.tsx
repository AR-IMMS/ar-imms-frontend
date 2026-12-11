'use client';

import { LockOpen, Shield } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAssignment } from '@/types/fleet-rollout';
import {
  FLEET_MANAGED_BY_LABEL,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';

interface AgentAssignmentGovernanceProps {
  assignment: FleetAssignment;
  canExecuteRollout: boolean;
  onRequestReleaseLock: () => void;
}

export function AgentAssignmentGovernance({
  assignment,
  canExecuteRollout,
  onRequestReleaseLock,
}: AgentAssignmentGovernanceProps) {
  const isManual = assignment.managed_by === 'MANUAL';

  const headerRight = (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold ${
          isManual
            ? 'border-amber/40 bg-amber/10 text-amber'
            : 'border-border bg-surface-1 text-foreground'
        }`}
      >
        {FLEET_MANAGED_BY_LABEL[assignment.managed_by]}
      </span>
      {isManual && canExecuteRollout ? (
        <button
          type="button"
          onClick={onRequestReleaseLock}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-amber/40 bg-amber/10 px-2 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LockOpen className="size-3.5" aria-hidden="true" />
          <span>Release Lock</span>
        </button>
      ) : null}
    </div>
  );

  return (
    <DetailSection
      title="Assignment & Governance"
      icon={<Shield className="size-3.5 text-primary" strokeWidth={1.8} />}
      rightSlot={headerRight}
    >
      {isManual ? (
        <p className="border-b border-amber/30 bg-amber/10 px-3.5 py-2 text-xs text-amber">
          Manual ownership lock pauses automated policy reconciliation.
        </p>
      ) : null}

      <dl className="divide-y divide-border text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Desired Revision</dt>
          <dd>
            <CopyableUserId value={assignment.desired_revision_id} />
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Previous Revision</dt>
          <dd>
            {assignment.previous_revision_id ? (
              <CopyableUserId value={assignment.previous_revision_id} />
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Owner ID</dt>
          <dd>
            {assignment.owner_id ? (
              <CopyableUserId value={assignment.owner_id} />
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Enrollment ID</dt>
          <dd>
            {assignment.enrollment_id ? (
              <CopyableUserId value={assignment.enrollment_id} />
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Updated By</dt>
          <dd className="min-w-0">
            <FleetActorIdentity actorId={assignment.updated_by} />
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Updated At</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatFleetTimestamp(assignment.updated_at)}
          </dd>
        </div>
      </dl>
    </DetailSection>
  );
}
