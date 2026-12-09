'use client';

import { MapPin } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import type { AssetApiLifecycleState } from '@/types/assets';
import {
  ASSET_LIFECYCLE_TEXT,
  UNAVAILABLE_FIELD_TEXT,
} from '../../lib/constant';
import { DetailSection } from './detail-section';

interface NodeOverviewSectionProps {
  rackId: string | null;
  assetType: string;
  locationSummary: string;
  lifecycleState: AssetApiLifecycleState | null;
  isPlaced: boolean;
}

export function NodeOverviewSection({
  rackId,
  assetType,
  locationSummary,
  lifecycleState,
  isPlaced,
}: NodeOverviewSectionProps) {
  return (
    <DetailSection
      title="Asset Context"
      // icon={<MapPin className="size-3.5 text-entity-node" />}
    >
      <div className="space-y-3 border-b border-border p-3.5">
        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="Lifecycle state"
            value={lifecycleState ?? '–'}
            mono
            tone={
              lifecycleState ? ASSET_LIFECYCLE_TEXT[lifecycleState] : undefined
            }
            themeConfig="bg-surface-2/60"
          />
          <Stat
            label="Placement"
            value={isPlaced ? 'PLACED' : 'ARCHIVED'}
            mono
            tone={isPlaced ? 'text-neon-green' : 'text-amber'}
            themeConfig="bg-surface-2/60"
          />
        </div>

        <Stat
          label="Location"
          value={locationSummary}
          tone={isPlaced ? 'text-xs' : 'text-xs'}
          themeConfig="bg-surface-2/60"
        />
      </div>

      <dl className="divide-y divide-border">
        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
          <dt className="text-muted-foreground">Assigned rack ID</dt>
          <dd>
            {rackId ? (
              <CopyableUserId value={rackId} />
            ) : (
              <span className="font-mono text-muted-foreground">
                Unassigned
              </span>
            )}
          </dd>
        </div>
        <ContextRow label="Asset type" value={assetType} />
        <ContextRow label="Hostname" value={UNAVAILABLE_FIELD_TEXT} />
        <ContextRow label="Source" value={UNAVAILABLE_FIELD_TEXT} />
        <ContextRow label="Registered at" value={UNAVAILABLE_FIELD_TEXT} />
      </dl>
    </DetailSection>
  );
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-mono font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}
