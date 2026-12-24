'use client';

import {
  computeRolloutProgressSegments,
  type FleetDeploymentCounts,
} from '../../lib/fleet-deployment-utils';

interface DeploymentProgressBarProps {
  counts: FleetDeploymentCounts;
  compact?: boolean;
  isRollingOut?: boolean;
}

export function DeploymentProgressBar({
  counts,
  compact = false,
  isRollingOut = false,
}: DeploymentProgressBarProps) {
  const segments = computeRolloutProgressSegments(counts);

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={counts.total}
        aria-valuenow={counts.converged}
        aria-label={`${counts.converged} of ${counts.total} targets converged`}
        className={`flex w-full overflow-hidden rounded-full bg-surface-2 ${
          compact ? 'h-1.5' : 'h-2'
        }`}
      >
        {segments.convergedPct > 0 ? (
          <div
            style={{ width: `${segments.convergedPct}%` }}
            className="h-full bg-neon-green transition-all duration-300 motion-reduce:transition-none"
          />
        ) : null}
        {segments.errorPct > 0 ? (
          <div
            style={{ width: `${segments.errorPct}%` }}
            className="h-full bg-critical transition-all duration-300 motion-reduce:transition-none"
          />
        ) : null}
        {segments.inFlightPct > 0 ? (
          <div
            style={{ width: `${segments.inFlightPct}%` }}
            className={`h-full bg-primary/80 transition-all duration-300 motion-reduce:transition-none ${
              isRollingOut ? 'animate-pulse' : ''
            }`}
          />
        ) : null}
        {segments.skippedPct > 0 ? (
          <div
            style={{ width: `${segments.skippedPct}%` }}
            className="h-full bg-muted-foreground/45 transition-all duration-300 motion-reduce:transition-none"
          />
        ) : null}
      </div>
    </div>
  );
}
