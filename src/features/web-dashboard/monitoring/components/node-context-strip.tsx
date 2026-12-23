'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BellRing,
  Check,
  Copy,
  Cpu,
  Network,
  ShieldAlert,
} from 'lucide-react';
import { useFleetStore } from '@/features/web-dashboard/fleet-management/hooks/useFleetStore';
import type { AssetApiReference } from '@/types/assets';
import type { FleetAgentRuntime } from '@/types/fleet-inventory';

interface NodeContextStripProps {
  asset: AssetApiReference & { manufacturer_serial_number?: string | null };
  rackId: string;
  rackName?: string;
  roomName?: string;
  hostname?: string | null;
  assetRef?: string | null;
  firingAlertCount?: number | null;
  agentRuntime?: FleetAgentRuntime;
  isLoadingRuntime?: boolean;
  canReadAssets: boolean;
  canReadFleet: boolean;
  canReadAlerts?: boolean;
  canReadIncidents?: boolean;
  fallbackNotice: string | null;
}

const LINK_CHIP_CLASS =
  'inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Compact horizontal Node, physical placement, linked agent, and observability cross-link strip. */
export function NodeContextStrip({
  asset,
  rackId,
  rackName,
  roomName,
  hostname,
  assetRef,
  firingAlertCount,
  agentRuntime,
  isLoadingRuntime,
  canReadAssets,
  canReadFleet,
  canReadAlerts = false,
  canReadIncidents = false,
  fallbackNotice,
}: NodeContextStripProps) {
  const [copiedField, setCopiedField] = useState<'node' | 'agent' | null>(null);

  const handleCopy = async (value: string, field: 'node' | 'agent') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const uPos = asset.current_placement?.u_position;
  const locationParts = [
    roomName,
    rackName ?? rackId,
    typeof uPos === 'number' ? `U${uPos}` : undefined,
  ].filter(Boolean);
  const encodedRef = assetRef ? encodeURIComponent(assetRef) : '';

  return (
    <section
      aria-label="Node telemetry context"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface-1 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Cpu className="size-3.5 text-primary" aria-hidden="true" />
            {asset.name}
          </span>

          <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {asset.lifecycle_state}
          </span>

          <button
            type="button"
            onClick={() => handleCopy(asset.id, 'node')}
            title="Copy node ID"
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="max-w-[120px] truncate">{asset.id}</span>
            {copiedField === 'node' ? (
              <Check className="size-3 text-success" aria-hidden="true" />
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
          </button>

          {hostname ? (
            <span className="font-mono text-muted-foreground">
              Host: <span className="text-foreground">{hostname}</span>
            </span>
          ) : null}

          {assetRef ? (
            <span className="font-mono text-muted-foreground">
              Ref: <span className="text-foreground">{assetRef}</span>
            </span>
          ) : null}

          {asset.manufacturer_serial_number ? (
            <span className="font-mono text-muted-foreground">
              S/N:{' '}
              <span className="text-foreground">
                {asset.manufacturer_serial_number}
              </span>
            </span>
          ) : null}

          <span className="font-mono text-muted-foreground tabular-nums">
            Location:{' '}
            <span className="text-foreground">{locationParts.join(' · ')}</span>
          </span>

          {asset.agent_id ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground">
              Agent:
              <button
                type="button"
                onClick={() => handleCopy(asset.agent_id ?? '', 'agent')}
                title="Copy agent ID"
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-1.5 py-0.5 text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="max-w-[110px] truncate">{asset.agent_id}</span>
                {copiedField === 'agent' ? (
                  <Check className="size-3 text-success" aria-hidden="true" />
                ) : (
                  <Copy
                    className="size-3 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </button>
              {isLoadingRuntime ? (
                <span>(checking…)</span>
              ) : agentRuntime ? (
                <span className="inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-1.5 py-0.5 text-foreground">
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${
                      agentRuntime.live
                        ? 'bg-success'
                        : 'bg-muted-foreground/40'
                    }`}
                  />
                  {agentRuntime.live ? 'Live' : 'Offline'}
                  {agentRuntime.os ? ` · ${agentRuntime.os}` : ''}
                </span>
              ) : null}
            </span>
          ) : (
            <span className="font-mono text-muted-foreground">
              Agent: <span className="text-foreground">Unlinked</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canReadAlerts && assetRef ? (
            <Link
              href={`/incidents/alerts?asset_ref=${encodedRef}&status=firing`}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                (firingAlertCount ?? 0) > 0
                  ? 'border-critical/45 bg-critical/10 text-critical hover:bg-critical/15'
                  : 'border-border bg-surface-2 text-foreground hover:border-primary/50'
              }`}
            >
              <BellRing className="size-3.5" aria-hidden="true" />
              <span>
                {firingAlertCount === null || firingAlertCount === undefined
                  ? 'Alerts'
                  : `${firingAlertCount} firing`}
              </span>
            </Link>
          ) : null}

          {canReadIncidents && assetRef ? (
            <Link
              href={`/incidents?asset_ref=${encodedRef}`}
              className={LINK_CHIP_CLASS}
            >
              <ShieldAlert
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              <span>Incidents</span>
            </Link>
          ) : null}

          {canReadAssets && assetRef ? (
            <Link
              href={`/incidents/graph?root=${encodedRef}`}
              className={LINK_CHIP_CLASS}
            >
              <Network className="size-3.5 text-primary" aria-hidden="true" />
              <span>Asset Graph</span>
            </Link>
          ) : null}

          <Link href="/monitoring?tab=pipeline" className={LINK_CHIP_CLASS}>
            <Activity className="size-3.5 text-primary" aria-hidden="true" />
            Telemetry Pipeline
          </Link>

          {canReadAssets ? (
            <Link href="/assets" className={LINK_CHIP_CLASS}>
              Assets
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}

          {canReadFleet && asset.agent_id ? (
            <Link
              href="/fleet"
              onClick={() =>
                useFleetStore
                  .getState()
                  .setSelectedAgentId(asset.agent_id ?? null)
              }
              className={LINK_CHIP_CLASS}
            >
              Fleet Agent
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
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
