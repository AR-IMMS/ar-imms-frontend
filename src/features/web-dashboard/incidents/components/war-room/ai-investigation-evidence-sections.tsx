'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Copy,
  FileText,
  GitFork,
} from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import type { InvestigationReport } from '@/types/incident';
import {
  formatConfidencePercent,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';

function isSafeHttpUrl(raw?: string | null): raw is string {
  if (!raw) return false;
  return raw.startsWith('https://') || raw.startsWith('http://');
}

export function AiInvestigationEvidenceSections({
  report,
  onJumpToAsset,
}: {
  report: InvestigationReport;
  onJumpToAsset: (_assetRef: string) => void;
}) {
  const [copiedWorklog, setCopiedWorklog] = useState(false);

  const showAbstain =
    report.rag_abstained === true || report.status === 'abstain';
  const timeline = report.timeline ?? [];
  const citations = report.citations ?? [];

  const handleCopyWorklog = async () => {
    if (!report.worklog_draft) return;
    try {
      await navigator.clipboard.writeText(report.worklog_draft);
      setCopiedWorklog(true);
      window.setTimeout(() => setCopiedWorklog(false), 1200);
    } catch {
      setCopiedWorklog(false);
    }
  };

  return (
    <div className="space-y-4">
      {showAbstain ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 px-4 py-3 text-xs text-critical"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="space-y-0.5 leading-relaxed">
            <p className="font-semibold">
              {report.status === 'abstain'
                ? 'AI SRE Abstained from Automated RCA'
                : 'RAG Retrieval Abstained'}
            </p>
            {report.abstain_reason ? (
              <p className="text-foreground/90">{report.abstain_reason}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {report.summary ? (
        <DetailSection
          title="Executive Summary"
          icon={<FileText className="size-3.5 text-primary" />}
        >
          <p className="p-4 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
            {report.summary}
          </p>
        </DetailSection>
      ) : null}

      {timeline.length > 0 ? (
        <DetailSection
          title="Signal Timeline"
          icon={<Clock className="size-3.5 text-primary" />}
          count={timeline.length}
        >
          <div className="divide-y divide-border text-xs">
            {timeline.map((entry, idx) => (
              <div
                key={`${entry.asset_ref}-${entry.signal_name}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs uppercase text-muted-foreground">
                      {entry.signal_type}
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {entry.signal_name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToAsset(entry.asset_ref)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-primary hover:bg-primary/15"
                    >
                      <GitFork className="size-3" aria-hidden="true" />
                      <span>{entry.asset_ref}</span>
                    </button>
                  </div>
                  <p className="text-muted-foreground">{entry.deviation}</p>
                </div>

                <div className="shrink-0 text-right font-mono tabular-nums">
                  <div className="font-semibold text-foreground">
                    {formatConfidencePercent(entry.score)}
                  </div>
                  <div className="text-muted-foreground">
                    {formatUtcTimestamp(entry.onset_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DetailSection>
      ) : null}

      {citations.length > 0 ? (
        <DetailSection
          title="RAG Citations"
          icon={<BookOpen className="size-3.5 text-primary" />}
          count={citations.length}
        >
          <div className="divide-y divide-border text-xs">
            {citations.map((cit, idx) => (
              <div
                key={`${cit.doc_id}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-medium text-foreground">
                    {cit.title || cit.doc_id}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-muted-foreground">
                    <span>{cit.doc_id}</span>
                    {isSafeHttpUrl(cit.source_uri) ? (
                      <a
                        href={cit.source_uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-2"
                      >
                        Source
                      </a>
                    ) : cit.source_uri ? (
                      <span>{cit.source_uri}</span>
                    ) : null}
                  </div>
                </div>
                {typeof cit.score === 'number' ? (
                  <span className="font-mono tabular-nums text-muted-foreground">
                    score {cit.score.toFixed(2)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </DetailSection>
      ) : null}

      {report.worklog_draft ? (
        <DetailSection
          title="Worklog Draft"
          icon={<FileText className="size-3.5 text-primary" />}
          rightSlot={
            <button
              type="button"
              onClick={() => void handleCopyWorklog()}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-foreground hover:bg-surface-3"
            >
              {copiedWorklog ? (
                <>
                  <Check
                    className="size-3.5 text-neon-green"
                    aria-hidden="true"
                  />
                  <span className="text-neon-green">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          }
        >
          <pre className="custom-scrollbar overflow-x-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-foreground">
            {report.worklog_draft}
          </pre>
        </DetailSection>
      ) : null}
    </div>
  );
}
