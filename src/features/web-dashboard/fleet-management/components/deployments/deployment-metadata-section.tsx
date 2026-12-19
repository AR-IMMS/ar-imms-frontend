'use client';

import { ArrowUpRight, Info } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetDeploymentDetail } from '@/types/fleet-rollout';
import { FLEET_ROLLOUT_STRATEGY_LABEL } from '../../lib/fleet-constants';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';

interface DeploymentMetadataSectionProps {
  deployment: FleetDeploymentDetail;
  onOpenRevision: (_revisionId: string) => void;
}

export function DeploymentMetadataSection({
  deployment,
  onOpenRevision,
}: DeploymentMetadataSectionProps) {
  return (
    <DetailSection
      title="Deployment Metadata"
      icon={<Info className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <dl className="divide-y divide-border text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Target Revision</dt>
          <dd className="flex items-center gap-1.5">
            <CopyableUserId value={deployment.revision_id} />
            <button
              type="button"
              onClick={() => onOpenRevision(deployment.revision_id)}
              title="Open revision in Configuration Library"
              aria-label="Open revision in Configuration Library"
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </button>
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Revision SHA-256</dt>
          <dd className="font-mono text-foreground">
            {deployment.revision_hash ? (
              <CopyableUserId value={deployment.revision_hash} />
            ) : (
              '—'
            )}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Strategy</dt>
          <dd className="font-mono text-foreground">
            {deployment.strategy
              ? (FLEET_ROLLOUT_STRATEGY_LABEL[
                  deployment.strategy as keyof typeof FLEET_ROLLOUT_STRATEGY_LABEL
                ] ?? deployment.strategy)
              : 'Immediate'}
            {typeof deployment.canary_percent === 'number' &&
            deployment.canary_percent > 0
              ? ` · ${deployment.canary_percent}% canary`
              : ''}
          </dd>
        </div>

        {typeof deployment.total_waves === 'number' &&
        deployment.total_waves > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Wave Progress</dt>
            <dd className="font-mono tabular-nums text-foreground">
              Wave {deployment.current_wave ?? 0} / {deployment.total_waves}
              {deployment.auto_rollback ? ' · auto-rollback' : ''}
            </dd>
          </div>
        ) : null}

        {deployment.scheduled_at ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Scheduled For</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {formatFleetTimestamp(deployment.scheduled_at)}
            </dd>
          </div>
        ) : null}

        {deployment.paused_reason ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
            <dt className="text-muted-foreground">Paused Reason</dt>
            <dd className="font-mono text-amber">{deployment.paused_reason}</dd>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Force Override</dt>
          <dd className="font-mono text-foreground">
            {deployment.force_override ? 'Enabled' : 'Disabled'}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Created By</dt>
          <dd>
            <FleetActorIdentity actorId={deployment.created_by} />
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Created At</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatFleetTimestamp(deployment.created_at)}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
          <dt className="text-muted-foreground">Updated At</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {formatFleetTimestamp(deployment.updated_at)}
          </dd>
        </div>
      </dl>
    </DetailSection>
  );
}
