'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Plus, Tag, X } from 'lucide-react';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/react-query/query-keys';
import { ticketError } from '@/services/tickets/ticket-operation';
import { ticketService } from '@/services/tickets/ticket-service';
import type { Ticket, TicketAction, TicketLinks } from '@/types/ticket';
import {
  formatDateTime,
  humanStateLabel,
  statusTone,
  userInitials,
} from '../lib/ticket-ui';
import { renderTextWithAssetChips } from './ticket-asset-pill';
import TicketPriorityIcon from './ticket-priority-icon';

function severityDotClass(severity: string): string {
  const upper = severity.toUpperCase();
  if (upper === 'CRITICAL') return 'bg-critical';
  if (upper === 'HIGH') return 'bg-amber';
  if (upper === 'MEDIUM') return 'bg-primary';
  return 'bg-muted-foreground';
}

export default function TicketDetailInspectorRail({
  ticket,
  linksData,
  priority,
  assigneeLabel,
  ownerLabel,
  canManage,
  canWork,
  resolvedIncidentTitle,
  incidentHighlightNames,
  affectedAssetsCard,
  onOpenEditor,
}: {
  ticket: Ticket;
  linksData?: TicketLinks;
  priority: {
    label: string;
    tone: 'green' | 'cyan' | 'amber' | 'critical' | 'neutral';
    badge: string;
  };
  assigneeLabel: string;
  ownerLabel: string;
  canManage: boolean;
  canWork: boolean;
  resolvedIncidentTitle: string;
  incidentHighlightNames: readonly string[];
  affectedAssetsCard: ReactNode;
  onOpenEditor: (_action: TicketAction) => void;
}) {
  const cache = useQueryClient();
  const [tagInputOpen, setTagInputOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [pendingRemoveTag, setPendingRemoveTag] = useState<string | null>(null);
  const tags = ticket.tags ?? [];

  const tagsMutation = useMutation({
    mutationFn: (nextTags: string[]) =>
      ticketService.setTags(ticket.id, nextTags),
    onSuccess: () => {
      setNewTag('');
      setTagInputOpen(false);
      toast.success('Labels updated.');
      void cache.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
    onError: (err) => toast.error(ticketError(err)),
    onSettled: () => setPendingRemoveTag(null),
  });

  const handleAddTag = () => {
    const normalized = newTag.trim().toLowerCase().replace(/\s+/g, '-');
    if (!normalized || tags.includes(normalized) || tagsMutation.isPending) {
      return;
    }
    tagsMutation.mutate([...tags, normalized]);
  };

  const handleRemoveTag = (tag: string) => {
    if (tagsMutation.isPending) return;
    setPendingRemoveTag(tag);
    tagsMutation.mutate(tags.filter((t) => t !== tag));
  };

  return (
    <aside className="min-w-0 space-y-4">
      <div className="hidden xl:block">{affectedAssetsCard}</div>

      <section className="rounded-lg border border-border bg-surface-1 p-4">
        <h2 className="mb-3 text-xs font-semibold text-foreground">
          Properties
        </h2>
        <dl className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${statusTone[ticket.state ?? 'CLOSED']}`}
              >
                {humanStateLabel(ticket.state, ticket.stateId)}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Priority</dt>
            <dd>
              <button
                type="button"
                disabled={!canManage}
                onClick={() => canManage && onOpenEditor('update')}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${priority.badge} ${canManage ? 'cursor-pointer hover:brightness-110' : 'cursor-default'}`}
              >
                <TicketPriorityIcon tone={priority.tone} />
                {priority.label}
              </button>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Assignee</dt>
            <dd className="min-w-0">
              <button
                type="button"
                disabled={!canManage}
                onClick={() => canManage && onOpenEditor('responsibilities')}
                className={`inline-flex max-w-full items-center gap-1.5 rounded px-1 py-0.5 text-foreground ${canManage ? 'cursor-pointer hover:bg-surface-2' : 'cursor-default'}`}
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs text-muted-foreground">
                  {userInitials(assigneeLabel)}
                </span>
                <span className="truncate font-medium">{assigneeLabel}</span>
              </button>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Owner</dt>
            <dd className="inline-flex max-w-[180px] items-center gap-1.5 text-foreground">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs text-muted-foreground">
                {userInitials(ownerLabel)}
              </span>
              <span className="truncate font-medium">{ownerLabel}</span>
            </dd>
          </div>
          <div className="space-y-1.5 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1 text-muted-foreground">
                <Tag className="size-3" aria-hidden="true" />
                <span>Labels</span>
              </dt>
              {canWork ? (
                <button
                  type="button"
                  onClick={() => setTagInputOpen((prev) => !prev)}
                  className="cursor-pointer text-xs font-medium text-primary hover:underline"
                >
                  {tagInputOpen ? 'Done' : '+ Add'}
                </button>
              ) : null}
            </div>
            <dd className="flex flex-wrap gap-1.5">
              {tags.length > 0 ? (
                tags.map((tag) => {
                  const removing =
                    tagsMutation.isPending && pendingRemoveTag === tag;
                  return (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-foreground transition-opacity ${removing ? 'opacity-50' : ''}`}
                    >
                      <span>{tag}</span>
                      {canWork ? (
                        <button
                          type="button"
                          disabled={tagsMutation.isPending}
                          aria-label={'Remove label ' + tag}
                          onClick={() => handleRemoveTag(tag)}
                          className="cursor-pointer text-muted-foreground hover:text-critical disabled:cursor-wait"
                        >
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  );
                })
              ) : (
                <span className="text-muted-foreground">No labels</span>
              )}
            </dd>
            {tagInputOpen && canWork ? (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={newTag}
                  disabled={tagsMutation.isPending}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  maxLength={40}
                  placeholder="e.g. api-latency"
                  className="h-7 min-w-0 flex-1 rounded border border-input bg-surface-2 px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={!newTag.trim() || tagsMutation.isPending}
                  onClick={handleAddTag}
                  className="inline-flex h-7 cursor-pointer items-center rounded bg-primary px-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {tagsMutation.isPending && !pendingRemoveTag
                    ? 'Saving…'
                    : 'Add'}
                </button>
              </div>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <dt className="text-muted-foreground">Updated</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {formatDateTime(ticket.updatedAt)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-border bg-surface-1 p-4">
        <h2 className="mb-3 text-xs font-semibold text-foreground">
          Linked Incident
        </h2>
        {linksData?.incident ? (
          <Link
            href={`/incidents/${encodeURIComponent(linksData.incident.id)}`}
            className="block rounded-md border border-border bg-surface-2 p-3 transition-colors hover:border-primary/40"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-foreground">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${severityDotClass(linksData.incident.severity)}`}
                />
                <span>{linksData.incident.severity}</span>
              </span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <p className="mt-1.5 break-words text-xs font-medium leading-relaxed text-foreground">
              {renderTextWithAssetChips(
                resolvedIncidentTitle,
                incidentHighlightNames
              )}
            </p>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {linksData.incident.status}
            </p>
          </Link>
        ) : linksData?.incidentId ? (
          <Link
            href={`/incidents/${encodeURIComponent(linksData.incidentId)}`}
            className="flex items-center justify-between rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-xs text-primary hover:border-primary/40"
          >
            <span className="truncate">{linksData.incidentId}</span>
            <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        ) : (
          <p className="text-xs text-muted-foreground">No incident linked.</p>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface-1 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-foreground">Maintenance</h2>
          {canWork ? (
            <Link
              href="/maintenance"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Schedule</span>
            </Link>
          ) : null}
        </div>
        {linksData?.maintenanceActivities &&
        linksData.maintenanceActivities.length > 0 ? (
          <ul className="space-y-2">
            {linksData.maintenanceActivities.map((act) => (
              <li key={act.id}>
                <Link
                  href={`/maintenance?activityId=${encodeURIComponent(act.id)}`}
                  className="block rounded-md border border-border bg-surface-2 px-3 py-2 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-foreground">
                      {act.title}
                    </span>
                    <ArrowUpRight
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {act.status}
                    {act.scheduled_start_at
                      ? ` · ${formatDateTime(act.scheduled_start_at)}`
                      : ''}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : linksData?.maintenanceIds && linksData.maintenanceIds.length > 0 ? (
          <ul className="space-y-1.5">
            {linksData.maintenanceIds.map((activityId) => (
              <li key={activityId}>
                <Link
                  href={`/maintenance?activityId=${encodeURIComponent(activityId)}`}
                  className="inline-flex items-center gap-1 rounded border border-border bg-surface-2 px-2 py-1 font-mono text-xs text-primary hover:bg-surface-3"
                >
                  <span>{activityId}</span>
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            No maintenance linked.
          </p>
        )}
      </section>
    </aside>
  );
}
