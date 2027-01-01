'use client';

import { useState, type KeyboardEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AtSign } from 'lucide-react';
import { toast } from 'sonner';
import { ticketError } from '@/services/tickets/ticket-operation';
import {
  ticketService,
  type TicketPerson,
} from '@/services/tickets/ticket-service';
import type { TicketArticle, TicketTimelineEntry } from '@/types/ticket';
import {
  formatDateTime,
  formatRelativeTime,
  primaryButton,
  secondaryButton,
  userInitials,
} from '../lib/ticket-ui';
import { renderTextWithAssetChips } from './ticket-asset-pill';

export type TicketFeedItem =
  | { kind: 'article'; at: string; key: string; article: TicketArticle }
  | { kind: 'timeline'; at: string; key: string; entry: TicketTimelineEntry };

function formatChangeValue(
  field: string,
  value: string | number | boolean | null,
  priorities: readonly { id: number; label: string }[]
): string {
  if (value === null || value === undefined || value === '') return 'none';
  if (field === 'priority_id' && typeof value === 'number') {
    const found = priorities.find((p) => p.id === value);
    return found ? found.label : `#${value}`;
  }
  if (field === 'state' && typeof value === 'string') {
    if (value === 'NEW') return 'New';
    if (value === 'OPEN') return 'Open';
    if (value === 'PENDING') return 'Pending';
    if (value === 'CLOSED') return 'Closed';
  }
  return String(value);
}

function timelineSummary(
  entry: TicketTimelineEntry,
  priorities: readonly { id: number; label: string }[]
): string {
  const actorName = entry.actor?.display_name ?? 'System';
  if (entry.action === 'created') return `${actorName} created this ticket`;
  if (entry.action === 'closed') return `${actorName} closed this ticket`;
  if (entry.action === 'reopened') return `${actorName} reopened this ticket`;
  if (entry.action === 'archived') return `${actorName} archived this ticket`;
  if (entry.action === 'restored') return `${actorName} restored this ticket`;

  if (entry.changes.length > 0) {
    const parts = entry.changes.map((c) => {
      const label =
        c.field === 'priority_id'
          ? 'priority'
          : c.field === 'asset_ids'
            ? 'linked assets'
            : c.field === 'incident_id'
              ? 'linked incident'
              : c.field === 'business_owner_user_id'
                ? 'owner'
                : c.field === 'assignee_user_id'
                  ? 'assignee'
                  : c.field.replace(/_/g, ' ');
      const fromText = formatChangeValue(c.field, c.from, priorities);
      const toText = formatChangeValue(c.field, c.to, priorities);
      return `${label} from ${fromText} to ${toText}`;
    });
    return `${actorName} changed ${parts.join(', ')}`;
  }

  if (entry.action === 'status_changed') {
    return `${actorName} updated ticket status`;
  }
  if (entry.action === 'responsibilities_changed') {
    return `${actorName} updated ticket responsibilities`;
  }
  if (entry.action === 'links_changed') {
    return `${actorName} updated linked assets or incidents`;
  }
  return `${actorName} updated ticket information`;
}

export default function TicketDiscussionFeed({
  ticketId,
  userId,
  canWork,
  canManage,
  feedItems,
  linkedAssetNames,
  priorityCatalog,
  isLoading,
  isError,
  error,
  hasNextPage,
  isFetchingNextPage,
  articlePending,
  articleHasUnresolved,
  onRetry,
  onLoadMore,
  onSubmitComment,
}: {
  ticketId: number;
  userId?: string;
  canWork: boolean;
  canManage: boolean;
  feedItems: TicketFeedItem[];
  linkedAssetNames: readonly string[];
  priorityCatalog: readonly { id: number; label: string }[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  articlePending: boolean;
  articleHasUnresolved: boolean;
  onRetry: () => void;
  onLoadMore: () => void;
  onSubmitComment: (_body: string) => Promise<void>;
}) {
  const [commentBody, setCommentBody] = useState('');
  const [mentionPickerOpen, setMentionPickerOpen] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['tickets', 'mention-users', userId],
    queryFn: () => ticketService.responsibilityUsers(''),
    enabled: canWork && canManage && mentionPickerOpen,
    staleTime: 60_000,
    retry: false,
  });

  const mentionMutation = useMutation({
    mutationFn: (person: TicketPerson) =>
      ticketService.addMention(ticketId, person.id),
    onSuccess: (_res, person) => {
      const label = person.display_name || person.username;
      setCommentBody((prev) =>
        prev.endsWith(' ') || !prev ? `${prev}@${label} ` : `${prev} @${label} `
      );
      setMentionPickerOpen(false);
      toast.success(`Mentioned ${label}.`);
    },
    onError: (err) => toast.error(ticketError(err)),
  });

  const handleSendComment = async () => {
    const body = commentBody.trim();
    if (!body || articlePending || articleHasUnresolved) return;
    try {
      await onSubmitComment(body);
      setCommentBody('');
      toast.success('Update posted.');
    } catch (err) {
      toast.error(ticketError(err));
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSendComment();
    }
  };

  return (
    <section
      aria-label="Discussion and Updates"
      className="space-y-4 border-t border-border pt-5"
    >
      <h2 className="text-sm font-semibold text-foreground">
        Discussion &amp; Updates
      </h2>

      {isLoading ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">Loading discussion</span>
          <div className="h-16 animate-pulse rounded-lg bg-surface-1" />
          <div className="h-16 animate-pulse rounded-lg bg-surface-1" />
        </div>
      ) : isError ? (
        <p role="alert" className="text-xs text-critical">
          {ticketError(error)}{' '}
          <button type="button" className="underline" onClick={onRetry}>
            Retry
          </button>
        </p>
      ) : feedItems.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No updates or activity yet.
        </p>
      ) : (
        <ol className="space-y-3">
          {feedItems.map((item) => {
            if (item.kind === 'timeline') {
              return (
                <li
                  key={item.key}
                  className="flex items-center gap-2.5 px-2 text-xs text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-muted-foreground/60"
                  />
                  <span className="min-w-0 flex-1">
                    {timelineSummary(item.entry, priorityCatalog)}
                    {item.entry.note ? ` — “${item.entry.note}”` : ''}
                  </span>
                  <time
                    dateTime={item.entry.occurredAt}
                    title={formatDateTime(item.entry.occurredAt)}
                    className="shrink-0 whitespace-nowrap font-mono text-xs tabular-nums"
                  >
                    {formatRelativeTime(item.entry.occurredAt)}
                  </time>
                </li>
              );
            }

            const note = item.article;
            const authorName = note.author?.display_name ?? 'Team member';
            const roleLabel =
              note.author?.role === 'OPERATOR'
                ? 'Operator'
                : note.author?.role === 'TECHNICIAN'
                  ? 'Technician'
                  : note.internal
                    ? 'Internal'
                    : note.type;

            return (
              <li
                key={item.key}
                className="rounded-lg border border-border bg-surface-1 p-3.5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs font-semibold text-foreground">
                    {userInitials(authorName)}
                  </span>
                  <span className="font-semibold text-foreground">
                    {authorName}
                  </span>
                  <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                    {roleLabel}
                  </span>
                  <time
                    dateTime={note.createdAt}
                    title={formatDateTime(note.createdAt)}
                    className="ml-auto font-mono text-xs tabular-nums text-muted-foreground"
                  >
                    {formatRelativeTime(note.createdAt)}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
                  {note.body
                    ? renderTextWithAssetChips(note.body, linkedAssetNames)
                    : 'Text unavailable for this update.'}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      {hasNextPage ? (
        <button
          type="button"
          className={secondaryButton}
          disabled={isFetchingNextPage}
          onClick={onLoadMore}
        >
          Load more updates
        </button>
      ) : null}

      {canWork ? (
        <div className="rounded-lg border border-border bg-surface-1 p-3">
          <label htmlFor="ticket-update-composer" className="sr-only">
            Write an update
          </label>
          <textarea
            id="ticket-update-composer"
            rows={3}
            maxLength={4000}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            onKeyDown={handleComposerKeyDown}
            disabled={articlePending || articleHasUnresolved}
            placeholder="Write an update or mention a teammate…"
            className="w-full resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:opacity-60"
          />

          {mentionPickerOpen && canManage ? (
            <div className="mb-2 max-h-36 overflow-y-auto rounded-md border border-border bg-surface-2 p-1.5">
              {usersQuery.isPending ? (
                <p className="px-2 py-1 text-xs text-muted-foreground">
                  Loading teammates…
                </p>
              ) : (usersQuery.data?.items ?? []).length === 0 ? (
                <p className="px-2 py-1 text-xs text-muted-foreground">
                  No eligible teammates found.
                </p>
              ) : (
                (usersQuery.data?.items ?? []).map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => mentionMutation.mutate(person)}
                    className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-xs text-foreground hover:bg-surface-3"
                  >
                    <span>{person.display_name || person.username}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {person.role}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
            <div className="flex items-center gap-1.5">
              {canManage ? (
                <button
                  type="button"
                  onClick={() => setMentionPickerOpen((prev) => !prev)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <AtSign className="size-3.5" aria-hidden="true" />
                  <span>Mention</span>
                </button>
              ) : null}
            </div>
            <button
              type="button"
              disabled={
                !commentBody.trim() || articlePending || articleHasUnresolved
              }
              onClick={() => void handleSendComment()}
              className={primaryButton + ' h-8 px-3 text-xs'}
            >
              {articlePending ? 'Sending…' : 'Send update'}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
