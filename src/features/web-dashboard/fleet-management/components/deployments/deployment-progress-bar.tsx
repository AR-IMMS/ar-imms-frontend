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

  const effectiveRatio = Math.min(1, counts.effective / safeTotal);
  const inProgressRatio = Math.min(
    1,
    (counts.effective + counts.inProgress) / safeTotal
  );
  const pendingRatio = Math.min(
    1,
    (counts.effective + counts.inProgress + counts.pendingOffline) / safeTotal
  );
  const skippedRatio = Math.min(
    1,
    (counts.effective +
      counts.inProgress +
      counts.pendingOffline +
      counts.skipped) /
      safeTotal
  );
  const failedRatio = Math.min(
    1,
    (counts.effective +
      counts.inProgress +
      counts.pendingOffline +
      counts.skipped +
      counts.failed) /
      safeTotal
  );

  const layers = [
    { key: 'failed', ratio: total > 0 ? failedRatio : 0, color: 'bg-critical' },
    { key: 'skipped', ratio: total > 0 ? skippedRatio : 0, color: 'bg-amber' },
    {
      key: 'pending',
      ratio: total > 0 ? pendingRatio : 0,
      color: 'bg-muted-foreground/65',
    },
    {
      key: 'in-progress',
      ratio: total > 0 ? inProgressRatio : 0,
      color: 'bg-primary',
    },
    {
      key: 'effective',
      ratio: total > 0 ? effectiveRatio : 0,
      color: 'bg-neon-green',
    },
  ];

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={counts.effective}
        aria-label={`${counts.effective} of ${total} targets effective`}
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
