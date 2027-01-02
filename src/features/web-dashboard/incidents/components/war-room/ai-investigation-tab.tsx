'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Cpu, GitFork } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import {
  AI_SRE_GUARDRAILS,
  type IncidentDetail,
  type InvestigationChecklistDraftItem,
} from '@/types/incident';
import {
  formatConfidencePercent,
  formatStalenessSeconds,
} from '../../lib/incident-formatters';
import { AiChecklistDraftCard } from './ai-checklist-draft-card';
import { AiInvestigationEvidenceSections } from './ai-investigation-evidence-sections';
import { AiInvestigationProvenanceCard } from './ai-investigation-provenance-card';
import {
  AiInvestigationRunsPanel,
  EmptyInvestigationState,
} from './ai-investigation-runs-panel';

export function AiInvestigationTab({
  detail,
  canManageMaintenance,
  canRetryInvestigation = false,
  canSubmitFeedback = false,
  isRetryingInvestigation = false,
  maintenanceUnavailable = false,
  onJumpToAsset,
  onRetryInvestigation,
  onOpenFeedback,
  onCreateMaintenanceFromDraft,
}: {
  detail: IncidentDetail;
  canManageMaintenance: boolean;
  canRetryInvestigation?: boolean;
  canSubmitFeedback?: boolean;
  isRetryingInvestigation?: boolean;
  maintenanceUnavailable?: boolean;
  onJumpToAsset: (_assetRef: string) => void;
  onRetryInvestigation?: () => void;
  onOpenFeedback?: (_investigationId?: string | null) => void;
  onCreateMaintenanceFromDraft?: (
    _items: InvestigationChecklistDraftItem[]
  ) => void;
}) {
  const reports = useMemo(
    () => [...detail.investigations].reverse(),
    [detail.investigations]
  );
  const runs = useMemo(
    () =>
      [...(detail.investigation_runs ?? [])].sort((a, b) =>
        b.requested_at.localeCompare(a.requested_at)
      ),
    [detail.investigation_runs]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeReport =
    reports.find((r) => r.investigation_id === selectedId) ??
    reports[0] ??
    null;

  if (!activeReport) {
    return (
      <div className="space-y-4">
        <EmptyInvestigationState
          detail={detail}
          latestRun={runs[0] ?? null}
          canRetryInvestigation={canRetryInvestigation}
          isRetrying={isRetryingInvestigation}
          onRetryInvestigation={onRetryInvestigation}
        />
        <AiInvestigationRunsPanel runs={runs} />
      </div>
    );
  }

  const sortedHypotheses = [...activeReport.hypotheses].sort(
    (a, b) => b.confidence - a.confidence
  );

  return (
    <div className="space-y-4">
      <AiInvestigationProvenanceCard
        activeReport={activeReport}
        reports={reports}
        canRetryInvestigation={canRetryInvestigation}
        canSubmitFeedback={canSubmitFeedback}
        isRetryingInvestigation={isRetryingInvestigation}
        onSelectReport={setSelectedId}
        onRetryInvestigation={onRetryInvestigation}
        onOpenFeedback={onOpenFeedback}
      />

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

      <AiInvestigationEvidenceSections
        report={activeReport}
        onJumpToAsset={onJumpToAsset}
      />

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
        maintenanceUnavailable={maintenanceUnavailable}
        onCreateFromDraft={onCreateMaintenanceFromDraft}
      />

      <AiInvestigationRunsPanel runs={runs} />
    </div>
  );
}
