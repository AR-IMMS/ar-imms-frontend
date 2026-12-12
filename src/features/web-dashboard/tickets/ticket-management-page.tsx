'use client';
import Link from 'next/link';
import ArchivedTicketList from './components/archived-ticket-list';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import Header from '@/components/layout/web-dashboard/header';
import CreateTicketModal from './components/create-ticket-modal';
import type { TicketCreateDraftSeed } from './components/ticket-editor';
import TicketListView from './ticket-list-view';
import { useAuth } from '@/hooks/auth/use-auth';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { INCIDENT_DRAFT_STORAGE_KEY } from '../incidents/lib/incident-constants';
import { primaryButton, secondaryButton } from './lib/ticket-ui';

interface StoredIncidentDraft {
  draft_id?: string;
  revision?: string;
  incident_id?: string;
  title?: string;
  description?: string;
  asset_ids?: string[];
}

function readIncidentDraftSeed(
  incidentId: string | null
): { draftId?: string; revision?: string; seed: TicketCreateDraftSeed } | null {
  if (!incidentId || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(INCIDENT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredIncidentDraft;
    if (parsed.incident_id && parsed.incident_id !== incidentId) return null;
    return {
      draftId: parsed.draft_id,
      revision: parsed.revision,
      seed: {
        title: parsed.title,
        description: parsed.description,
        assetIds: Array.isArray(parsed.asset_ids) ? parsed.asset_ids : [],
      },
    };
  } catch {
    return null;
  }
}

export default function TicketManagementPage({
  mode = 'all',
}: {
  mode?: 'all' | 'assigned-to-me';
}) {
  const [create, setCreate] = useState(false);
  const router = useRouter();
  const search = useSearchParams();
  const incidentId = search.get('incidentId');
  const draftIdParam = search.get('draftId');
  const fromIncident = Boolean(incidentId);
  const { user } = useAuth();
  const manager = mode === 'all' && ticketAccess(user).manage;
  const archived = manager && search.get('view') === 'archived';
  const canCreate = mode === 'all' && ticketAccess(user).create;
  const incidentDraft = useMemo(
    () => readIncidentDraftSeed(incidentId),
    [incidentId]
  );
  return (
    <div className="ticket-readable h-full min-h-0 overflow-y-auto overscroll-contain bg-background">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6">
        <Header
          title={mode === 'all' ? 'Ticket Management' : 'My Tickets'}
          subtitle={
            mode === 'all'
              ? 'Review Tickets, update responsibilities and manage the Ticket lifecycle.'
              : 'Review your assigned or owned Tickets and record internal progress.'
          }
          actions={
            canCreate ? (
              <button
                className={primaryButton + ' w-full sm:w-auto'}
                onClick={() => setCreate(true)}
              >
                <Plus className="size-4" />
                Create Ticket
              </button>
            ) : null
          }
        />
        {fromIncident && incidentId && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/35 bg-primary/8 px-4 py-3 text-sm"
          >
            <div className="space-y-0.5">
              <div className="font-medium text-foreground">
                Incident Context:{' '}
                <Link
                  href={`/incidents/${encodeURIComponent(incidentId)}`}
                  className="font-mono text-primary hover:underline"
                >
                  {incidentId}
                </Link>
              </div>
              {draftIdParam || incidentDraft?.draftId ? (
                <div className="font-mono text-xs text-muted-foreground">
                  Reviewed Draft: {draftIdParam ?? incidentDraft?.draftId}
                  {incidentDraft?.revision
                    ? ` (rev:${incidentDraft.revision})`
                    : ''}
                </div>
              ) : null}
            </div>
            {canCreate ? (
              <button
                type="button"
                onClick={() => setCreate(true)}
                className={primaryButton}
              >
                <Plus className="size-4" />
                Create Ticket from Draft
              </button>
            ) : null}
          </div>
        )}
        {manager && (
          <nav
            aria-label="Ticket views"
            className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-1"
          >
            <Link
              aria-current={!archived ? 'page' : undefined}
              href="/tickets"
              className={
                secondaryButton +
                (!archived
                  ? ' border-primary/40 bg-surface-3 text-primary'
                  : '')
              }
            >
              Active workspace
            </Link>
            <Link
              aria-current={archived ? 'page' : undefined}
              href="/tickets?view=archived"
              className={
                secondaryButton +
                (archived ? ' border-primary/40 bg-surface-3 text-primary' : '')
              }
            >
              Archived Tickets
            </Link>
          </nav>
        )}
        {archived ? <ArchivedTicketList /> : <TicketListView mode={mode} />}
        {canCreate && create && (
          <CreateTicketModal
            initialDraft={incidentDraft?.seed}
            onClose={() => setCreate(false)}
            onCreated={(id) => router.push('/tickets/' + id)}
          />
        )}
      </div>
    </div>
  );
}
