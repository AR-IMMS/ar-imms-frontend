'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/auth/use-auth';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { ticketService } from '@/services/tickets/ticket-service';
import type { TicketLinkedAsset } from '@/types/ticket';
import { AssetHardwareIcon, TicketRackChip } from './ticket-asset-pill';

function lifecycleDotClass(state: string | undefined): string {
  if (state === 'ACTIVE') return 'bg-neon-green';
  if (state === 'MAINTENANCE') return 'bg-amber';
  return 'bg-muted-foreground';
}

function EnrichedAssetCard({ asset }: { asset: TicketLinkedAsset }) {
  return (
    <li className="rounded-md border border-border bg-surface-2 px-3 py-2.5 transition-colors hover:border-entity-node/40">
      <div className="flex items-center gap-2">
        <AssetHardwareIcon
          name={asset.name}
          assetType={asset.asset_type}
          className="size-3.5 shrink-0 text-entity-node"
        />
        <span
          title={asset.name}
          className="min-w-0 flex-1 truncate font-mono text-xs font-semibold text-entity-node"
        >
          {asset.name}
        </span>
        <button
          type="button"
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={'Copy Asset ID ' + asset.id}
          title="Copy Asset ID"
          onClick={() =>
            void navigator.clipboard
              .writeText(asset.id)
              .then(() => toast.success('Asset ID copied.'))
              .catch(() => toast.error('Unable to copy Asset ID.'))
          }
        >
          <Copy className="size-3" aria-hidden="true" />
        </button>
        <Link
          href="/assets"
          aria-label={'Open ' + asset.name + ' in Asset Topology'}
          title="Open Asset Topology"
          className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-3 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <TicketRackChip rackLabel={asset.rack_label} uSlot={asset.u_slot} />
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${lifecycleDotClass(asset.lifecycle_state)}`}
          />
          <span>{asset.lifecycle_state}</span>
        </span>
      </div>
    </li>
  );
}

function FallbackAssetCard({ id }: { id: string }) {
  const { user } = useAuth();
  const asset = useQuery({
    queryKey: ['tickets', 'asset', user?.user_id, id],
    queryFn: () => ticketService.asset(id),
    enabled: ticketAccess(user).assets,
    staleTime: 60_000,
  });
  const name =
    asset.data?.name ??
    (asset.isFetching ? 'Loading Asset...' : `Asset ${id.slice(0, 8)}…`);

  return (
    <li className="rounded-md border border-border bg-surface-2 px-3 py-2.5 transition-colors hover:border-entity-node/40">
      <div className="flex items-center gap-2">
        <AssetHardwareIcon
          name={name}
          assetType={asset.data?.asset_type}
          className="size-3.5 shrink-0 text-entity-node"
        />
        <span
          title={id}
          className="min-w-0 flex-1 truncate font-mono text-xs font-semibold text-entity-node"
        >
          {name}
        </span>
        <button
          type="button"
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={'Copy Asset ID ' + id}
          title="Copy Asset ID"
          onClick={() =>
            void navigator.clipboard
              .writeText(id)
              .then(() => toast.success('Asset ID copied.'))
              .catch(() => toast.error('Unable to copy Asset ID.'))
          }
        >
          <Copy className="size-3" aria-hidden="true" />
        </button>
        <Link
          href="/assets"
          aria-label={'Open ' + name + ' in Asset Topology'}
          title="Open Asset Topology"
          className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-3 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      {asset.data?.lifecycle_state ? (
        <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${lifecycleDotClass(asset.data.lifecycle_state)}`}
          />
          <span>{asset.data.lifecycle_state}</span>
        </div>
      ) : null}
    </li>
  );
}

export default function TicketAssetCards({
  ids,
  assets,
}: {
  ids: string[];
  assets?: TicketLinkedAsset[];
}) {
  if (assets && assets.length > 0) {
    return (
      <ul className="grid gap-2">
        {assets.map((asset) => (
          <EnrichedAssetCard key={asset.id} asset={asset} />
        ))}
      </ul>
    );
  }
  if (ids.length > 0) {
    return (
      <ul className="grid gap-2">
        {ids.map((id) => (
          <FallbackAssetCard key={id} id={id} />
        ))}
      </ul>
    );
  }
  return <p className="text-xs text-muted-foreground">No linked assets yet.</p>;
}
