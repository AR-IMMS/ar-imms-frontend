'use client';

import { Activity } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import Stat from '@/components/common/stat';
import type { FleetDeploymentCounts } from '../../lib/fleet-deployment-utils';
import { DeploymentProgressBar } from './deployment-progress-bar';

export function DeploymentProgressSection({
  counts,
}: {
  counts: FleetDeploymentCounts;
}) {
  return (
    <DetailSection
      title="Rollout Progress"
      count={counts.total}
      icon={<Activity className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <div className="space-y-3 p-3.5">
        <DeploymentProgressBar counts={counts} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Stat
            label="Effective"
            value={String(counts.effective)}
            tone={counts.effective > 0 ? 'text-neon-green' : undefined}
          />
          <Stat
            label="In Progress"
            value={String(counts.inProgress)}
            tone={counts.inProgress > 0 ? 'text-primary' : undefined}
          />
          <Stat label="Offline" value={String(counts.pendingOffline)} />
          <Stat
            label="Failed"
            value={String(counts.failed)}
            tone={counts.failed > 0 ? 'text-critical' : undefined}
          />
          <Stat
            label="Skipped"
            value={String(counts.skipped)}
            tone={counts.skipped > 0 ? 'text-amber' : undefined}
          />
        </div>
      </div>
    </DetailSection>
  );
}
