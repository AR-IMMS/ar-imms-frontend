'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CalendarClock } from 'lucide-react';
import type { IncidentSummary } from '@/types/incident';
import type {
  MaintenanceWindowSummary,
  ScheduleProposalSummary,
} from '@/types/scheduling';
import { INCIDENT_ROUTES } from '../../lib/incident-constants';

interface RacksScheduleRadarCardProps {
  incidents: IncidentSummary[];
  activeRackFilter: string;
  canReadAssetGraph: boolean;
  canReadScheduling: boolean;
  activeWindows: MaintenanceWindowSummary[];
  pendingProposals: ScheduleProposalSummary[];
  hasMoreProposals: boolean;
  onSelectRack: (_rackId: string) => void;
  onInspectProposals: () => void;
}

function formatDcTimeUtc7(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '—';
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)} UTC+7`;
}

function computeWindowProgress(startIso: string, endIso: string): number {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  const now = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 0;
  }
  return Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
}

export function RacksScheduleRadarCard({
  incidents,
  activeRackFilter,
  canReadAssetGraph,
  canReadScheduling,
  activeWindows,
  pendingProposals,
  hasMoreProposals,
  onSelectRack,
  onInspectProposals,
}: RacksScheduleRadarCardProps) {
  const rackMap = new Map<
    string,
    { count: number; hasCritical: boolean; hasHigh: boolean }
  >();

  for (const item of incidents) {
    if (
      item.status === 'RESOLVED' ||
      item.status === 'CLOSED' ||
      item.status === 'DISMISSED'
    ) {
      continue;
    }
    const rackId = item.rack_id?.trim();
    if (!rackId) continue;
    const prev = rackMap.get(rackId) ?? {
      count: 0,
      hasCritical: false,
      hasHigh: false,
    };
    rackMap.set(rackId, {
      count: prev.count + 1,
      hasCritical: prev.hasCritical || item.severity === 'CRITICAL',
      hasHigh: prev.hasHigh || item.severity === 'HIGH',
    });
  }

  const affectedRacks = [...rackMap.entries()]
    .sort((a, b) => {
      if (a[1].hasCritical !== b[1].hasCritical) {
        return a[1].hasCritical ? -1 : 1;
      }
      return b[1].count - a[1].count;
    })
    .slice(0, 4);

  const primaryWindow = activeWindows[0] ?? null;
  const totalSuppressed = activeWindows.reduce(
    (sum, w) => sum + (w.suppressed_alert_count ?? 0),
    0
  );
  const proposalCountLabel = `${pendingProposals.length}${hasMoreProposals ? '+' : ''}`;

  return (
    <section
      aria-label="Affected racks and maintenance schedule radar"
      className="flex min-w-0 flex-col justify-between gap-2.5 rounded-lg border border-border bg-surface-1 px-4 py-3"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Affected Racks
          </span>
          {canReadAssetGraph ? (
            <Link
              href={INCIDENT_ROUTES.graph}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Blast Radius</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {affectedRacks.length > 0 ? (
            affectedRacks.map(([rackId, stats]) => {
              const selected = activeRackFilter === rackId;
              const toneClass = stats.hasCritical
                ? 'border-critical/45 bg-critical/10 text-critical'
                : stats.hasHigh
                  ? 'border-amber/45 bg-amber/10 text-amber'
                  : 'border-border bg-surface-2 text-foreground';
              return (
                <button
                  key={rackId}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectRack(selected ? '' : rackId)}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${toneClass} ${
                    selected ? 'ring-1 ring-primary' : 'hover:brightness-110'
                  }`}
                >
                  <span>{rackId}</span>
                  <span className="opacity-80">· {stats.count}</span>
                </button>
              );
            })
          ) : (
            <span className="text-xs text-muted-foreground">
              No rack-scoped active incidents in current view.
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-2.5">
        {canReadScheduling ? (
          <>
            {primaryWindow ? (
              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-neon-green"
                    style={{
                      width: `${computeWindowProgress(
                        primaryWindow.starts_at_utc,
                        primaryWindow.ends_at_utc
                      )}%`,
                    }}
                  />
                </div>
                <p className="font-mono text-[11px] text-muted-foreground">
                  <strong className="text-foreground">
                    {primaryWindow.window_id}
                  </strong>{' '}
                  active · ends {formatDcTimeUtc7(primaryWindow.ends_at_utc)}
                  {totalSuppressed > 0
                    ? ` · Suppressing ${totalSuppressed} alert${totalSuppressed > 1 ? 's' : ''}`
                    : ''}
                  {activeWindows.length > 1
                    ? ` (+${activeWindows.length - 1} more)`
                    : ''}
                </p>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarClock className="size-3.5" aria-hidden="true" />
                <span>No active maintenance windows</span>
              </p>
            )}

            {pendingProposals.length > 0 ? (
              <button
                type="button"
                onClick={onInspectProposals}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-left text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>
                  {proposalCountLabel} AI Schedule Proposal
                  {pendingProposals.length > 1 ? 's' : ''} pending review
                </span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : null}
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Schedule radar requires scheduling:read permission.
          </p>
        )}
      </div>
    </section>
  );
}
