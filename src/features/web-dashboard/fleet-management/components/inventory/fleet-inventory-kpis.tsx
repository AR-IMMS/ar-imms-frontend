'use client';

import type { FleetInventorySummary } from '@/types/fleet-inventory';

interface FleetInventoryKpisProps {
  summary?: FleetInventorySummary;
  isLoading: boolean;
  isError: boolean;
}

const CARD_CLASS =
  'flex flex-col justify-between rounded-lg border border-border bg-surface-1 p-4';

export function FleetInventoryKpis({
  summary,
  isLoading,
  isError,
}: FleetInventoryKpisProps) {
  if (isLoading && !summary) {
    return (
      <section
        aria-label="Fleet inventory summary loading"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-lg border border-border bg-surface-1 p-4"
          />
        ))}
      </section>
    );
  }

  if (isError && !summary) {
    return (
      <section
        aria-label="Fleet inventory summary unavailable"
        className="rounded-lg border border-border bg-surface-1 px-4 py-3 text-xs text-muted-foreground"
      >
        Fleet inventory summary is temporarily unavailable.
      </section>
    );
  }

  const totalAgents = summary?.lifecycle.total_agents ?? 0;
  const activeNodes = summary?.lifecycle.active_nodes ?? 0;
  const new24h = summary?.lifecycle.recently_enrolled_24h ?? 0;
  const staleCount = summary?.connectivity.stale_24h ?? 0;

  const onlineCount = summary?.connectivity.by_status.ONLINE ?? 0;
  const unknownConnectivity = summary?.connectivity.by_status.UNKNOWN ?? 0;
  const offlineCount = summary?.connectivity.by_status.OFFLINE ?? 0;
  const onlinePct = Math.min(
    100,
    Math.max(0, Math.round((summary?.connectivity.online_rate ?? 0) * 100))
  );

  const convergedCount = summary?.configuration.by_state.CONVERGED ?? 0;
  const pendingCount = summary?.configuration.by_state.PENDING ?? 0;
  const errorCount = summary?.configuration.by_state.ERROR ?? 0;
  const unassignedCount = summary?.configuration.by_state.UNASSIGNED ?? 0;

  const activeStatusCount = summary?.lifecycle.by_trust_status.ACTIVE ?? 0;
  const revokedStatusCount = summary?.lifecycle.by_trust_status.REVOKED ?? 0;

  const assignedCount = Math.max(0, totalAgents - unassignedCount);
  const parityPct =
    assignedCount > 0 ? Math.round((convergedCount / assignedCount) * 100) : 0;

  const configHealthItems = [
    {
      label: 'Converged',
      count: convergedCount,
      dotClass: 'bg-neon-green',
      valueClass: 'text-neon-green',
    },
    {
      label: 'Pending',
      count: pendingCount,
      dotClass: 'bg-amber',
      valueClass: 'text-amber',
    },
    {
      label: 'Error',
      count: errorCount,
      dotClass: 'bg-critical',
      valueClass: 'text-critical',
    },
    {
      label: 'Unassigned',
      count: unassignedCount,
      dotClass: 'bg-muted-foreground',
      valueClass: 'text-foreground',
    },
  ] as const;

  return (
    <section
      aria-label="Fleet inventory summary"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className={CARD_CLASS}>
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground">
            Total Enrolled Agents
          </h2>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="inline-flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {totalAgents}
              </span>
              <span className="text-xs text-muted-foreground">Agents</span>
            </span>
            <span className="text-xs text-muted-foreground">/</span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-primary">
                {activeNodes}
              </span>
              <span className="text-xs text-muted-foreground">
                Active {activeNodes === 1 ? 'Node' : 'Nodes'}
              </span>
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
          <span className="font-mono tabular-nums text-muted-foreground">
            New (24h): {new24h}
          </span>
          <span
            className={`font-mono font-medium tabular-nums ${
              staleCount > 0 ? 'text-amber' : 'text-muted-foreground'
            }`}
          >
            Stale (24h): {staleCount}
          </span>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground">
            OpAMP Session Breakdown
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <div className="font-mono text-xl font-bold tabular-nums text-neon-green">
                {onlineCount}
              </div>
              <div className="text-xs text-muted-foreground">Online</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold tabular-nums text-amber">
                {unknownConnectivity}
              </div>
              <div className="text-xs text-muted-foreground">Unknown</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold tabular-nums text-critical">
                {offlineCount}
              </div>
              <div className="text-xs text-muted-foreground">Offline</div>
            </div>
          </div>
        </div>
        <div className="mt-3 space-y-1.5 border-t border-border pt-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Active online rate</span>
            <span className="font-mono tabular-nums text-foreground">
              {onlinePct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full w-full origin-left rounded-full bg-neon-green transition-transform duration-300"
              style={{ transform: `scaleX(${onlinePct / 100})` }}
            />
          </div>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <div className="space-y-2.5">
          <h2 className="text-xs font-medium text-muted-foreground">
            Config Sync Health
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {configHealthItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${item.dotClass}`}
                  />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${item.valueClass}`}
                >
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 space-y-1.5 border-t border-border pt-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">
              Desired vs Converged parity
            </span>
            <span className="font-mono tabular-nums text-foreground">
              {parityPct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full w-full origin-left rounded-full bg-neon-green transition-transform duration-300"
              style={{ transform: `scaleX(${parityPct / 100})` }}
            />
          </div>
        </div>
      </div>

      <div className={CARD_CLASS}>
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground">
            Trust & Assignment
          </h2>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-primary">
                {activeStatusCount}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">ACTIVE</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-critical">
                {revokedStatusCount}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                REVOKED
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-amber">
                {unassignedCount}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                UNASSIGNED
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="mt-3 h-4" />
      </div>
    </section>
  );
}
