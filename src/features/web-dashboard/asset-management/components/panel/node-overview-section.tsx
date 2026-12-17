'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import Stat from '@/components/common/stat';
import { useFleetStore } from '@/features/web-dashboard/fleet-management/hooks/useFleetStore';
import type { AssetApiLifecycleState, AssetApiType } from '@/types/assets';
import { ASSET_LIFECYCLE_TEXT } from '../../lib/constant';
import { DetailSection } from './detail-section';

interface NodeOverviewSectionProps {
  rackId: string | null;
  assetType: AssetApiType;
  agentId: string | null;
  locationSummary: string;
  lifecycleState: AssetApiLifecycleState | null;
  isPlaced: boolean;
}

export function NodeOverviewSection({
  rackId,
  assetType,
  agentId,
  locationSummary,
  lifecycleState,
  isPlaced,
}: NodeOverviewSectionProps) {
  return (
    <DetailSection title="Asset Context">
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
          tone="text-xs"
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
        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
          <dt className="text-muted-foreground">Bound Fleet Agent</dt>
          <dd className="flex items-center gap-1.5">
            {agentId ? (
              <>
                <CopyableUserId value={agentId} />
                <Link
                  href="/fleet"
                  onClick={() =>
                    useFleetStore.getState().setSelectedAgentId(agentId)
                  }
                  aria-label="Inspect bound agent in Fleet Inventory"
                  title="Open in Fleet Inventory"
                  className="inline-flex size-6 items-center justify-center rounded border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <span className="font-mono text-muted-foreground">Unbound</span>
            )}
          </dd>
        </div>
        <ContextRow label="Asset type" value={assetType} />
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
