'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Cpu, GitFork, Lock, ShieldCheck } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import {
  AI_SRE_GUARDRAILS,
  type IncidentDetail,
  type InvestigationChecklistDraftItem,
} from '@/types/incident';
import {
  formatConfidencePercent,
  formatStalenessSeconds,
  formatUtcTimestamp,
  formatWallClockMs,
  shortDigest,
} from '../../lib/incident-formatters';
import { AiChecklistDraftCard } from './ai-checklist-draft-card';

export function AiInvestigationTab({
  detail,
  canManageMaintenance,
  onJumpToAsset,
  onCreateMaintenanceFromDraft,
}: {
  detail: IncidentDetail;
  canManageMaintenance: boolean;
  onJumpToAsset: (_assetRef: string) => void;
  onCreateMaintenanceFromDraft?: (
    _items: InvestigationChecklistDraftItem[]
  ) => void;
}) {
  const reports = useMemo(
    () => [...detail.investigations].reverse(),
    [detail.investigations]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeReport =
    reports.find((r) => r.investigation_id === selectedId) ??
    reports[0] ??
    null;

  if (!activeReport) {
    const waiting =
      detail.status === 'OPEN' || detail.status === 'INVESTIGATING';
    return (
      <div className="rounded-lg border border-border bg-surface-1 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Cpu className="size-4 text-primary" aria-hidden="true" />
            <span>
              {waiting
                ? 'Read-Only AI SRE Investigation Dispatched'
                : 'No Investigation Report Recorded'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden="true" />
            READ-ONLY
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {waiting
            ? 'sre-agent is querying Prometheus, Loki, Tempo, and Asset Graph under bounded read-only limits (max 12 tool calls, 60s). Listening for investigation_ready over SSE…'
            : 'AI SRE investigation runs automatically once an Incident Candidate is confirmed by an operator (F3-BR-05).'}
        </p>
        {waiting ? (
          <div className="space-y-2 pt-1" aria-busy="true">
            <div className="h-10 animate-pulse rounded border border-border bg-surface-2" />
            <div className="h-24 animate-pulse rounded border border-border bg-surface-2" />
          </div>
        ) : null}
      </div>
    );
  }

  const sortedHypotheses = [...activeReport.hypotheses].sort(
    (a, b) => b.confidence - a.confidence
  );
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
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-surface-1 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded border border-neon-green/35 bg-neon-green/10 px-2 py-0.5 font-mono text-xs font-semibold text-neon-green">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>READ-ONLY PROVENANCE</span>
            </span>
            <span className="font-mono text-xs text-foreground">
              {activeReport.model}
            </span>
            {activeReport.graph_version ? (
              <span className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
                graph:{shortDigest(activeReport.graph_version)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {reports.length > 1 ? (
              <select
                aria-label="Select investigation report"
                value={activeReport.investigation_id}
                onChange={(e) => setSelectedId(e.target.value)}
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

        <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-3 text-xs">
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

      {activeReport.missing_data.length > 0 ? (
        <section
          role="region"
          aria-label="Missing or stale telemetry coverage"
          className="overflow-hidden rounded-lg border border-amber/45 bg-surface-1"
        >
          <header className="flex items-center justify-between gap-2 border-b border-amber/35 bg-amber/12 px-4 py-2 text-xs text-amber">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Telemetry Coverage Gaps (F3-BR-01: Staleness &gt;{' '}
                {AI_SRE_GUARDRAILS.STALE_THRESHOLD_S}s is NOT Healthy)
              </span>
            </div>
            <span className="font-mono tabular-nums">
              {activeReport.missing_data.length} gap(s)
            </span>
          </header>
          <div className="divide-y divide-border text-xs">
            {activeReport.missing_data.map((gap, index) => (
              <div
                key={`${gap.asset_ref}-${gap.signal}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 font-mono"
              >
                <span className="text-foreground">
                  {gap.asset_ref} · {gap.signal}
                </span>
                <span className="text-amber">
                  {gap.status}
                  {gap.staleness_s !== undefined && gap.staleness_s !== null
                    ? ` (${formatStalenessSeconds(gap.staleness_s)})`
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <DetailSection
        title="Ranked Root-Cause Hypotheses"
        icon={<Cpu className="size-3.5 text-primary" />}
        count={sortedHypotheses.length}
      >
        {sortedHypotheses.length === 0 ? (
          <p className="p-4 text-xs text-muted-foreground">
            No root-cause hypotheses met confidence threshold.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {sortedHypotheses.map((hyp, index) => (
              <article
                key={`${hyp.root_asset_ref}-${index}`}
                className="space-y-2.5 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToAsset(hyp.root_asset_ref)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-primary/35 bg-primary/10 px-2 py-0.5 font-mono font-semibold text-primary hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GitFork className="size-3" aria-hidden="true" />
                    <span>{hyp.root_asset_ref}</span>
                  </button>

                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full origin-left rounded-full bg-primary"
                        style={{
                          transform: `scaleX(${Math.max(0, Math.min(1, hyp.confidence))})`,
                        }}
                      />
                    </div>
                    <span className="font-semibold text-foreground">
                      {formatConfidencePercent(hyp.confidence)}
                    </span>
                  </div>
                </div>

                <p className="leading-relaxed text-foreground">{hyp.summary}</p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-muted-foreground">Evidence:</span>
                  {hyp.evidence_refs.map((ev) => (
                    <span
                      key={ev}
                      className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-muted-foreground"
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </DetailSection>

      <AiChecklistDraftCard
        items={activeReport.checklist_draft}
        hasTicket={Boolean(detail.ticket_id)}
        canManageMaintenance={canManageMaintenance}
        onCreateFromDraft={onCreateMaintenanceFromDraft}
      />
    </div>
  );
}
