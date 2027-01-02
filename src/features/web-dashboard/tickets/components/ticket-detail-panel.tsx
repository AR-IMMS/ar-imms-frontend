'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/hooks/auth/use-auth';
import { useIncidentAssetNames } from '@/hooks/incidents/use-incident-asset-names';
import { useTicketOperation } from '@/hooks/tickets/use-ticket-mutations';
import { useTicketPriorities } from '@/hooks/tickets/use-ticket-priorities';
import {
  useTicketArticlesQuery,
  useTicketLinksQuery,
  useTicketOwnerQuery,
  useTicketResponsibilityNames,
  useTicketTimelineQuery,
} from '@/hooks/tickets/use-ticket-queries';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { queryKeys } from '@/lib/react-query/query-keys';
import { nextProgress } from '@/services/tickets/ticket-contract';
import { ticketError } from '@/services/tickets/ticket-operation';
import type { Ticket, TicketAction } from '@/types/ticket';
import {
  replaceAssetRefsInText,
  type AssetNameMap,
} from '../../incidents/lib/incident-asset-display';
import {
  formatDateTime,
  humanStateLabel,
  secondaryButton,
  statusTone,
  ticketPriority,
} from '../lib/ticket-ui';
import TicketAssetCards from './ticket-asset-cards';
import {
  TicketAssetAnchorPill,
  renderTextWithAssetChips,
} from './ticket-asset-pill';
import TicketDetailInspectorRail from './ticket-detail-inspector-rail';
import TicketDiscussionFeed, {
  type TicketFeedItem,
} from './ticket-discussion-feed';
import TicketEditor, { actionLabels } from './ticket-editor';
import TicketEvidenceGallery from './ticket-evidence-gallery';
import TicketPriorityIcon from './ticket-priority-icon';

function PendingAction({
  action,
  id,
  onOpen,
}: {
  action: TicketAction;
  id: number;
  onOpen: () => void;
}) {
  const operation = useTicketOperation(action, id);
  if (!operation.pending) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 p-3 text-xs text-foreground"
    >
      <span>
        {actionLabels[action]} is awaiting confirmation.
        {operation.pending.requestId
          ? ' Request ID: ' + operation.pending.requestId
          : ''}
      </span>
      <button type="button" className={secondaryButton} onClick={onOpen}>
        Review pending request
      </button>
    </div>
  );
}

export default function TicketDetailPanel({
  ticket,
  backHref = '/tickets',
}: {
  ticket: Ticket;
  backHref?: string;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const cache = useQueryClient();
  const priorityCatalog = useTicketPriorities().data ?? [];
  const priority = ticketPriority(ticket.priorityId, priorityCatalog);
  const access = ticketAccess(user);
  const responsibilities = useTicketResponsibilityNames(ticket.id, access.read);
  const [editor, setEditor] = useState<TicketAction | null>(null);
  const articleOp = useTicketOperation('article', ticket.id);

  const isDirectOwner = Boolean(
    user?.user_id && ticket.businessOwner?.user_id === user.user_id
  );
  const needsOwnerLookup =
    ticket.businessOwner === undefined &&
    (access.close || (access.reopen && !access.manage));
  const owner = useTicketOwnerQuery(ticket, needsOwnerLookup);
  const links = useTicketLinksQuery(ticket.id, access.read);
  const articles = useTicketArticlesQuery(ticket.id, access.read);
  const timeline = useTicketTimelineQuery(ticket.id, access.read);

  const allArticles = useMemo(
    () => articles.data?.pages.flatMap((page) => page.items) ?? [],
    [articles.data]
  );
  const timelineEntries = useMemo(
    () => timeline.data?.pages.flatMap((page) => page.items) ?? [],
    [timeline.data]
  );

  const initialDescriptionArticle = useMemo(
    () => allArticles.find((a) => a.isInitialDescription) ?? null,
    [allArticles]
  );
  const descriptionText =
    ticket.description ?? initialDescriptionArticle?.body ?? null;

  const feedItems = useMemo<TicketFeedItem[]>(() => {
    const items: TicketFeedItem[] = [];
    for (const article of allArticles) {
      if (article.isInitialDescription) continue;
      items.push({
        kind: 'article',
        at: article.createdAt,
        key: `art-${article.id}`,
        article,
      });
    }
    for (const entry of timelineEntries) {
      items.push({
        kind: 'timeline',
        at: entry.occurredAt,
        key: `tl-${entry.id}`,
        entry,
      });
    }
    return items.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  }, [allArticles, timelineEntries]);

  const linkedAssets = useMemo(
    () => links.data?.assets ?? [],
    [links.data?.assets]
  );
  const linkedAssetNames = useMemo(() => {
    const names = linkedAssets.map((a) => a.name);
    if (ticket.assetSummary?.primary_name) {
      names.push(ticket.assetSummary.primary_name);
    }
    return names;
  }, [linkedAssets, ticket.assetSummary]);

  const incidentTitleHasUuid = Boolean(
    links.data?.incident?.title &&
    /\basset:[0-9a-f-]{36}\b/i.test(links.data.incident.title)
  );
  const fetchedAssetNameMap = useIncidentAssetNames(
    incidentTitleHasUuid && access.assets
  );
  const incidentAssetNameMap = useMemo<AssetNameMap>(() => {
    const merged: AssetNameMap = { ...fetchedAssetNameMap };
    for (const asset of linkedAssets) {
      const record = { id: asset.id, name: asset.name };
      merged[asset.id] = record;
      merged[asset.id.toLowerCase()] = record;
      merged[`asset:${asset.id}`] = record;
      merged[`asset:${asset.id.toLowerCase()}`] = record;
    }
    return merged;
  }, [fetchedAssetNameMap, linkedAssets]);
  const resolvedIncidentTitle = links.data?.incident
    ? replaceAssetRefsInText(links.data.incident.title, incidentAssetNameMap)
    : '';
  const incidentHighlightNames = useMemo(() => {
    const names = new Set<string>(linkedAssetNames);
    for (const rec of Object.values(incidentAssetNameMap)) {
      if (rec.name) names.add(rec.name);
    }
    return [...names];
  }, [incidentAssetNameMap, linkedAssetNames]);

  const primaryAssetName =
    linkedAssets[0]?.name ?? ticket.assetSummary?.primary_name ?? null;
  const primaryAssetType = linkedAssets[0]?.asset_type ?? null;
  const extraAssetCount = Math.max(
    0,
    (linkedAssets.length ||
      links.data?.assetIds.length ||
      ticket.assetSummary?.count ||
      0) - 1
  );

  const isBusinessOwner =
    isDirectOwner ||
    (ticket.businessOwner === undefined &&
      owner.data === true &&
      !owner.isError &&
      !owner.isFetching);
  const canClose = access.close && ticket.state === 'OPEN' && isBusinessOwner;
  const canReopen = access.reopen && (access.manage || isBusinessOwner);
  const nextStep = access.work ? nextProgress(ticket.state) : null;

  const recovery: TicketAction[] = [
    ...(access.manage
      ? (['update', 'responsibilities', 'archive'] as const)
      : []),
    ...(canReopen ? (['reopen'] as const) : []),
    ...(access.manage && access.assets ? (['links'] as const) : []),
    ...(access.work ? (['progress', 'article'] as const) : []),
    ...(access.close && isBusinessOwner ? (['close'] as const) : []),
  ];

  const assigneeLabel =
    ticket.assignee?.display_name ??
    responsibilities.data?.assignee_name ??
    (responsibilities.isLoading ? 'Loading…' : 'Unassigned');
  const ownerLabel =
    ticket.businessOwner?.display_name ??
    responsibilities.data?.business_owner_name ??
    (owner.data === true && !owner.isError && !owner.isFetching
      ? 'You'
      : responsibilities.isLoading
        ? 'Loading…'
        : 'Unassigned');
  const openedByLabel =
    ticket.openedBy?.display_name ?? ownerLabel ?? 'Operator';

  const affectedAssetsCard = (
    <section className="rounded-lg border border-border bg-surface-1 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Affected Assets (
          {linkedAssets.length || links.data?.assetIds.length || 0})
        </h2>
        {access.manage && access.assets && links.isSuccess ? (
          <button
            type="button"
            onClick={() => setEditor('links')}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Link Asset</span>
          </button>
        ) : null}
      </div>
      {links.isPending ? (
        <p role="status" className="text-xs text-muted-foreground">
          Loading assets...
        </p>
      ) : links.isError ? (
        <p role="alert" className="text-xs text-critical">
          {ticketError(links.error)}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void links.refetch()}
          >
            Retry
          </button>
        </p>
      ) : (
        <TicketAssetCards
          ids={links.data.assetIds}
          assets={links.data.assets}
        />
      )}
    </section>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Tickets</span>
          </Link>
          <span className="text-muted-foreground/50">/</span>
          <span className="font-mono font-semibold text-foreground">
            #{ticket.number}
          </span>
          {access.readOnly ? (
            <span className="ml-1 inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
              Read-Only
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {access.manage ? (
            <button
              type="button"
              onClick={() => setEditor('update')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          ) : null}
          {access.manage ? (
            <button
              type="button"
              onClick={() => setEditor('archive')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-critical/40 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Archive className="size-3.5" aria-hidden="true" />
              <span>Archive</span>
            </button>
          ) : null}
          {canClose ? (
            <button
              type="button"
              onClick={() => setEditor('close')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-neon-green/40 hover:text-neon-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>Close Ticket</span>
            </button>
          ) : null}
          {canReopen && ticket.state === 'CLOSED' ? (
            <button
              type="button"
              onClick={() => setEditor('reopen')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reopen</span>
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Refresh ticket"
            title="Refresh"
            onClick={() =>
              void cache.invalidateQueries({ queryKey: queryKeys.tickets.all })
            }
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-1 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {recovery.map((action) => (
        <PendingAction
          key={action}
          action={action}
          id={ticket.id}
          onOpen={() => setEditor(action)}
        />
      ))}

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <header className="space-y-3">
            <h1 className="break-words text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {ticket.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap ${statusTone[ticket.state ?? 'CLOSED']}`}
              >
                {humanStateLabel(ticket.state, ticket.stateId)}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap ${priority.badge}`}
              >
                <TicketPriorityIcon tone={priority.tone} />
                {priority.label}
              </span>
              {primaryAssetName ? (
                <TicketAssetAnchorPill
                  name={primaryAssetName}
                  assetType={primaryAssetType}
                  extraCount={extraAssetCount}
                />
              ) : null}
              {nextStep ? (
                <button
                  type="button"
                  onClick={() => setEditor('progress')}
                  className="inline-flex h-6 cursor-pointer items-center rounded border border-primary/40 bg-primary/10 px-2 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Move to {humanStateLabel(nextStep, ticket.stateId)}
                </button>
              ) : null}
            </div>

            <p className="text-xs text-muted-foreground">
              Opened by{' '}
              <span className="font-medium text-foreground">
                {openedByLabel}
              </span>{' '}
              ·{' '}
              <time dateTime={ticket.createdAt}>
                {formatDateTime(ticket.createdAt)}
              </time>
              {ticket.pendingUntil ? (
                <>
                  {' '}
                  · Pending until{' '}
                  <time dateTime={ticket.pendingUntil} className="font-mono">
                    {formatDateTime(ticket.pendingUntil)}
                  </time>
                </>
              ) : null}
            </p>
          </header>

          <div className="xl:hidden">{affectedAssetsCard}</div>

          <section className="space-y-2 border-t border-border pt-5">
            <h2 className="text-sm font-semibold text-foreground">
              Description
            </h2>
            {descriptionText ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
                {renderTextWithAssetChips(descriptionText, linkedAssetNames)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                No description provided.
              </p>
            )}
          </section>

          <div className="border-t border-border pt-5">
            <TicketEvidenceGallery
              ticketId={ticket.id}
              writable={access.work}
            />
          </div>

          <TicketDiscussionFeed
            ticketId={ticket.id}
            userId={user?.user_id}
            canWork={access.work}
            canManage={access.manage}
            feedItems={feedItems}
            linkedAssetNames={linkedAssetNames}
            priorityCatalog={priorityCatalog}
            isLoading={articles.isPending && timeline.isPending}
            isError={articles.isError}
            error={articles.error}
            hasNextPage={articles.hasNextPage}
            isFetchingNextPage={articles.isFetching}
            articlePending={articleOp.isPending}
            articleHasUnresolved={Boolean(articleOp.pending)}
            onRetry={() => void articles.refetch()}
            onLoadMore={() => void articles.fetchNextPage()}
            onSubmitComment={async (body) => {
              await articleOp.submit({ body });
            }}
          />
        </div>

        <TicketDetailInspectorRail
          ticket={ticket}
          linksData={links.data}
          priority={priority}
          assigneeLabel={assigneeLabel}
          ownerLabel={ownerLabel}
          canManage={access.manage}
          canWork={access.work}
          resolvedIncidentTitle={resolvedIncidentTitle}
          incidentHighlightNames={incidentHighlightNames}
          affectedAssetsCard={affectedAssetsCard}
          onOpenEditor={setEditor}
        />
      </div>

      {editor ? (
        <TicketEditor
          key={editor}
          action={editor}
          ticket={ticket}
          links={links.data}
          onClose={() => setEditor(null)}
          onCompleted={
            editor === 'archive'
              ? () => router.replace('/tickets?view=archived')
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
