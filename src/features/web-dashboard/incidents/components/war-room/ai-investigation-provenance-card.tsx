'use client';

import { MessageSquarePlus, RefreshCw, ShieldCheck } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { AI_SRE_GUARDRAILS, type InvestigationReport } from '@/types/incident';
import {
  formatUtcTimestamp,
  formatWallClockMs,
  shortDigest,
} from '../../lib/incident-formatters';
import { InvestigationReportStatusBadge } from '../shared/incident-badges';

export function AiInvestigationProvenanceCard({
  activeReport,
  reports,
  canRetryInvestigation,
  canSubmitFeedback,
  isRetryingInvestigation,
  onSelectReport,
  onRetryInvestigation,
  onOpenFeedback,
}: {
  activeReport: InvestigationReport;
  reports: readonly InvestigationReport[];
  canRetryInvestigation: boolean;
  canSubmitFeedback: boolean;
  isRetryingInvestigation: boolean;
  onSelectReport: (_id: string) => void;
  onRetryInvestigation?: () => void;
  onOpenFeedback?: (_investigationId?: string | null) => void;
}) {
  const totalTokens =
    activeReport.cost.prompt_tokens + activeReport.cost.completion_tokens;
  const toolRatio = Math.min(
    1,
    activeReport.cost.tool_calls / AI_SRE_GUARDRAILS.MAX_TOOL_CALLS
  );
  const wallRatio = Math.min(
    1,
    activeReport.cost.wall_clock_ms / AI_SRE_GUARDRAILS.MAX_WALL_CLOCK_MS
  );

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded border border-neon-green/35 bg-neon-green/10 px-2 py-0.5 font-mono text-xs font-semibold text-neon-green">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span>READ-ONLY PROVENANCE</span>
          </span>
          {activeReport.status ? (
            <InvestigationReportStatusBadge status={activeReport.status} />
          ) : null}
          <span className="font-mono text-xs text-foreground">
            {activeReport.model}
          </span>
          {activeReport.graph_version ? (
            <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              graph:{shortDigest(activeReport.graph_version)}
            </span>
          ) : null}
          {activeReport.snapshot_id ? (
            <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              snap:{shortDigest(activeReport.snapshot_id)}
            </span>
          ) : null}
          {activeReport.release_id ? (
            <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              rel:{activeReport.release_id}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRetryInvestigation && onRetryInvestigation ? (
            <button
              type="button"
              disabled={isRetryingInvestigation}
              onClick={onRetryInvestigation}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
            >
              <RefreshCw
                className={`size-3.5 ${isRetryingInvestigation ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Retry AI</span>
            </button>
          ) : null}
          {canSubmitFeedback && onOpenFeedback ? (
            <button
              type="button"
              onClick={() => onOpenFeedback(activeReport.investigation_id)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-2.5 text-xs font-medium text-primary hover:bg-primary/15"
            >
              <MessageSquarePlus className="size-3.5" aria-hidden="true" />
              <span>Submit Feedback</span>
            </button>
          ) : null}
          {reports.length > 1 ? (
            <select
              aria-label="Select investigation report"
              value={activeReport.investigation_id}
              onChange={(e) => onSelectReport(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground"
            >
              {reports.map((rep, idx) => (
                <option key={rep.investigation_id} value={rep.investigation_id}>
                  Run #{reports.length - idx} · {rep.investigation_id}
                </option>
              ))}
            </select>
          ) : (
            <CopyableUserId value={activeReport.investigation_id} size="xs" />
          )}
        </div>
      </div>

      <div className="grid gap-3 border-t border-border pt-3 text-xs sm:grid-cols-3">
        <div className="space-y-1">
          <div className="flex justify-between font-mono tabular-nums">
            <span className="text-muted-foreground">Tool calls</span>
            <span className="text-foreground">
              {activeReport.cost.tool_calls} /{' '}
              {AI_SRE_GUARDRAILS.MAX_TOOL_CALLS}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full origin-left rounded-full bg-primary transition-transform duration-200"
              style={{ transform: `scaleX(${toolRatio})` }}
            />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-mono tabular-nums">
            <span className="text-muted-foreground">Wall clock</span>
            <span className="text-foreground">
              {formatWallClockMs(activeReport.cost.wall_clock_ms)} /{' '}
              {AI_SRE_GUARDRAILS.MAX_WALL_CLOCK_S}s
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full origin-left rounded-full bg-primary transition-transform duration-200"
              style={{ transform: `scaleX(${wallRatio})` }}
            />
          </div>
        </div>
        <div className="flex flex-col justify-between font-mono tabular-nums">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tokens (in/out)</span>
            <span className="text-foreground">
              {totalTokens.toLocaleString()}
            </span>
          </div>
          <div className="text-right text-muted-foreground">
            {formatUtcTimestamp(activeReport.generated_at)}
          </div>
        </div>
      </div>
    </div>
  );
}
