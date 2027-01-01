'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Globe,
  Link2,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { AiChatTimelineTurn, AiToolCardState } from '@/types/ai-chat';
import {
  replaceAssetRefsInText,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import { AiMarkdownRenderer } from './ai-markdown-renderer';
import { resolveCitationLink } from './ai-markdown-utils';

interface AiChatMessageTimelineProps {
  turns: AiChatTimelineTurn[];
  canManageIncidents: boolean;
  canManageScheduling: boolean;
  activeIncidentId: string | null;
  activeAssetRef: string | null;
  assetNameMap?: AssetNameMap;
  onReviewTicketDraft: (_incidentId: string) => void;
  onRequestScheduleProposal: (
    _incidentId: string | null,
    _assetRef: string | null
  ) => void;
}

function ToolCallCard({ card }: { card: AiToolCardState }) {
  const argPreview = JSON.stringify(card.args_preview ?? {}, null, 2);
  const hasArgs = Object.keys(card.args_preview ?? {}).length > 0;
  const Icon =
    card.status === 'running'
      ? Loader2
      : card.status === 'done'
        ? CheckCircle2
        : XCircle;
  const iconClass =
    card.status === 'running'
      ? 'animate-spin text-primary'
      : card.status === 'done'
        ? 'text-neon-green'
        : 'text-critical';

  return (
    <details className="group rounded-md border border-border bg-surface-2/80 text-xs">
      <summary className="flex cursor-pointer list-none items-start gap-2 px-2.5 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Icon
          className={`mt-0.5 size-3.5 shrink-0 ${iconClass}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
            <span className="truncate">{card.tool}</span>
            {card.duration_ms !== null ? (
              <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
                {card.duration_ms}ms
              </span>
            ) : null}
          </div>
          {card.result_summary ? (
            <p className="truncate text-[11px] text-muted-foreground">
              {card.result_summary}
            </p>
          ) : null}
        </div>
        {hasArgs ? (
          <ChevronRight
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90"
            aria-hidden="true"
          />
        ) : null}
      </summary>
      {hasArgs ? (
        <pre className="custom-scrollbar max-h-36 overflow-auto border-t border-border/70 bg-background/70 px-2.5 py-2 font-mono text-[11px] text-muted-foreground">
          {argPreview}
        </pre>
      ) : null}
    </details>
  );
}

export function AiChatMessageTimeline({
  turns,
  canManageIncidents,
  canManageScheduling,
  activeIncidentId,
  activeAssetRef,
  assetNameMap = {},
  onReviewTicketDraft,
  onRequestScheduleProposal,
}: AiChatMessageTimelineProps) {
  return (
    <div className="space-y-4">
      {turns.map((turn) => {
        const incidentId = turn.contextIncidentId ?? activeIncidentId;
        const assetRef = turn.contextAssetRef ?? activeAssetRef;
        const isFinished =
          turn.status === 'COMPLETED' || turn.status === 'FAILED';
        const showActions =
          turn.status === 'COMPLETED' &&
          (Boolean(incidentId && canManageIncidents) || canManageScheduling);

        return (
          <div key={turn.run_id} className="space-y-2.5">
            {turn.userMessage ? (
              <div className="ml-6 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-foreground">
                {turn.userMessage}
              </div>
            ) : null}

            {turn.thinkingText ? (
              <details className="group rounded-md border border-border/80 bg-background/80 text-xs">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <ChevronRight
                    className="size-3.5 transition-transform duration-150 group-open:rotate-90"
                    aria-hidden="true"
                  />
                  <span>
                    Thinking
                    {turn.thinkingDurationMs !== null
                      ? ` · ${(turn.thinkingDurationMs / 1000).toFixed(1)}s`
                      : ''}
                  </span>
                </summary>
                <p className="border-t border-border/60 px-2.5 py-2 text-[11px] italic leading-relaxed text-muted-foreground">
                  {turn.thinkingText}
                </p>
              </details>
            ) : null}

            {turn.toolCards.length > 0 ? (
              <div className="space-y-1.5">
                {turn.toolCards.map((card) => (
                  <ToolCallCard key={card.call_id} card={card} />
                ))}
              </div>
            ) : null}

            {!isFinished &&
            !turn.thinkingText &&
            turn.toolCards.length === 0 &&
            !turn.answerMarkdown ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2
                  className="size-3.5 animate-spin text-primary"
                  aria-hidden="true"
                />
                <span>Analyzing request…</span>
              </div>
            ) : null}

            {turn.answerMarkdown ? (
              <AiMarkdownRenderer
                text={replaceAssetRefsInText(turn.answerMarkdown, assetNameMap)}
                streaming={turn.isStreamingAnswer}
              />
            ) : null}

            {turn.answerStatus === 'degraded' ||
            turn.answerStatus === 'abstain' ? (
              <p className="flex items-center gap-1.5 rounded border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-[11px] text-amber">
                <AlertTriangle
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {turn.answerStatus === 'abstain'
                    ? 'Insufficient verified evidence to answer conclusively.'
                    : 'Partial response — some upstream sources or LLM synthesis were unavailable.'}
                </span>
              </p>
            ) : null}

            {turn.missingData.length > 0 ? (
              <p className="font-mono text-[11px] text-amber">
                Missing telemetry: {turn.missingData.join(', ')}
              </p>
            ) : null}

            {turn.citations.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sources ({turn.citations.length})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {turn.citations.map((cit, idx) => {
                    const resolved = resolveCitationLink(cit);
                    const key = `${cit.source_uri ?? cit.doc_id ?? cit.title ?? idx}`;
                    const displayLabel = replaceAssetRefsInText(
                      resolved.label,
                      assetNameMap
                    );

                    if (resolved.kind === 'web' && resolved.href) {
                      return (
                        <a
                          key={key}
                          href={resolved.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={resolved.href}
                          className="inline-flex max-w-[230px] items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] text-foreground/90 transition-colors hover:border-primary/50 hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Globe
                            className="size-3 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            {resolved.domain ?? displayLabel}
                          </span>
                          <ArrowUpRight
                            className="size-3 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </a>
                      );
                    }

                    if (resolved.href) {
                      return (
                        <Link
                          key={key}
                          href={resolved.href}
                          title={displayLabel}
                          className="inline-flex max-w-[240px] items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] text-foreground/90 transition-colors hover:border-primary/50 hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Link2
                            className="size-3 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate">{displayLabel}</span>
                        </Link>
                      );
                    }

                    return (
                      <span
                        key={key}
                        title={cit.title ?? cit.doc_id ?? undefined}
                        className="inline-flex max-w-[220px] items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 font-mono text-[11px] text-muted-foreground"
                      >
                        <BookOpen
                          className="size-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{displayLabel}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {turn.error ? (
              <p
                role="alert"
                className="rounded-md border border-critical/40 bg-critical/10 px-2.5 py-2 text-xs text-critical"
              >
                {turn.error}
              </p>
            ) : null}

            {showActions ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {incidentId && canManageIncidents ? (
                  <button
                    type="button"
                    onClick={() => onReviewTicketDraft(incidentId)}
                    className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2 px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Review Ticket Draft…
                  </button>
                ) : null}
                {canManageScheduling ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRequestScheduleProposal(incidentId, assetRef)
                    }
                    className="inline-flex h-7 cursor-pointer items-center rounded border border-primary/45 bg-primary/10 px-2.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Request Schedule Proposal…
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
