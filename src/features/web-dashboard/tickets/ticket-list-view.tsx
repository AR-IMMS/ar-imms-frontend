'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Eye, Inbox, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketPriorities } from '@/hooks/tickets/use-ticket-priorities';
import { useTicketsQuery } from '@/hooks/tickets/use-ticket-queries';
import { ticketError } from '@/services/tickets/ticket-operation';
import type { TicketPriorityMetadata } from '@/services/tickets/ticket-service';
import type { ListTicketsParams, Ticket } from '@/types/ticket';
import { TicketAssetAnchorPill } from './components/ticket-asset-pill';
import TicketListFilters from './components/ticket-list-filters';
import TicketPriorityIcon from './components/ticket-priority-icon';
import TicketQuickViewDrawer from './components/ticket-quick-view-drawer';
import {
  formatDateTime,
  formatRelativeTime,
  humanStateLabel,
  priorityTextTone,
  secondaryButton,
  statusTone,
  ticketPriority,
} from './lib/ticket-ui';

export type TicketOverviewTab = 'all' | 'triage' | 'assigned' | 'owned';

function TicketRow({
  ticket,
  priorities,
  onPreview,
}: {
  ticket: Ticket;
  priorities: readonly TicketPriorityMetadata[];
  onPreview: (_id: number) => void;
}) {
  const priority = ticketPriority(ticket.priorityId, priorities);
  const assigneeName = ticket.assignee?.display_name ?? null;
  const primaryAsset = ticket.assetSummary?.primary_name ?? null;
  const extraAssetCount = Math.max(0, (ticket.assetSummary?.count ?? 0) - 1);
  const priorityEmphasis =
    priority.tone === 'critical' || priority.tone === 'amber'
      ? priorityTextTone[priority.tone]
      : 'text-muted-foreground';

  return (
    <div className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2/70 sm:items-center">
      <div
        className={`flex shrink-0 items-center gap-1.5 pt-0.5 font-mono text-xs sm:pt-0 ${priorityTextTone[priority.tone]}`}
        title={priority.label}
      >
        <TicketPriorityIcon tone={priority.tone} />
        <span
          className={`hidden w-12 text-xs font-medium sm:inline ${priorityEmphasis}`}
        >
          {priority.label}
        </span>
        <span className="w-16 text-muted-foreground tabular-nums">
          #{ticket.number}
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={'/tickets/' + ticket.id}
          className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {ticket.title}
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {primaryAsset ? (
            <>
              <TicketAssetAnchorPill
                name={primaryAsset}
                extraCount={extraAssetCount}
              />
              <span aria-hidden="true" className="text-muted-foreground/50">
                ·
              </span>
            </>
          ) : null}
          <time
            dateTime={ticket.updatedAt}
            title={formatDateTime(ticket.updatedAt)}
            className="whitespace-nowrap tabular-nums"
          >
            {formatRelativeTime(ticket.updatedAt)}
          </time>
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <span className="truncate">{assigneeName ?? 'Unassigned'}</span>
          {ticket.hasIncident ? (
            <>
              <span aria-hidden="true" className="text-muted-foreground/50">
                ·
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                Incident linked
              </span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 pt-0.5 sm:pt-0">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap ${statusTone[ticket.state ?? 'CLOSED']}`}
        >
          {humanStateLabel(ticket.state, ticket.stateId)}
        </span>
        <button
          type="button"
          aria-label={'Quick view Ticket ' + ticket.number}
          title="Quick view"
          onClick={() => onPreview(ticket.id)}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Eye className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function TicketListView({
  mode,
  tab = 'all',
}: {
  mode: 'all' | 'assigned-to-me';
  tab?: TicketOverviewTab;
}) {
  const { user } = useAuth();
  const priorityQuery = useTicketPriorities();
  const priorities = useMemo(
    () => priorityQuery.data ?? [],
    [priorityQuery.data]
  );
  const [filters, setFilters] = useState<ListTicketsParams>({});
  const [assetFilter, setAssetFilter] = useState('');
  const [preview, setPreview] = useState<number | null>(null);

  const lockState = tab === 'triage' ? 'NEW' : undefined;
  const criteria: ListTicketsParams = {
    ...filters,
    ...(lockState ? { state: lockState } : {}),
    ...(tab === 'assigned' && user?.user_id
      ? { assignee_user_id: user.user_id }
      : {}),
    ...(tab === 'owned' && user?.user_id
      ? { business_owner_user_id: user.user_id }
      : {}),
  };

  const query = useTicketsQuery(criteria);
  const loadedTickets = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );

  const assetOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of loadedTickets) {
      if (item.assetSummary?.primary_name) {
        names.add(item.assetSummary.primary_name);
      }
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [loadedTickets]);

  const tickets = useMemo(() => {
    if (!assetFilter) return loadedTickets;
    const needle = assetFilter.toLowerCase();
    return loadedTickets.filter(
      (item) => (item.assetSummary?.primary_name ?? '').toLowerCase() === needle
    );
  }, [assetFilter, loadedTickets]);

  const sections = useMemo(() => {
    if ((tab === 'assigned' || tab === 'owned') && !filters.state) {
      const activeItems = tickets.filter((t) => t.state !== 'CLOSED');
      const closedItems = tickets.filter((t) => t.state === 'CLOSED');
      const activeTitle =
        tab === 'assigned' ? 'Active assigned to you' : 'Active owned by you';
      return [
        { key: `${tab}-active`, title: activeTitle, items: activeItems },
        { key: `${tab}-closed`, title: 'Closed', items: closedItems },
      ].filter((section) => section.items.length > 0);
    }

    const shouldGroup = tab === 'all' && !filters.state;
    if (!shouldGroup) {
      const heading =
        tab === 'triage'
          ? 'Needs triage'
          : tab === 'assigned'
            ? 'Assigned to you'
            : tab === 'owned'
              ? 'Owned by you'
              : 'Tickets';
      return tickets.length > 0
        ? [{ key: tab, title: heading, items: tickets }]
        : [];
    }

    const attention: Ticket[] = [];
    const inProgress: Ticket[] = [];
    const closed: Ticket[] = [];

    for (const ticket of tickets) {
      const pTone = ticketPriority(ticket.priorityId, priorities).tone;
      if (ticket.state === 'CLOSED') {
        closed.push(ticket);
      } else if (
        ticket.state === 'NEW' ||
        (ticket.state === 'OPEN' && (pTone === 'critical' || pTone === 'amber'))
      ) {
        attention.push(ticket);
      } else {
        inProgress.push(ticket);
      }
    }

    return [
      { key: 'attention', title: 'Needs attention', items: attention },
      { key: 'progress', title: 'In progress & scheduled', items: inProgress },
      { key: 'closed', title: 'Closed', items: closed },
    ].filter((section) => section.items.length > 0);
  }, [filters.state, priorities, tab, tickets]);

  return (
    <section aria-label="Ticket queue" className="flex min-w-0 flex-col gap-4">
      <TicketListFilters
        filters={filters}
        assetFilter={assetFilter}
        assetOptions={assetOptions}
        lockState={lockState}
        showAssignee={mode === 'all' && tab !== 'assigned'}
        onChange={setFilters}
        onAssetFilterChange={setAssetFilter}
      />

      {query.isPending ? (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-border bg-surface-1 p-4"
        >
          <span className="sr-only">Loading Tickets</span>
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-md border border-border/50 bg-surface-2"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div
          role="alert"
          className="rounded-lg border border-border bg-surface-1 p-5 text-sm"
        >
          <p>{ticketError(query.error)}</p>
          <button
            type="button"
            className={'mt-3 ' + secondaryButton}
            onClick={() => void query.refetch()}
          >
            Retry
          </button>
        </div>
      ) : sections.length === 0 ? (
        <div className="grid min-h-44 content-center justify-items-center rounded-lg border border-border bg-surface-1 p-8 text-center">
          <Inbox className="mb-2 size-6 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">
            No Tickets found
          </h2>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Try changing the filters or refreshing the list.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => (
            <div
              key={section.key}
              className="overflow-hidden rounded-lg border border-border bg-surface-1"
            >
              <div className="flex items-center gap-2 border-b border-border bg-surface-2/70 px-4 py-2">
                <h2 className="text-xs font-semibold text-muted-foreground">
                  {section.title}
                </h2>
                <span className="inline-flex items-center rounded-full bg-surface-3 px-1.5 py-0.5 font-mono text-xs tabular-nums leading-none text-foreground">
                  {section.items.length}
                </span>
              </div>
              <div className="divide-y divide-border/70">
                {section.items.map((ticket) => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    priorities={priorities}
                    onPreview={setPreview}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="font-mono text-xs tabular-nums text-muted-foreground">
          {query.isSuccess ? `${tickets.length} shown` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {query.hasNextPage ? (
            <button
              type="button"
              className={secondaryButton}
              disabled={query.isFetching}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? 'Loading...' : 'Load more'}
            </button>
          ) : null}
          <button
            type="button"
            className={secondaryButton}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {preview !== null ? (
        <TicketQuickViewDrawer id={preview} onClose={() => setPreview(null)} />
      ) : null}
    </section>
  );
}
