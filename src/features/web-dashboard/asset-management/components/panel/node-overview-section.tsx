'use client';

import { MapPin } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import type { AssetApiLifecycleState } from '@/types/assets';
import {
  ASSET_LIFECYCLE_TEXT,
  UNAVAILABLE_FIELD_TEXT,
} from '../../lib/constant';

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
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 label-mono text-[11px] text-muted-foreground light:font-bold border-b border-[#25304A]/60 pb-1">
        <MapPin className="size-3 text-cyan-ice" /> PHYSICAL PLACEMENT & CONTEXT
      </div>

      <div className="panel light:bg-secondary p-3 space-y-2.5 flex flex-col">
        <div className="flex items-center justify-between gap-4">
          <div className="label-mono uppercase text-[11px] text-muted-foreground">
            Assigned Rack ID
          </div>
          {rackId ? (
            <CopyableUserId value={rackId} />
          ) : (
            <span className="text-xs font-mono text-muted-foreground">
              Unassigned
            </span>
          )}
        </div>
        <ContextRow label="Asset Type" value={assetType} />
        <ContextRow label="Hostname" value={UNAVAILABLE_FIELD_TEXT} />
        <ContextRow label="Source" value={UNAVAILABLE_FIELD_TEXT} />
        <ContextRow label="Registered At" value={UNAVAILABLE_FIELD_TEXT} />
      </div>

      <Stat
        label="LOCATION"
        value={locationSummary}
        mono
        themeConfig="light:bg-secondary"
      />

      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="LIFECYCLE STATE"
          value={lifecycleState ?? '–'}
          mono
          tone={
            lifecycleState
              ? `${ASSET_LIFECYCLE_TEXT[lifecycleState]} light:font-bold`
              : undefined
          }
          themeConfig="light:bg-background light:border-2 light:border-cyan/45"
        />
        <Stat
          label="PLACEMENT"
          value={isPlaced ? 'PLACED' : 'UNPLACED'}
          mono
          tone={
            isPlaced
              ? 'text-neon-green light:font-bold'
              : 'text-amber light:font-bold'
          }
          themeConfig="light:bg-background light:border-2 light:border-cyan/45"
        />
      </div>
    </div>
  );
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="label-mono uppercase text-[11px] text-muted-foreground">
        {label}
      </div>
      <div className="text-xs font-mono font-semibold text-foreground/80 truncate text-right">
        {value}
      </div>
    </div>
  );
}
