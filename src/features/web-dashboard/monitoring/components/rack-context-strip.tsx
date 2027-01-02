'use client';

import Link from 'next/link';
import { Activity, AlertCircle, Cpu, Server } from 'lucide-react';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';

interface RackContextStripProps {
  rack: AssetApiRack;
  roomName?: string;
  nodes: readonly AssetApiAsset[];
  isLoadingNodes: boolean;
  fallbackNotice: string | null;
}

/** Compact horizontal Rack metadata and placed-node selector strip for Rack monitoring view. */
export function RackContextStrip({
  rack,
  roomName,
  nodes,
  isLoadingNodes,
  fallbackNotice,
}: RackContextStripProps) {
  const sortedNodes = [...nodes].sort((a, b) => {
    const posA = a.current_placement?.u_position ?? Number.MAX_SAFE_INTEGER;
    const posB = b.current_placement?.u_position ?? Number.MAX_SAFE_INTEGER;
    return posB - posA;
  });

  const locationSummary = rack.current_location
    ? `Col ${rack.current_location.column} · Row ${rack.current_location.row}`
    : rack.location_label ?? 'Unplaced';

  return (
    <section
      aria-label="Rack context"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface-1 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-foreground">
            <Server className="size-3.5 text-primary" aria-hidden="true" />
            {rack.name}
          </span>
          <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums">
            {rack.u_capacity}U
          </span>
          <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {rack.status}
          </span>
          {roomName ? (
            <span className="text-muted-foreground">
              Room:{' '}
              <span className="font-medium text-foreground">{roomName}</span>
            </span>
          ) : null}
          <span className="font-mono text-muted-foreground tabular-nums">
            {locationSummary}
          </span>
          <span className="font-mono text-muted-foreground tabular-nums">
            Placed Nodes:{' '}
            <span className="font-semibold text-foreground">
              {isLoadingNodes ? '…' : sortedNodes.length}
            </span>
          </span>
        </div>

        <Link
          href="/monitoring?tab=pipeline"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Activity className="size-3.5 text-primary" aria-hidden="true" />
          Telemetry Pipeline
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
        <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Placed Nodes
        </span>
        {isLoadingNodes ? (
          <span className="text-xs text-muted-foreground">Loading nodes…</span>
        ) : sortedNodes.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            No nodes placed in this rack.
          </span>
        ) : (
          sortedNodes.map((node) => {
            const uPos = node.current_placement?.u_position;
            const hasAgent = Boolean(node.agent_id);
            return (
              <Link
                key={node.id}
                href={`/monitoring/${encodeURIComponent(rack.id)}/${encodeURIComponent(node.id)}`}
                className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-2 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-surface-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${
                    hasAgent ? 'bg-success' : 'bg-muted-foreground/40'
                  }`}
                />
                <Cpu
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                {typeof uPos === 'number' ? (
                  <span className="font-mono text-muted-foreground tabular-nums">
                    U{uPos}
                  </span>
                ) : null}
                <span className="font-medium">{node.name}</span>
              </Link>
            );
          })
        )}
      </div>

      {fallbackNotice ? (
        <div className="flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{fallbackNotice}</span>
        </div>
      ) : null}
    </section>
  );
}
