'use client';

import {
  computeRolloutProgressSegments,
  type FleetDeploymentCounts,
} from '../../lib/fleet-deployment-utils';

interface RolloutProgressCellProps {
  counts: FleetDeploymentCounts;
  isRollingOut?: boolean;
}

export function RolloutProgressCell({
  counts,
  isRollingOut = false,
}: RolloutProgressCellProps) {
  const segments = computeRolloutProgressSegments(counts);
  const tooltip = [
    `Total: ${counts.total}`,
    `Converged: ${counts.converged}`,
    `Pending: ${counts.pending}`,
    `Queued: ${counts.queued}`,
    `Skipped: ${counts.skipped}`,
    `Error: ${counts.error}`,
  ].join(' · ');

  return (
    <div className="min-w-[168px] space-y-1.5" title={tooltip}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={counts.total}
        aria-valuenow={counts.converged}
        aria-label={`${counts.converged} of ${counts.total} targets updated`}
        className="flex h-1.5 w-36 max-w-full overflow-hidden rounded-full bg-surface-2"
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

      <p className="font-mono text-[11px] tabular-nums whitespace-nowrap text-muted-foreground">
        <span className="text-foreground/90">
          {counts.converged} / {counts.total} updated
        </span>
        {counts.error > 0 ? (
          <span className="text-critical"> · {counts.error} failed</span>
        ) : null}
        {counts.pending > 0 ? (
          <span className="text-primary"> · {counts.pending} pending</span>
        ) : null}
        {counts.queued > 0 ? (
          <span className="text-primary/80"> · {counts.queued} queued</span>
        ) : null}
        {counts.skipped > 0 ? (
          <span className="text-muted-foreground">
            {' '}
            · {counts.skipped} skipped
          </span>
        ) : null}
      </p>
    </div>
  );
}
