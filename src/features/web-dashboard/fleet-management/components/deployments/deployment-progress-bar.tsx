'use client';

import type { FleetDeploymentCounts } from '../../lib/fleet-deployment-utils';

interface DeploymentProgressBarProps {
  counts: FleetDeploymentCounts;
  compact?: boolean;
}

export function DeploymentProgressBar({
  counts,
  compact = false,
}: DeploymentProgressBarProps) {
  const total = Math.max(0, counts.total);
  const safeTotal = total > 0 ? total : 1;

  const convergedRatio = Math.min(1, counts.converged / safeTotal);
  const inFlightRatio = Math.min(
    1,
    (counts.converged + counts.pending + counts.queued) / safeTotal
  );
  const skippedRatio = Math.min(
    1,
    (counts.converged + counts.pending + counts.queued + counts.skipped) /
      safeTotal
  );
  const errorRatio = Math.min(
    1,
    (counts.converged +
      counts.pending +
      counts.queued +
      counts.skipped +
      counts.error) /
      safeTotal
  );

  const layers = [
    { key: 'error', ratio: total > 0 ? errorRatio : 0, color: 'bg-critical' },
    { key: 'skipped', ratio: total > 0 ? skippedRatio : 0, color: 'bg-amber' },
    {
      key: 'in-flight',
      ratio: total > 0 ? inFlightRatio : 0,
      color: 'bg-primary',
    },
    {
      key: 'converged',
      ratio: total > 0 ? convergedRatio : 0,
      color: 'bg-neon-green',
    },
  ];

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={counts.converged}
        aria-label={`${counts.converged} of ${total} targets converged`}
        className={`relative w-full overflow-hidden rounded-sm border border-border bg-surface-2 ${
          compact ? 'h-2' : 'h-2.5'
        }`}
      >
        {layers.map((layer) => (
          <div
            key={layer.key}
            style={{ transform: `scaleX(${layer.ratio})` }}
            className={`absolute inset-y-0 left-0 w-full origin-left transition-transform duration-300 ease-out motion-reduce:transition-none ${layer.color}`}
          />
        ))}
      </div>
    </div>
  );
}
