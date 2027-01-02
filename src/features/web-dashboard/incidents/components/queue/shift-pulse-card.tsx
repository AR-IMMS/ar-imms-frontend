'use client';

import { Sparkles } from 'lucide-react';
import type { IncidentSeverity, IncidentSummary } from '@/types/incident';

interface ShiftPulseCardProps {
  incidents: IncidentSummary[];
  suppressedAlertCount: number;
  selectedSeverity: IncidentSeverity | 'ALL';
  onFilterSeverity: (_severity: IncidentSeverity | 'ALL') => void;
  onReviewCandidates: () => void;
  onAskShiftBriefing: () => void;
}

const SEVERITY_SEGMENTS: ReadonlyArray<{
  key: IncidentSeverity;
  label: string;
  barClass: string;
  dotClass: string;
}> = [
  {
    key: 'CRITICAL',
    label: 'Critical',
    barClass: 'bg-critical',
    dotClass: 'bg-critical',
  },
  {
    key: 'HIGH',
    label: 'High',
    barClass: 'bg-amber',
    dotClass: 'bg-amber',
  },
  {
    key: 'MEDIUM',
    label: 'Medium',
    barClass: 'bg-primary',
    dotClass: 'bg-primary',
  },
  {
    key: 'LOW',
    label: 'Low',
    barClass: 'bg-offline',
    dotClass: 'bg-offline',
  },
];

export function ShiftPulseCard({
  incidents,
  suppressedAlertCount,
  selectedSeverity,
  onFilterSeverity,
  onReviewCandidates,
  onAskShiftBriefing,
}: ShiftPulseCardProps) {
  const openItems = incidents.filter(
    (item) =>
      item.status !== 'RESOLVED' &&
      item.status !== 'CLOSED' &&
      item.status !== 'DISMISSED'
  );
  const counts: Record<IncidentSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };
  const criticalRacks = new Map<string, number>();

  for (const item of openItems) {
    counts[item.severity] += 1;
    if (item.severity === 'CRITICAL' && item.rack_id) {
      criticalRacks.set(
        item.rack_id,
        (criticalRacks.get(item.rack_id) ?? 0) + 1
      );
    }
  }

  const candidateCount = openItems.filter(
    (item) => item.status === 'CANDIDATE'
  ).length;
  const totalOpen = openItems.length;
  const topCriticalRack = [...criticalRacks.entries()].sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0];

  const summaryParts: string[] = [];
  if (counts.CRITICAL > 0) {
    summaryParts.push(
      topCriticalRack
        ? `${counts.CRITICAL} critical on ${topCriticalRack}`
        : `${counts.CRITICAL} critical active`
    );
  } else {
    summaryParts.push(
      totalOpen > 0
        ? `${totalOpen} active incident(s) in queue`
        : 'No active incidents in current view'
    );
  }
  if (candidateCount > 0) {
    summaryParts.push(`${candidateCount} candidate(s) awaiting triage`);
  }
  if (suppressedAlertCount > 0) {
    summaryParts.push(`${suppressedAlertCount} alert(s) suppressed`);
  }

  return (
    <section
      aria-label="Shift Pulse summary"
      className="flex min-w-0 flex-col justify-between gap-2.5 rounded-lg border border-border border-t-primary/50 bg-surface-1 px-4 py-3"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Shift Pulse
          </h2>
          <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            Current view
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {summaryParts.join(' · ')}.
        </p>
      </div>

      <div className="space-y-2">
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-surface-2"
          role="img"
          aria-label={`Severity distribution: ${counts.CRITICAL} critical, ${counts.HIGH} high, ${counts.MEDIUM} medium, ${counts.LOW} low`}
        >
          {totalOpen > 0
            ? SEVERITY_SEGMENTS.map((seg) => {
                const count = counts[seg.key];
                if (count === 0) return null;
                return (
                  <div
                    key={seg.key}
                    className={`${seg.barClass} transition-all duration-200`}
                    style={{ width: `${(count / totalOpen) * 100}%` }}
                  />
                );
              })
            : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SEVERITY_SEGMENTS.map((seg) => {
            const active = selectedSeverity === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterSeverity(active ? 'ALL' : seg.key)}
                className={`inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full border px-2 font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'border-primary/50 bg-primary/12 text-foreground'
                    : 'border-border bg-surface-2/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${seg.dotClass}`}
                  aria-hidden="true"
                />
                <span>{seg.label}</span>
                <strong className="text-foreground">{counts[seg.key]}</strong>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onReviewCandidates}
          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {candidateCount > 0
            ? `Review ${candidateCount} Candidate${candidateCount > 1 ? 's' : ''}`
            : 'View Active Queue'}
        </button>
        <button
          type="button"
          onClick={onAskShiftBriefing}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
          <span>Ask AI Shift Briefing</span>
        </button>
      </div>
    </section>
  );
}
