'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketDetailQuery } from '@/hooks/tickets/use-ticket-queries';
import { ticketHome } from '@/lib/auth/ticket-access';
import { errorInfo, ticketError } from '@/services/tickets/ticket-operation';
import TicketDetailPanel from '../components/ticket-detail-panel';
import { secondaryButton } from '../lib/ticket-ui';

export default function TicketInvestigationPage({
  ticketId,
}: {
  ticketId: string;
}) {
  const { user } = useAuth();
  const home = ticketHome(user) ?? '/tickets';
  const id = Number(ticketId);
  const valid = /^[1-9][0-9]*$/.test(ticketId) && Number.isSafeInteger(id);
  const detail = useTicketDetailQuery(id, valid);
  const status = errorInfo(detail.error).status;

  return (
    <div className="ticket-readable h-full min-h-0 overflow-y-auto overscroll-contain bg-background">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6">
        {!valid ? (
          <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-5">
            <Link className={secondaryButton} href={home}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Tickets
            </Link>
            <p role="alert" className="text-sm text-foreground">
              Ticket not found or no longer accessible.
            </p>
          </div>
        ) : detail.isPending ? (
          <div role="status" className="space-y-4">
            <span className="sr-only">Loading Ticket…</span>
            <div className="h-10 w-64 animate-pulse rounded-md border border-border bg-surface-1" />
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="h-80 animate-pulse rounded-lg border border-border bg-surface-1" />
              <div className="h-80 animate-pulse rounded-lg border border-border bg-surface-1" />
            </div>
          </div>
        ) : detail.isError ? (
          <div
            role="alert"
            className="space-y-3 rounded-lg border border-border bg-surface-1 p-5"
          >
            <Link className={secondaryButton} href={home}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Tickets
            </Link>
            <p className="text-sm text-foreground">
              {ticketError(detail.error)}
            </p>
            {status !== 404 && status !== 403 ? (
              <button
                type="button"
                className={secondaryButton}
                onClick={() => void detail.refetch()}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : (
          <TicketDetailPanel ticket={detail.data} backHref={home} />
        )}
      </div>
    </div>
  );
}
