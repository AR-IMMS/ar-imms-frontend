'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useTicketPriorities } from '@/hooks/tickets/use-ticket-priorities';
import { useRouter } from 'next/navigation';
import TicketPriorityIcon from './ticket-priority-icon';
import TicketEvidenceGallery from './ticket-evidence-gallery';
import { DetailSection } from '@/components/common/detail-section';
import {
  Activity,
  Boxes,
  Clock3,
  LockKeyhole,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Ticket as TicketIcon,
  UserRound,
  UsersRound,
  Zap,
  Trash2,
  ArchiveRestore,
  Paperclip,
} from 'lucide-react';
import {
  useTicketArticlesQuery,
  useTicketLinksQuery,
  useTicketOwnerQuery,
  useTicketResponsibilityNames,
} from '@/hooks/tickets/use-ticket-queries';
import { useTicketOperation } from '@/hooks/tickets/use-ticket-mutations';
import { useAuth } from '@/hooks/auth/use-auth';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { nextProgress } from '@/services/tickets/ticket-contract';
import { ticketError } from '@/services/tickets/ticket-operation';
import { ticketStates, type Ticket, type TicketAction } from '@/types/ticket';
import TicketAssetCards from './ticket-asset-cards';
import TicketEditor, { actionLabels } from './ticket-editor';
import {
  badgeClass,
  panelClass,
  ticketPriority,
  formatDateTime,
  primaryButton,
  secondaryButton,
  statusText,
  statusTone,
} from '../lib/ticket-ui';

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
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 p-3 text-sm"
    >
      <span>
        {actionLabels[action]} is awaiting confirmation.
        {operation.pending.requestId
          ? ' Request ID: ' + operation.pending.requestId
          : ''}
      </span>
      <button className={secondaryButton} onClick={onOpen}>
        Review pending request
      </button>
    </div>
  );
}

const actionIcons = {
  create: TicketIcon,
  update: Pencil,
  responsibilities: UsersRound,
  progress: Activity,
  article: MessageSquareText,
  links: Boxes,
  close: LockKeyhole,
  reopen: RotateCcw,
  archive: Trash2,
  restore: ArchiveRestore,
  evidence: Paperclip,
};

export default function TicketDetailPanel({ ticket }: { ticket: Ticket }) {
  const { user } = useAuth();
  const router = useRouter();
  const priority = ticketPriority(
    ticket.priorityId,
    useTicketPriorities().data ?? []
  );
  const access = ticketAccess(user);
  const responsibilities = useTicketResponsibilityNames(ticket.id, access.read);
  const [editor, setEditor] = useState<TicketAction | null>(null);
  const owner = useTicketOwnerQuery(
    ticket,
    access.close || (access.reopen && !access.manage)
  );
  const links = useTicketLinksQuery(ticket.id, access.read);
  const articles = useTicketArticlesQuery(ticket.id, access.read);
  const notes = articles.data?.pages.flatMap((page) => page.items) ?? [];
  const canClose =
    access.close &&
    ticket.state === 'OPEN' &&
    owner.data === true &&
    !owner.isError &&
    !owner.isFetching;
  const canReopen =
    access.reopen &&
    (access.manage ||
      (owner.data === true && !owner.isError && !owner.isFetching));
  const actionButton = (action: TicketAction, primary = false) => {
    const Icon = actionIcons[action];
    return (
      <button
        className={
          action === 'archive'
            ? secondaryButton + ' border-critical/40 text-critical'
            : primary
              ? primaryButton
              : secondaryButton
        }
        onClick={() => setEditor(action)}
      >
        <Icon className="size-4" aria-hidden />
        {actionLabels[action]}
      </button>
    );
  };
  const recovery: TicketAction[] = [
    ...(access.manage
      ? (['update', 'responsibilities', 'archive'] as const)
      : []),
    ...(canReopen ? (['reopen'] as const) : []),
    ...(access.manage && access.assets ? (['links'] as const) : []),
    ...(access.work ? (['progress', 'article'] as const) : []),
    ...(access.close && owner.data === true && !owner.isError
      ? (['close'] as const)
      : []),
  ];
  return (
    <>
      <section
        className={
          panelClass + ' relative overflow-hidden bg-surface-1 p-4 sm:p-6'
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-primary/10 text-primary sm:size-12">
              <TicketIcon aria-hidden className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="label-mono text-xs text-primary">
                #{ticket.number}
              </p>
              <h2 className="mt-1 break-words text-xl font-semibold sm:text-2xl">
                {ticket.title}
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={
                badgeClass + ' ' + statusTone[ticket.state ?? 'CLOSED']
              }
            >
              {statusText(ticket)}
            </span>
            <span
              className={badgeClass + ' items-center gap-1.5 ' + priority.badge}
            >
              <TicketPriorityIcon tone={priority.tone} />
              {priority.label}
            </span>
          </div>
        </div>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          {[
            ['Created', ticket.createdAt],
            ['Updated', ticket.updatedAt],
          ].map(([label, date]) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-3"
            >
              <Clock3 className="size-4 text-primary" aria-hidden />
              <div>
                <dt className="label-mono text-xs text-muted-foreground">
                  {label}
                </dt>
                <dd>
                  <time dateTime={date}>{formatDateTime(date)}</time>
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>
      {recovery.map((action) => (
        <PendingAction
          key={action}
          action={action}
          id={ticket.id}
          onOpen={() => setEditor(action)}
        />
      ))}
      {(access.manage ||
        (access.work && nextProgress(ticket.state)) ||
        canClose ||
        (canReopen && ticket.state === 'CLOSED')) && (
        <DetailSection
          title="Quick Actions"
          icon={<Zap className="size-4 text-primary" />}
        >
          <div className="p-4">
            <div className="flex flex-wrap gap-2">
              {access.work &&
                nextProgress(ticket.state) &&
                actionButton('progress', true)}
              {access.manage && actionButton('update')}
              {access.manage && actionButton('archive')}
              {access.manage && actionButton('responsibilities')}
              {access.manage &&
                access.assets &&
                links.isSuccess &&
                actionButton('links')}
              {canClose && actionButton('close')}
              {canReopen && ticket.state === 'CLOSED' && actionButton('reopen')}
            </div>
          </div>
        </DetailSection>
      )}
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(21rem,0.62fr)]">
        <div role="region" aria-label="Article history" className="min-w-0">
          <DetailSection
            title="Article history"
            icon={<MessageSquareText className="size-4 text-primary" />}
            className="min-w-0"
          >
            <div className="p-4">
              {access.work && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-primary/5 p-3">
                  <p className="text-sm text-muted-foreground">
                    Record a handoff or progress update.
                  </p>
                  {actionButton('article')}
                </div>
              )}
              {articles.isPending ? (
                <div role="status" className="mt-4 space-y-2">
                  <span className="sr-only">Loading Articles</span>
                  <div className="h-16 animate-pulse rounded-lg bg-surface-2" />
                  <div className="h-16 animate-pulse rounded-lg bg-surface-2" />
                </div>
              ) : articles.isError ? (
                <p role="alert" className="mt-4 text-sm">
                  {ticketError(articles.error)}{' '}
                  <button
                    className="underline"
                    onClick={() => void articles.refetch()}
                  >
                    Retry
                  </button>
                </p>
              ) : notes.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  No Articles yet.
                </p>
              ) : (
                <ol className="mt-5 space-y-3 border-l border-border pl-4">
                  {notes.map((note) => (
                    <li
                      key={note.id}
                      className="relative rounded-lg border border-border bg-surface-2 p-3 before:absolute before:-left-[22px] before:top-4 before:size-2.5 before:rounded-full before:border before:border-cyan/50 before:bg-surface-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-primary">
                          {note.internal ? 'Internal ' + note.type : note.type}
                        </span>
                        <time dateTime={note.createdAt}>
                          {formatDateTime(note.createdAt)}
                        </time>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {note.body ?? 'Text unavailable for this Article.'}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
              {articles.hasNextPage && (
                <button
                  className={'mt-4 ' + secondaryButton}
                  disabled={articles.isFetching}
                  onClick={() => void articles.fetchNextPage()}
                >
                  Load more Articles
                </button>
              )}
            </div>
          </DetailSection>
        </div>
        <div className="min-w-0 space-y-5">
          <div role="region" aria-label="Workflow Control" className="min-w-0">
            <DetailSection
              title="Workflow Control"
              icon={<Activity className="size-4 text-primary" />}
            >
              <div className="p-4">
                <ol
                  aria-label="Ticket states"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4"
                >
                  {ticketStates.map((state) => (
                    <li
                      key={state}
                      aria-current={state === ticket.state ? 'step' : undefined}
                      className={
                        'rounded-lg border px-2 py-2 text-center font-mono text-xs ' +
                        (state === ticket.state
                          ? statusTone[state]
                          : 'border-border bg-surface-2 text-muted-foreground')
                      }
                    >
                      {state}
                    </li>
                  ))}
                </ol>
                <div className="mt-4 space-y-1 text-xs text-muted-foreground">
                  <p>Progress: NEW → OPEN → PENDING → OPEN</p>
                  <p>Closure: OPEN → CLOSED · Reopen: CLOSED → OPEN</p>
                </div>
                {!ticket.state && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Lifecycle actions require verified state IDs.
                  </p>
                )}
                {access.close && ticket.state === 'OPEN' && owner.isError && (
                  <p
                    role="status"
                    className="mt-3 text-xs text-muted-foreground"
                  >
                    Unable to verify Business Owner.{' '}
                    <button
                      className="text-primary underline"
                      onClick={() => void owner.refetch()}
                    >
                      Retry verification
                    </button>
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {access.work && nextProgress(ticket.state) && (
                    <span className="text-xs text-primary">
                      Next progress step: {nextProgress(ticket.state)}
                    </span>
                  )}
                </div>
              </div>
            </DetailSection>
          </div>
          <DetailSection
            title="Responsibilities"
            icon={<UsersRound className="size-4 text-primary" />}
          >
            <div className="p-4">
              <dl className="grid gap-2">
                {[
                  [
                    'Business Owner',
                    responsibilities.data?.business_owner_name ??
                      (owner.data === true &&
                      !owner.isError &&
                      !owner.isFetching
                        ? 'You are the Business Owner'
                        : responsibilities.isLoading
                          ? 'Loading...'
                          : 'Identity unavailable'),
                  ],
                  [
                    'Assignee',
                    responsibilities.data?.assignee_name ??
                      (responsibilities.isLoading
                        ? 'Loading...'
                        : 'Identity unavailable'),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-3"
                  >
                    <UserRound
                      className="size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <dt className="label-mono text-xs text-muted-foreground">
                        {label}
                      </dt>
                      <dd className="break-words text-sm">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </DetailSection>
          <DetailSection
            title="Business links"
            icon={<Boxes className="size-4 text-primary" />}
          >
            <div className="p-4">
              {links.isPending ? (
                <p role="status" className="mt-3 text-sm">
                  Loading links...
                </p>
              ) : links.isError ? (
                <p role="alert" className="mt-3 text-sm">
                  {ticketError(links.error)}{' '}
                  <button
                    className="underline"
                    onClick={() => void links.refetch()}
                  >
                    Retry
                  </button>
                </p>
              ) : (
                <div className="space-y-3 text-sm">
                  <TicketAssetCards ids={links.data.assetIds} />
                  {links.data.incidentId && (
                    <div className="flex flex-wrap items-center gap-1.5 break-all">
                      <span className="text-muted-foreground">Incident:</span>
                      <Link
                        href={`/incidents/${encodeURIComponent(links.data.incidentId)}`}
                        className="font-mono text-xs text-primary hover:underline"
                      >
                        {links.data.incidentId}
                      </Link>
                    </div>
                  )}
                  {links.data.maintenanceIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 break-all">
                      <span className="text-muted-foreground">
                        Maintenance:
                      </span>
                      {links.data.maintenanceIds.map((activityId) => (
                        <Link
                          key={activityId}
                          href={`/maintenance?activityId=${encodeURIComponent(activityId)}`}
                          className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-primary hover:bg-surface-3"
                        >
                          {activityId}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </DetailSection>
        </div>
      </div>
      <TicketEvidenceGallery ticketId={ticket.id} writable={access.work} />
      {editor && (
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
      )}
    </>
  );
}
