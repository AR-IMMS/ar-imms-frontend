'use client';

import Link from 'next/link';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import { useTicketPriorities } from '@/hooks/tickets/use-ticket-priorities';
import {
  useTicketArticlesQuery,
  useTicketDetailQuery,
  useTicketLinksQuery,
  useTicketResponsibilityNames,
} from '@/hooks/tickets/use-ticket-queries';
import { ticketError } from '@/services/tickets/ticket-operation';
import type { Ticket } from '@/types/ticket';
import {
  badgeClass,
  formatDateTime,
  formatRelativeTime,
  humanStateLabel,
  panelClass,
  secondaryButton,
  statusTone,
  ticketPriority,
  userInitials,
} from '../lib/ticket-ui';
import TicketAssetCards from './ticket-asset-cards';
import { renderTextWithAssetChips } from './ticket-asset-pill';
import TicketConfirmDialog from './ticket-confirm-dialog';
import TicketPriorityIcon from './ticket-priority-icon';

function QuickViewBadges({ ticket }: { ticket: Ticket }) {
  const priority = ticketPriority(
    ticket.priorityId,
    useTicketPriorities().data ?? []
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        title={'Priority ID: ' + ticket.priorityId}
        className={badgeClass + ' items-center gap-1.5 ' + priority.badge}
      >
        <TicketPriorityIcon tone={priority.tone} />
        {priority.label}
      </span>
      <span className={badgeClass + ' ' + statusTone[ticket.state ?? 'CLOSED']}>
        {humanStateLabel(ticket.state, ticket.stateId)}
      </span>
    </div>
  );
}

export default function TicketQuickViewDrawer({
  id,
  onClose,
}: {
  id: number;
  onClose: () => void;
}) {
  const detail = useTicketDetailQuery(id);
  const links = useTicketLinksQuery(id, detail.isSuccess);
  const articles = useTicketArticlesQuery(id, detail.isSuccess);
  const responsibilities = useTicketResponsibilityNames(id, detail.isSuccess);

  const allArticles = articles.data?.pages.flatMap((page) => page.items) ?? [];
  const initialDesc =
    detail.data?.description ??
    allArticles.find((a) => a.isInitialDescription)?.body ??
    null;
  const nonInitialArticles = allArticles.filter((a) => !a.isInitialDescription);
  const latestUpdate = nonInitialArticles.at(-1) ?? null;
  const assetNames = (links.data?.assets ?? []).map((a) => a.name);
  if (detail.data?.assetSummary?.primary_name) {
    assetNames.push(detail.data.assetSummary.primary_name);
  }
  const assigneeLabel =
    detail.data?.assignee?.display_name ??
    responsibilities.data?.assignee_name ??
    (responsibilities.isLoading ? 'Loading…' : 'Unassigned');
  const ownerLabel =
    detail.data?.businessOwner?.display_name ??
    responsibilities.data?.business_owner_name ??
    (responsibilities.isLoading ? 'Loading…' : 'Unassigned');

  return (
    <TicketConfirmDialog
      title="Ticket overview"
      pending={false}
      onClose={onClose}
      drawer
    >
      <div className="space-y-4 p-5">
        {detail.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading Ticket...
          </p>
        ) : detail.isError ? (
          <p role="alert" className="text-sm text-critical">
            {ticketError(detail.error)}
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <p className="font-mono text-xs text-primary">
                #{detail.data.number}
              </p>
              <h3 className="break-words text-lg font-semibold leading-snug text-foreground">
                {detail.data.title}
              </h3>
              <QuickViewBadges ticket={detail.data} />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="size-3.5" aria-hidden="true" />
                <span>Updated {formatRelativeTime(detail.data.updatedAt)}</span>
                <span aria-hidden="true" className="text-muted-foreground/50">
                  ·
                </span>
                <span>{formatDateTime(detail.data.updatedAt)}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-1 p-3 text-xs">
              <div className="min-w-0 space-y-1">
                <p className="text-muted-foreground">Assignee</p>
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs text-muted-foreground">
                    {userInitials(assigneeLabel)}
                  </span>
                  <span className="truncate">{assigneeLabel}</span>
                </p>
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-muted-foreground">Owner</p>
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs text-muted-foreground">
                    {userInitials(ownerLabel)}
                  </span>
                  <span className="truncate">{ownerLabel}</span>
                </p>
              </div>
            </div>

            {initialDesc ? (
              <section className={panelClass + ' space-y-1.5 p-3.5'}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description
                </h3>
                <p className="line-clamp-4 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/90">
                  {renderTextWithAssetChips(initialDesc, assetNames)}
                </p>
              </section>
            ) : null}

            {detail.data.tags && detail.data.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {detail.data.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            <section className={panelClass + ' space-y-2.5 p-3.5'}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Affected Assets
              </h3>
              {links.isPending ? (
                <p role="status" className="text-xs text-muted-foreground">
                  Loading assets...
                </p>
              ) : links.isError ? (
                <p role="alert" className="text-xs text-critical">
                  {ticketError(links.error)}
                </p>
              ) : (
                <TicketAssetCards
                  ids={links.data.assetIds}
                  assets={links.data.assets}
                />
              )}
            </section>

            {latestUpdate ? (
              <section className={panelClass + ' space-y-1.5 p-3.5'}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                    Latest Update
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {formatRelativeTime(latestUpdate.createdAt)}
                  </span>
                </div>
                <p className="text-xs font-medium text-foreground">
                  {latestUpdate.author?.display_name ?? 'Team member'}
                </p>
                <p className="line-clamp-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/85">
                  {latestUpdate.body
                    ? renderTextWithAssetChips(latestUpdate.body, assetNames)
                    : 'Text unavailable.'}
                </p>
              </section>
            ) : null}

            <Link
              href={'/tickets/' + id}
              onClick={onClose}
              className={secondaryButton + ' w-full'}
            >
              <ArrowUpRight className="size-4" aria-hidden="true" />
              Open full Ticket
            </Link>
          </>
        )}
      </div>
    </TicketConfirmDialog>
  );
}
