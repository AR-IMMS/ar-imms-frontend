'use client';

import type { ReactNode } from 'react';
import { Boxes, KeyRound } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import Stat from '@/components/common/stat';
import type { FleetRevision } from '@/types/fleet-config';
import { FLEET_REVISION_SOURCE_LABEL } from '../../lib/fleet-composer-constants';
import { formatFleetTimestamp } from '../../lib/fleet-ui-constants';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import { FleetComponentGroups } from '../shared/fleet-component-groups';
import { FleetEnvVarsList } from '../shared/fleet-env-vars-list';

export function RevisionOverviewTab({ revision }: { revision: FleetRevision }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat
          label="Source"
          value={
            revision.source
              ? FLEET_REVISION_SOURCE_LABEL[revision.source]
              : 'Unknown'
          }
          themeConfig="bg-surface-2"
        />
        <Stat
          label="Status"
          value={revision.status}
          tone="text-cyan"
          mono
          themeConfig="bg-surface-2"
        />
        <Stat
          label="Components"
          value={String(revision.required_components.length)}
          mono
          themeConfig="bg-surface-2"
        />
      </div>

      <DetailSection
        title="Revision Identity"
        // icon={<Fingerprint className="size-3.5 text-primary" strokeWidth={1.8} />}
      >
        <dl className="divide-y divide-border text-xs">
          <IdentityRow label="Revision ID">
            <CopyableUserId value={revision.revision_id} />
          </IdentityRow>
          <IdentityRow label="SHA-256">
            <CopyableUserId value={revision.sha256} />
          </IdentityRow>
          <IdentityRow label="Description">
            {revision.description ? (
              <span className="text-foreground">{revision.description}</span>
            ) : (
              <span className="font-mono text-muted-foreground">—</span>
            )}
          </IdentityRow>
          <IdentityRow label="Created By">
            <FleetActorIdentity actorId={revision.created_by} />
          </IdentityRow>
          <IdentityRow label="Created At">
            <span className="font-mono tabular-nums text-foreground">
              {formatFleetTimestamp(revision.created_at)}
            </span>
          </IdentityRow>
        </dl>
      </DetailSection>

      <DetailSection
        title="Required Components"
        count={revision.required_components.length}
        icon={<Boxes className="size-3.5 text-primary" strokeWidth={1.8} />}
      >
        <FleetComponentGroups
          items={revision.required_components}
          emptyLabel="No component requirements recorded."
        />
      </DetailSection>

      <DetailSection
        title="Referenced Environment Variables"
        count={revision.referenced_env_vars?.length ?? 0}
        icon={<KeyRound className="size-3.5 text-amber" strokeWidth={1.8} />}
      >
        <FleetEnvVarsList envVars={revision.referenced_env_vars} />
      </DetailSection>
    </div>
  );
}

function IdentityRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}
