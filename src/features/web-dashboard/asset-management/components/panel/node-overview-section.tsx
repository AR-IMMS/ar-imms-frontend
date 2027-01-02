'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SpecRow } from '@/components/common/spec-row';
import Stat from '@/components/common/stat';
import { useFleetStore } from '@/features/web-dashboard/fleet-management/hooks/useFleetStore';
import type { AssetApiLifecycleState } from '@/types/assets';
import { ASSET_LIFECYCLE_TEXT } from '../../lib/constant';
import { DetailSection } from './detail-section';

interface NodeOverviewSectionProps {
  rackId: string | null;
  agentId: string | null;
  locationSummary: string;
  lifecycleState: AssetApiLifecycleState | null;
  isPlaced: boolean;
  hasActiveQr: boolean;
  isQrLoading: boolean;
}

export function NodeOverviewSection({
  rackId,
  agentId,
  locationSummary,
  lifecycleState,
  isPlaced,
  hasActiveQr,
  isQrLoading,
}: NodeOverviewSectionProps) {
  return (
    <DetailSection title="Asset Context">
      <div className="space-y-3 border-b border-border p-3.5">
        <div className="grid grid-cols-2 gap-2">
          <Stat
            label="Node state"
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
          <Stat
            label="QR mapping"
            value={isQrLoading ? '…' : hasActiveQr ? 'ACTIVE' : 'UNMAPPED'}
            mono
            tone={hasActiveQr ? 'text-neon-green' : 'text-muted-foreground'}
            themeConfig="bg-surface-2/60"
          />
          {agentId ? (
            <Link
              href="/fleet"
              onClick={() =>
                useFleetStore.getState().setSelectedAgentId(agentId)
              }
              aria-label="Open bound agent in Fleet Inventory"
              title="Open bound agent in Fleet Inventory"
              className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Stat
                icon={
                  <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                }
                label="Bound agent"
                value="BOUND"
                mono
                tone="text-neon-green"
                themeConfig="bg-surface-2/60 transition-colors group-hover:border-primary/50"
              />
            </Link>
          ) : (
            <Stat
              label="Bound agent"
              value="UNBOUND"
              mono
              tone="text-muted-foreground"
              themeConfig="bg-surface-2/60"
            />
          )}
        </div>

        <Stat
          label="Location"
          value={locationSummary}
          tone="text-xs"
          themeConfig="bg-surface-2/60"
        />
      </div>

      <dl className="divide-y divide-border">
        <SpecRow
          label="Assigned rack ID"
          value={rackId}
          copyable
          fallback="Unassigned"
        />
        <SpecRow
          label="Bound Fleet Agent"
          value={agentId}
          copyable
          fallback="Unbound"
        />
      </dl>
    </DetailSection>
  );
}
