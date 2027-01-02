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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Stat
            label="Converged"
            value={String(counts.converged)}
            tone={counts.converged > 0 ? 'text-neon-green' : undefined}
          />
          <Stat
            label="Pending"
            value={String(counts.pending)}
            tone={counts.pending > 0 ? 'text-primary' : undefined}
          />
          <Stat
            label="Error"
            value={String(counts.error)}
            tone={counts.error > 0 ? 'text-critical' : undefined}
          />
          <Stat
            label="Dispatched"
            value={String(counts.dispatched)}
            tone={counts.dispatched > 0 ? 'text-primary' : undefined}
          />
          <Stat label="Queued" value={String(counts.queued)} />
          <Stat
            label="Skipped"
            value={String(counts.skipped)}
            tone={counts.skipped > 0 ? 'text-muted-foreground' : undefined}
          />
        </div>
      </div>
    </DetailSection>
  );
}
