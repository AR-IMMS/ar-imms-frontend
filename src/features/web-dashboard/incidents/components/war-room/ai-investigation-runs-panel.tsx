'use client';

import { Activity, AlertTriangle, Cpu, Lock, RefreshCw } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { IncidentDetail, InvestigationRun } from '@/types/incident';
import { formatUtcTimestamp } from '../../lib/incident-formatters';
import { InvestigationRunStatusBadge } from '../shared/incident-badges';

export function EmptyInvestigationState({
  detail,
  latestRun,
  canRetryInvestigation = false,
  isRetrying = false,
  onRetryInvestigation,
}: {
  detail: IncidentDetail;
  latestRun: InvestigationRun | null;
  canRetryInvestigation?: boolean;
  isRetrying?: boolean;
  onRetryInvestigation?: () => void;
}) {
  const isRunFailed =
    latestRun?.status === 'FAILED' || latestRun?.status === 'TIMED_OUT';
  const isRunActive =
    latestRun?.status === 'REQUESTED' || latestRun?.status === 'RUNNING';
  const waiting = isRunActive || detail.status === 'INVESTIGATING';
  const awaitingDispatch = detail.status === 'OPEN' && !latestRun;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
          {isRunFailed ? (
            <AlertTriangle
              className="size-4 text-critical"
              aria-hidden="true"
            />
          ) : (
            <Cpu className="size-4 text-primary" aria-hidden="true" />
          )}
          <span>
            {isRunFailed
              ? `AI SRE Investigation ${latestRun.status === 'TIMED_OUT' ? 'Timed Out' : 'Failed'}`
              : waiting
                ? 'Read-Only AI SRE Investigation In Progress'
                : awaitingDispatch
                  ? 'Incident Confirmed (OPEN) — Awaiting AI SRE Dispatch'
                  : 'No Investigation Report Recorded'}
          </span>
          {latestRun ? (
            <InvestigationRunStatusBadge status={latestRun.status} />
          ) : null}
        </div>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden="true" />
          READ-ONLY
        </span>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {isRunFailed
          ? 'The latest bounded read-only investigation run terminated without submitting a report. Review the failure code below and continue operator triage using Live Alerts and Blast Radius.'
          : waiting
            ? 'sre-agent is querying Prometheus, Loki, Tempo, and Asset Graph under bounded read-only limits (max 12 tool calls, 60s). Listening for investigation updates over SSE…'
            : awaitingDispatch
              ? 'Core returned OPEN after confirmation. When auto-investigation is enabled, the incident transitions asynchronously to INVESTIGATING and dispatches the read-only sre-agent.'
              : 'AI SRE investigation runs automatically once an Incident Candidate is confirmed by an operator (F3-BR-05) with auto-investigation enabled.'}
      </p>

      {isRunFailed && latestRun.failure_code ? (
        <div
          role="alert"
          className="rounded border border-critical/35 bg-critical/10 px-3 py-2 font-mono text-xs text-critical"
        >
          failure_code: {latestRun.failure_code}
        </div>
      ) : null}

      {canRetryInvestigation && onRetryInvestigation ? (
        <div className="pt-1">
          <button
            type="button"
            disabled={isRetrying}
            onClick={onRetryInvestigation}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRetrying ? 'Queueing…' : 'Retry AI Investigation'}</span>
          </button>
        </div>
      ) : null}

      {waiting && !isRunFailed ? (
        <div className="space-y-2 pt-1" aria-busy="true">
          <div className="h-10 animate-pulse rounded border border-border bg-surface-2" />
          <div className="h-24 animate-pulse rounded border border-border bg-surface-2" />
        </div>
      ) : null}
    </div>
  );
}

export function AiInvestigationRunsPanel({
  runs,
}: {
  runs: readonly InvestigationRun[];
}) {
  if (runs.length === 0) {
    return null;
  }

  const orderedRuns = [...runs].sort((a, b) =>
    b.requested_at.localeCompare(a.requested_at)
  );

  return (
    <DetailSection
      title="AI SRE Investigation Runs"
      icon={<Activity className="size-3.5 text-primary" />}
      count={orderedRuns.length}
    >
      <div className="divide-y divide-border text-xs">
        {orderedRuns.map((run) => {
          const isFailed =
            run.status === 'FAILED' || run.status === 'TIMED_OUT';

          return (
            <div
              key={run.investigation_id}
              className="flex flex-col gap-2 px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <InvestigationRunStatusBadge status={run.status} />
                  <CopyableUserId value={run.investigation_id} size="xs" />
                </div>

                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-muted-foreground">
                  <span>Requested: {formatUtcTimestamp(run.requested_at)}</span>
                  <span>
                    {run.completed_at
                      ? `Completed: ${formatUtcTimestamp(run.completed_at)}`
                      : isFailed
                        ? 'Ended without report'
                        : 'In progress'}
                  </span>
                </div>
              </div>

              {run.failure_code ? (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded border border-critical/35 bg-critical/10 px-2.5 py-1.5 font-mono text-xs text-critical"
                >
                  <AlertTriangle
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>failure_code: {run.failure_code}</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </DetailSection>
  );
}
