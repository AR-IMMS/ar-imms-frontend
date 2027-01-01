'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, Send, Sparkles, X } from 'lucide-react';
import type {
  AiChatSession,
  AiChatStreamConnectionState,
  AiChatTimelineTurn,
} from '@/types/ai-chat';
import {
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import { AiChatMessageTimeline } from './ai-chat-message-timeline';

interface AiSreCopilotDrawerProps {
  isOpen: boolean;
  sessions: AiChatSession[];
  activeSessionId: string | null;
  turns: AiChatTimelineTurn[];
  streamState: AiChatStreamConnectionState;
  isSending: boolean;
  lastCompletedAnnouncement: string;
  contextIncidentId: string | null;
  contextAssetRef: string | null;
  assetNameMap?: AssetNameMap;
  canManageIncidents: boolean;
  canManageScheduling: boolean;
  onClose: () => void;
  onClearContext: () => void;
  onSelectSession: (_sessionId: string) => void;
  onNewChat: () => void;
  onSendMessage: (_message: string) => void;
  onReviewTicketDraft: (_incidentId: string) => void;
  onRequestScheduleProposal: (
    _incidentId: string | null,
    _assetRef: string | null
  ) => void;
}

const STREAM_STATE_META: Record<
  AiChatStreamConnectionState,
  { label: string; dotClass: string }
> = {
  idle: { label: 'Ready', dotClass: 'bg-offline' },
  connecting: { label: 'Connecting', dotClass: 'bg-amber' },
  live: { label: 'Stream Live', dotClass: 'bg-neon-green' },
  reconnecting: { label: 'Reconnecting', dotClass: 'bg-amber' },
  closed: { label: 'Offline', dotClass: 'bg-critical' },
};

const STARTER_PROMPTS = [
  'Summarize active critical incidents and suggest triage priority',
  'List incidents on this node over the past 30 days',
  'Find matching runbooks and check missing telemetry',
] as const;

export function AiSreCopilotDrawer({
  isOpen,
  sessions,
  activeSessionId,
  turns,
  streamState,
  isSending,
  lastCompletedAnnouncement,
  contextIncidentId,
  contextAssetRef,
  assetNameMap = {},
  canManageIncidents,
  canManageScheduling,
  onClose,
  onClearContext,
  onSelectSession,
  onNewChat,
  onSendMessage,
  onReviewTicketDraft,
  onRequestScheduleProposal,
}: AiSreCopilotDrawerProps) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !e.defaultPrevented &&
        !document.querySelector('dialog[open]')
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 160) {
      el.scrollTop = el.scrollHeight;
    }
  }, [turns]);

  if (!isOpen) {
    return null;
  }

  const streamMeta = STREAM_STATE_META[streamState];
  const resolvedContextAsset = contextAssetRef
    ? resolveAssetDisplayName(contextAssetRef, assetNameMap).label
    : null;
  const contextLabel = [contextIncidentId, resolvedContextAsset]
    .filter(Boolean)
    .join(' · ');

  const submitPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    onSendMessage(trimmed);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitPrompt(draft);
  };

  return (
    <aside
      aria-label="AI SRE Copilot"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[440px] flex-col border-l border-border bg-surface-1 shadow-xl xl:static xl:z-auto xl:w-[clamp(380px,34vw,460px)] xl:shrink-0 xl:shadow-none"
    >
      <div className="shrink-0 space-y-2 border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles
            className="size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            AI SRE Copilot
          </h2>
          <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
            <span
              className={`size-1.5 rounded-full ${streamMeta.dotClass}`}
              aria-hidden="true"
            />
            <span>{streamMeta.label}</span>
          </span>
          <span className="rounded border border-neon-green/40 bg-neon-green/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neon-green">
            Read-Only
          </span>
          <button
            type="button"
            aria-label="Close AI SRE Copilot"
            onClick={onClose}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Select AI chat session"
            value={activeSessionId ?? ''}
            onChange={(e) => {
              if (e.target.value) {
                onSelectSession(e.target.value);
              }
            }}
            className="h-7 min-w-0 max-w-[170px] flex-1 truncate rounded border border-input bg-surface-2 px-2 font-mono text-[11px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">New session…</option>
            {sessions.map((s) => (
              <option key={s.session_id} value={s.session_id}>
                {s.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-2 px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3" aria-hidden="true" />
            <span>New Chat</span>
          </button>

          {contextLabel ? (
            <button
              type="button"
              onClick={onClearContext}
              aria-label={`Remove context ${contextLabel}`}
              className="inline-flex h-7 max-w-full cursor-pointer items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2 font-mono text-[11px] text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="truncate">{contextLabel}</span>
              <X className="size-3 shrink-0" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="custom-scrollbar flex-1 min-h-0 overflow-auto px-3.5 py-3"
      >
        {turns.length === 0 ? (
          <div className="space-y-3 py-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Ask read-only questions about incident history, Prometheus
              metrics, Loki logs, Tempo traces, blast radius, or runbooks.
            </p>
            <div className="space-y-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitPrompt(prompt)}
                  className="block w-full cursor-pointer rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left text-xs text-foreground/90 transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <AiChatMessageTimeline
            turns={turns}
            canManageIncidents={canManageIncidents}
            canManageScheduling={canManageScheduling}
            activeIncidentId={contextIncidentId}
            activeAssetRef={contextAssetRef}
            assetNameMap={assetNameMap}
            onReviewTicketDraft={onReviewTicketDraft}
            onRequestScheduleProposal={onRequestScheduleProposal}
          />
        )}
      </div>

      <div aria-live="polite" className="sr-only">
        {lastCompletedAnnouncement}
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 space-y-1.5 border-t border-border bg-surface-1 px-3.5 py-2.5"
      >
        <div className="flex items-end gap-2">
          <label htmlFor="ai-sre-composer" className="sr-only">
            Message AI SRE Copilot
          </label>
          <textarea
            id="ai-sre-composer"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitPrompt(draft);
              }
            }}
            placeholder="Ask about incidents, metrics, or runbooks…"
            className="min-h-[42px] flex-1 resize-none rounded-md border border-input bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            aria-label="Send message to AI SRE Copilot"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </div>
        <p className="font-mono text-[10px] text-muted-foreground">
          Advisory only (BR-09) · Human review required
        </p>
      </form>
    </aside>
  );
}
