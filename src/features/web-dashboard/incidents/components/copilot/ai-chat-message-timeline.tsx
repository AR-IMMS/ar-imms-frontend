'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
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

let lastCopyAnnouncement = '';

function legacyCopyText(text: string): boolean {
  const previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand on restricted origins or denied permissions.
  }
  return legacyCopyText(text);
}

function CopyMarkdownButton({ markdown }: { markdown: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    const ok = await copyTextToClipboard(markdown);
    let message = ok ? 'Copied' : 'Copy failed';
    if (message === lastCopyAnnouncement) {
      message += '\u00A0';
    }
    lastCopyAnnouncement = message;
    setStatus(ok ? 'copied' : 'failed');
    setAnnouncement(message);
    timerRef.current = setTimeout(() => {
      setStatus('idle');
      setAnnouncement('');
    }, 2000);
  }, [markdown]);

  const toneClass =
    status === 'copied'
      ? 'border-neon-green/40 bg-neon-green/10 text-neon-green'
      : status === 'failed'
        ? 'border-critical/40 bg-critical/10 text-critical'
        : 'border-border bg-surface-2 text-muted-foreground hover:bg-surface-3 hover:text-foreground';

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={() => void handleCopy()}
        title="Copy response as Markdown"
        className={`inline-flex min-h-7 min-w-7 cursor-pointer items-center gap-1 rounded border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${toneClass}`}
      >
        {status === 'copied' ? (
          <Check className="size-3.5 shrink-0" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {status === 'copied'
            ? 'Copied'
            : status === 'failed'
              ? 'Copy failed'
              : 'Copy'}
        </span>
      </button>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </span>
  );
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
        const resolvedAnswerMarkdown = turn.answerMarkdown
          ? replaceAssetRefsInText(turn.answerMarkdown, assetNameMap)
          : '';
        const trimmedAnswerMarkdown = resolvedAnswerMarkdown.trim();
        const canCopyAnswer =
          Boolean(trimmedAnswerMarkdown) && !turn.isStreamingAnswer;
        const showActions =
          turn.status === 'COMPLETED' &&
          (Boolean(incidentId && canManageIncidents) || canManageScheduling);
        const showFooterActions = canCopyAnswer || showActions;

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

            {resolvedAnswerMarkdown ? (
              <AiMarkdownRenderer
                text={resolvedAnswerMarkdown}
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

            {showFooterActions ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canCopyAnswer ? (
                  <CopyMarkdownButton markdown={trimmedAnswerMarkdown} />
                ) : null}
                {showActions && incidentId && canManageIncidents ? (
                  <button
                    type="button"
                    onClick={() => onReviewTicketDraft(incidentId)}
                    className="inline-flex h-7 cursor-pointer items-center rounded border border-border bg-surface-2 px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Review Ticket Draft…
                  </button>
                ) : null}
                {showActions && canManageScheduling ? (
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
