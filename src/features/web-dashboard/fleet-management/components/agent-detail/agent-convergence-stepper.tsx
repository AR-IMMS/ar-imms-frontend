'use client';

import { AlertTriangle, Check, CheckCircle2, Clock } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type { FleetAssignment } from '@/types/fleet-rollout';
import { FLEET_ASSIGNMENT_STATE_LABEL } from '../../lib/fleet-constants';
import {
  FLEET_CONVERGENCE_STEPS,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { isFleetAssignmentConverged } from '../../lib/fleet-utils';

export function AgentConvergenceStepper({
  assignment,
}: {
  assignment: FleetAssignment;
}) {
  const activeIndex = FLEET_CONVERGENCE_STEPS.indexOf(assignment.state);
  const converged = isFleetAssignmentConverged(assignment);
  const isErrorState =
    assignment.state === 'FAILED' ||
    assignment.state === 'CONFLICT' ||
    assignment.state === 'DRIFT_RECONCILE_HALTED';
  const driftFailures = assignment.drift_failures ?? 0;

  return (
    <div>
      <div className="space-y-3 p-3.5">
        <ol
          aria-label="Assignment convergence steps"
          className="grid grid-cols-5 gap-1.5"
        >
          {FLEET_CONVERGENCE_STEPS.map((step, index) => {
            const isReached = activeIndex >= index && !isErrorState;
            const isCurrent = activeIndex === index && !isErrorState;

            return (
              <li
                key={step}
                className={`rounded-md border px-2 py-2 text-center text-xs transition-colors ${
                  isCurrent
                    ? 'border-primary/50 bg-primary/10 font-semibold text-primary'
                    : isReached
                      ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                      : 'border-border bg-background text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-center gap-1 truncate font-mono">
                  {isReached && !isCurrent ? (
                    <Check className="size-3 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span className="truncate">
                    {FLEET_ASSIGNMENT_STATE_LABEL[step]}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>

        {assignment.last_error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-critical/40 bg-critical/10 p-3 text-xs text-critical"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{assignment.last_error}</p>
          </div>
        ) : null}
      </div>

      <dl className="divide-y divide-border border-t border-border text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Desired Hash</dt>
          <dd>
            <CopyableUserId value={assignment.desired_hash} />
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Reported Hash</dt>
          <dd>
            {assignment.reported_hash ? (
              <CopyableUserId value={assignment.reported_hash} />
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Effective Hash (merged)</dt>
          <dd>
            {assignment.effective_hash ? (
              <CopyableUserId value={assignment.effective_hash} />
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Effective At</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatFleetTimestamp(assignment.effective_at)}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Drift Failures</dt>
          <dd className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
            <span
              className={
                driftFailures > 0
                  ? 'font-semibold text-amber'
                  : 'text-foreground'
              }
            >
              {driftFailures}
            </span>
            {assignment.last_drift_at ? (
              <span className="text-muted-foreground">
                · Last {formatFleetTimestamp(assignment.last_drift_at)}
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-2 items-center gap-4 border-t border-border bg-surface-2/30 px-3.5 py-2.5">
        <p className="text-xs text-muted-foreground">
          effective_hash reflects the Supervisor-merged runtime config on the
          host and intentionally differs from desired_hash.
        </p>
        <span
          className={`flex items-center justify-end gap-1.5 font-mono text-xs font-medium ${
            converged ? 'text-neon-green' : 'text-amber'
          }`}
        >
          {converged ? (
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {converged
              ? 'Hash Converged (reported = desired)'
              : 'Awaiting Convergence'}
          </span>
        </span>
      </div>
    </div>
  );
}
