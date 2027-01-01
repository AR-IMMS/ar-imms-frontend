'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import ArchivedTicketList from './components/archived-ticket-list';
import CreateTicketModal from './components/create-ticket-modal';
import type { TicketCreateDraftSeed } from './components/ticket-editor';
import TicketListView, { type TicketOverviewTab } from './ticket-list-view';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketSummaryQuery } from '@/hooks/tickets/use-ticket-queries';
import { ticketAccess } from '@/lib/auth/ticket-access';
import { INCIDENT_DRAFT_STORAGE_KEY } from '../incidents/lib/incident-constants';
import { primaryButton } from './lib/ticket-ui';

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
  const [activeTab, setActiveTab] = useState<TicketOverviewTab>(
    mode === 'assigned-to-me' ? 'assigned' : 'all'
  );
  const router = useRouter();
  const search = useSearchParams();
  const incidentId = search.get('incidentId');
  const draftIdParam = search.get('draftId');
  const fromIncident = Boolean(incidentId);
  const { user } = useAuth();
  const access = ticketAccess(user);
  const archived =
    mode === 'all' && access.viewArchived && search.get('view') === 'archived';
  const canCreate = mode === 'all' && access.create;
  const summaryQuery = useTicketSummaryQuery(access.read);
  const summary = summaryQuery.data;
  const incidentDraft = useMemo(
    () => readIncidentDraftSeed(incidentId),
    [incidentId]
  );

  const tabButtonClass = (isActive: boolean) =>
    `relative inline-flex cursor-pointer items-center gap-2 whitespace-nowrap px-1 pb-2.5 pt-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      isActive
        ? 'text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary'
        : 'text-muted-foreground hover:text-foreground'
    }`;

  const countPillClass = (isActive: boolean) =>
    `inline-flex items-center rounded-full px-1.5 py-0.5 font-mono text-xs tabular-nums leading-none ${
      isActive
        ? 'bg-primary/15 text-primary'
        : 'bg-surface-2 text-muted-foreground'
    }`;

  return (
    <div className="ticket-readable h-full min-h-0 overflow-y-auto overscroll-contain bg-background">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {mode === 'all' ? 'Tickets' : 'My Tickets'}
            </h1>
            {access.readOnly ? (
              <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                Read-Only
              </span>
            ) : null}
          </div>
          {canCreate ? (
            <button
              type="button"
              className={primaryButton + ' w-full sm:w-auto'}
              onClick={() => setCreate(true)}
            >
              <Plus className="size-4" aria-hidden="true" />
              New Ticket
            </button>
          ) : null}
        </div>

        {fromIncident && incidentId ? (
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
                <Plus className="size-4" aria-hidden="true" />
                Create Ticket from Draft
              </button>
            ) : null}
          </div>
        ) : null}

        <nav
          aria-label="Ticket views"
          className="flex flex-wrap items-center gap-5 border-b border-border"
        >
          {mode === 'all' ? (
            <>
              <button
                type="button"
                aria-current={
                  !archived && activeTab === 'all' ? 'page' : undefined
                }
                onClick={() => {
                  setActiveTab('all');
                  if (archived) router.push('/tickets');
                }}
                className={tabButtonClass(!archived && activeTab === 'all')}
              >
                <span>All Tickets</span>
                {summary ? (
                  <span
                    className={countPillClass(!archived && activeTab === 'all')}
                  >
                    {summary.all_active}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                aria-current={
                  !archived && activeTab === 'triage' ? 'page' : undefined
                }
                onClick={() => {
                  setActiveTab('triage');
                  if (archived) router.push('/tickets');
                }}
                className={tabButtonClass(!archived && activeTab === 'triage')}
              >
                <span>Needs Triage</span>
                {summary ? (
                  <span
                    className={countPillClass(
                      !archived && activeTab === 'triage'
                    )}
                  >
                    {summary.new}
                  </span>
                ) : null}
              </button>
              {!access.readOnly ? (
                <button
                  type="button"
                  aria-current={
                    !archived && activeTab === 'assigned' ? 'page' : undefined
                  }
                  onClick={() => {
                    setActiveTab('assigned');
                    if (archived) router.push('/tickets');
                  }}
                  className={tabButtonClass(
                    !archived && activeTab === 'assigned'
                  )}
                >
                  <span>Assigned to Me</span>
                  {summary ? (
                    <span
                      className={countPillClass(
                        !archived && activeTab === 'assigned'
                      )}
                    >
                      {summary.assigned_to_me}
                    </span>
                  ) : null}
                </button>
              ) : null}
              {access.viewArchived ? (
                <Link
                  aria-current={archived ? 'page' : undefined}
                  href="/tickets?view=archived"
                  className={tabButtonClass(archived)}
                >
                  <span>Archived</span>
                  {summary ? (
                    <span className={countPillClass(archived)}>
                      {summary.archived}
                    </span>
                  ) : null}
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <button
                type="button"
                aria-current={activeTab === 'assigned' ? 'page' : undefined}
                onClick={() => setActiveTab('assigned')}
                className={tabButtonClass(activeTab === 'assigned')}
              >
                <span>Assigned to Me</span>
                {summary ? (
                  <span className={countPillClass(activeTab === 'assigned')}>
                    {summary.assigned_to_me}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                aria-current={activeTab === 'owned' ? 'page' : undefined}
                onClick={() => setActiveTab('owned')}
                className={tabButtonClass(activeTab === 'owned')}
              >
                <span>Owned by Me</span>
                {summary ? (
                  <span className={countPillClass(activeTab === 'owned')}>
                    {summary.owned_by_me}
                  </span>
                ) : null}
              </button>
            </>
          )}
        </nav>

        {archived ? (
          <ArchivedTicketList />
        ) : (
          <TicketListView mode={mode} tab={activeTab} />
        )}

        {canCreate && create ? (
          <CreateTicketModal
            initialDraft={incidentDraft?.seed}
            onClose={() => setCreate(false)}
            onCreated={(id) => router.push('/tickets/' + id)}
          />
        ) : null}
      </div>
    </div>
  );
}
