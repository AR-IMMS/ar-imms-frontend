'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, Network, RefreshCw, Sparkles } from 'lucide-react';
import { useCursorPagination } from '@/features/web-dashboard/fleet-management/hooks/useCursorPagination';
import { useAiChat } from '@/hooks/ai-chat/use-ai-chat';
import { useIncidentAssetNames } from '@/hooks/incidents/use-incident-asset-names';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import {
  useIncidentDetailQuery,
  useIncidentsQuery,
} from '@/hooks/incidents/use-incident-queries';
import { useIncidentEventStream } from '@/hooks/incidents/use-incident-stream';
import {
  useActiveMaintenanceWindowsQuery,
  usePendingScheduleProposalsQuery,
} from '@/hooks/scheduling/use-scheduling-radar';
import { useUiConfigStore } from '@/stores/ui-config-store';
import type { IncidentSeverity, IncidentSummary } from '@/types/incident';
import {
  INCIDENT_FALLBACK_POLL_MS,
  INCIDENT_PAGE_SIZE,
  INCIDENT_QUEUE_BUCKET_OPTIONS,
  INCIDENT_ROUTES,
  type IncidentQueueBucket,
} from '../../lib/incident-constants';
import { resolveAssetDisplayName } from '../../lib/incident-asset-display';
import { useIncidentStore } from '../../hooks/useIncidentStore';
import { AiSreCopilotDrawer } from '../copilot/ai-sre-copilot-drawer';
import { BulkDismissCandidatesModal } from '../modals/bulk-dismiss-modal';
import { ConfirmDismissIncidentModal } from '../modals/confirm-dismiss-modal';
import { OverrideIncidentSeverityModal } from '../modals/override-severity-modal';
import { RequestScheduleProposalModal } from '../modals/request-schedule-proposal-modal';
import { ResolveCloseIncidentModal } from '../modals/resolve-close-modal';
import { PrepareTicketDraftModal } from '../modals/ticket-draft-modal';
import { SseStatusPill } from '../shared/incident-badges';
import { IncidentCursorPagination } from '../shared/incident-state-views';
import {
  INITIAL_INCIDENT_FILTERS,
  IncidentQueueFilters,
  parseInitialIncidentFilters,
  toListIncidentsParams,
  type IncidentQueueFiltersValue,
} from './incident-queue-filters';
import { IncidentQueueTable } from './incident-queue-table';
import {
  IncidentQuickDrawer,
  type QuickDrawerModalRequest,
} from './incident-quick-drawer';
import { RacksScheduleRadarCard } from './racks-schedule-radar-card';
import { ShiftPulseCard } from './shift-pulse-card';

const EMPTY_INCIDENTS: IncidentSummary[] = [];

export default function IncidentQueueView() {
  const searchParams = useSearchParams();
  const permissions = useIncidentPermissions();
  const [bucket, setBucket] = useState<IncidentQueueBucket>('all');
  const [filters, setFilters] = useState<IncidentQueueFiltersValue>(() =>
    parseInitialIncidentFilters(searchParams)
  );
  const [activeModal, setActiveModal] =
    useState<QuickDrawerModalRequest | null>(null);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Set<string>>(
    () => new Set()
  );
  const [bulkDismissOpen, setBulkDismissOpen] = useState(false);

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotContext, setCopilotContext] = useState<{
    incidentId: string | null;
    assetRef: string | null;
  }>({ incidentId: null, assetRef: null });

  const [draftIncidentId, setDraftIncidentId] = useState<string | null>(null);
  const [proposalContext, setProposalContext] = useState<{
    incidentId: string | null;
    assetRefs: string[];
  } | null>(null);

  const prevSidebarCollapsedRef = useRef<boolean | null>(null);

  const selectedIncidentId = useIncidentStore((s) => s.selectedIncidentId);
  const setSelectedIncidentId = useIncidentStore(
    (s) => s.setSelectedIncidentId
  );

  const pagination = useCursorPagination();
  const stream = useIncidentEventStream(permissions.canReadIncidents);
  const assetNameMap = useIncidentAssetNames(permissions.canReadAssetGraph);
  const aiChat = useAiChat(copilotOpen && permissions.canReadIncidents);

  const activeWindowsQuery = useActiveMaintenanceWindowsQuery(
    permissions.canReadScheduling
  );
  const pendingProposalsQuery = usePendingScheduleProposalsQuery(
    permissions.canReadScheduling
  );
  const draftDetailQuery = useIncidentDetailQuery(
    draftIncidentId,
    Boolean(draftIncidentId)
  );

  // Auto-collapse sidebar into 64px icon-rail on <1600px viewports when AI Drawer opens.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const store = useUiConfigStore.getState();
    if (copilotOpen) {
      if (
        window.innerWidth < 1600 &&
        prevSidebarCollapsedRef.current === null
      ) {
        prevSidebarCollapsedRef.current = store.isCollapsed;
        if (!store.isCollapsed) {
          store.setCollapsed(true);
        }
      }
    } else if (prevSidebarCollapsedRef.current !== null) {
      store.setCollapsed(prevSidebarCollapsedRef.current);
      prevSidebarCollapsedRef.current = null;
    }
  }, [copilotOpen]);

  const bucketDef = INCIDENT_QUEUE_BUCKET_OPTIONS.find(
    (opt) => opt.key === bucket
  );

  const serverBucketStatus =
    filters.status === 'ALL' && bucketDef?.statuses?.length === 1
      ? bucketDef.statuses[0]
      : undefined;

  const queryParams = useMemo(
    () => ({
      page_size: INCIDENT_PAGE_SIZE,
      ...(pagination.cursor ? { cursor: pagination.cursor } : {}),
      ...toListIncidentsParams(filters),
      ...(serverBucketStatus ? { status: serverBucketStatus } : {}),
    }),
    [filters, pagination.cursor, serverBucketStatus]
  );

  const incidentsQuery = useIncidentsQuery(
    queryParams,
    permissions.canReadIncidents,
    stream.isFallbackPolling ? INCIDENT_FALLBACK_POLL_MS : false
  );

  const rawIncidents = incidentsQuery.data?.data ?? EMPTY_INCIDENTS;
  const activeWindows = activeWindowsQuery.data?.data ?? [];
  const pendingProposals = pendingProposalsQuery.data?.data ?? [];
  const suppressedAlertCount = activeWindows.reduce(
    (sum, w) => sum + (w.suppressed_alert_count ?? 0),
    0
  );

  const visibleIncidents = useMemo(() => {
    const allowedStatuses = bucketDef?.statuses ?? null;
    const term = filters.search.trim().toLowerCase();

    return rawIncidents.filter((item) => {
      if (allowedStatuses && !allowedStatuses.includes(item.status)) {
        return false;
      }
      if (!term) return true;
      const resolvedLabel = resolveAssetDisplayName(
        item.root_asset_ref,
        assetNameMap
      ).label.toLowerCase();
      return (
        item.incident_id.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        (item.root_asset_ref ?? '').toLowerCase().includes(term) ||
        resolvedLabel.includes(term) ||
        (item.rack_id ?? '').toLowerCase().includes(term)
      );
    });
  }, [assetNameMap, bucketDef, filters.search, rawIncidents]);

  const candidateCount = useMemo(
    () => rawIncidents.filter((i) => i.status === 'CANDIDATE').length,
    [rawIncidents]
  );

  const resetSelectionsAndCursor = useCallback(() => {
    pagination.reset();
    setSelectedIncidentId(null);
    setSelectedCandidateIds(new Set());
  }, [pagination, setSelectedIncidentId]);

  const handleFiltersChange = (next: IncidentQueueFiltersValue) => {
    setFilters(next);
    resetSelectionsAndCursor();
  };

  const handleFilterSeverity = (severity: IncidentSeverity | 'ALL') => {
    handleFiltersChange({ ...filters, severity });
  };

  const handleToggleCandidate = (incidentId: string) => {
    setSelectedCandidateIds((prev) => {
      const next = new Set(prev);
      if (next.has(incidentId)) {
        next.delete(incidentId);
      } else {
        next.add(incidentId);
      }
      return next;
    });
  };

  const handleToggleAllCandidates = (candidateIds: string[]) => {
    setSelectedCandidateIds((prev) => {
      const allSelected = candidateIds.every((id) => prev.has(id));
      return allSelected ? new Set() : new Set(candidateIds);
    });
  };

  const openCopilot = useCallback(
    (ctx?: { incidentId: string | null; assetRef: string | null }) => {
      setSelectedIncidentId(null);
      if (ctx) {
        setCopilotContext(ctx);
      }
      setCopilotOpen(true);
    },
    [setSelectedIncidentId]
  );

  const handleAskShiftBriefing = () => {
    openCopilot({ incidentId: null, assetRef: null });
    void aiChat.sendMessage({
      message:
        'Summarize active critical and high incidents, highlight affected racks, and recommend triage priority.',
    });
  };

  const handleAskAiForIncident = (incident: IncidentSummary) => {
    openCopilot({
      incidentId: incident.incident_id,
      assetRef: incident.root_asset_ref,
    });
    void aiChat.sendMessage({
      message: `Investigate ${incident.incident_id} (${incident.title}) on ${incident.root_asset_ref ?? 'its host'} and suggest remediation.`,
      contextIncidentId: incident.incident_id,
      contextAssetRef: incident.root_asset_ref,
    });
  };

  const handleInspectProposals = () => {
    const first = pendingProposals[0];
    setProposalContext({
      incidentId: first?.incident_id ?? null,
      assetRefs: first?.target_asset_refs ?? [],
    });
  };

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-2.5">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
            Incident Queue
          </h1>
          <SseStatusPill state={stream.connectionState} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canReadAlerts ? (
            <Link
              href={INCIDENT_ROUTES.alerts}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BellRing className="size-3.5" aria-hidden="true" />
              <span>Live Alerts</span>
            </Link>
          ) : null}
          {permissions.canReadAssetGraph ? (
            <Link
              href={INCIDENT_ROUTES.graph}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Network className="size-3.5" aria-hidden="true" />
              <span>Asset Graph</span>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => void incidentsQuery.refetch()}
            disabled={incidentsQuery.isFetching}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${incidentsQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          {permissions.canReadIncidents ? (
            <button
              type="button"
              aria-pressed={copilotOpen}
              onClick={() => {
                if (copilotOpen) {
                  setCopilotOpen(false);
                } else {
                  openCopilot();
                }
              }}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                copilotOpen
                  ? 'border-primary/50 bg-primary/15 text-primary'
                  : 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
              }`}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>{copilotOpen ? 'AI SRE Open' : 'Ask AI SRE'}</span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex flex-1 min-w-0 min-h-0 flex-col gap-3 overflow-hidden p-4">
          <div className="grid shrink-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <ShiftPulseCard
              incidents={rawIncidents}
              suppressedAlertCount={suppressedAlertCount}
              selectedSeverity={filters.severity}
              onFilterSeverity={handleFilterSeverity}
              onReviewCandidates={() => {
                setBucket(candidateCount > 0 ? 'candidates' : 'active');
                resetSelectionsAndCursor();
              }}
              onAskShiftBriefing={handleAskShiftBriefing}
            />
            <RacksScheduleRadarCard
              incidents={rawIncidents}
              activeRackFilter={filters.rackId}
              canReadAssetGraph={permissions.canReadAssetGraph}
              canReadScheduling={permissions.canReadScheduling}
              activeWindows={activeWindows}
              pendingProposals={pendingProposals}
              hasMoreProposals={Boolean(pendingProposalsQuery.data?.nextCursor)}
              onSelectRack={(rackId) =>
                handleFiltersChange({ ...filters, rackId })
              }
              onInspectProposals={handleInspectProposals}
            />
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <nav
              aria-label="Incident queue triage buckets"
              className="flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface-2 p-0.5"
            >
              {INCIDENT_QUEUE_BUCKET_OPTIONS.map((option) => {
                const active = bucket === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setBucket(option.key);
                      resetSelectionsAndCursor();
                    }}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? 'bg-surface-1 text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>{option.label}</span>
                    {option.key === 'candidates' && candidateCount > 0 ? (
                      <span className="rounded bg-amber/15 px-1.5 font-mono text-[11px] tabular-nums text-amber">
                        {candidateCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="shrink-0">
            <IncidentQueueFilters
              value={filters}
              canReadAssetTopology={permissions.canReadAssetGraph}
              selectedCandidateCount={selectedCandidateIds.size}
              canManageIncidents={permissions.canManageIncidents}
              onOpenBulkDismiss={() => setBulkDismissOpen(true)}
              onChange={handleFiltersChange}
              onReset={() => handleFiltersChange(INITIAL_INCIDENT_FILTERS)}
            />
          </div>

          <IncidentQueueTable
            incidents={visibleIncidents}
            selectedIncidentId={selectedIncidentId}
            selectedCandidateIds={selectedCandidateIds}
            canManageIncidents={permissions.canManageIncidents}
            assetNameMap={assetNameMap}
            isLoading={incidentsQuery.isLoading}
            isError={incidentsQuery.isError}
            error={incidentsQuery.error}
            isFetching={incidentsQuery.isFetching}
            onRetry={() => void incidentsQuery.refetch()}
            onSelectIncident={(id) => {
              setCopilotOpen(false);
              setSelectedIncidentId(id);
            }}
            onToggleCandidate={handleToggleCandidate}
            onToggleAllCandidates={handleToggleAllCandidates}
            onQuickConfirm={(incident) =>
              setActiveModal({ type: 'confirm', incident })
            }
            onQuickDismiss={(incident) =>
              setActiveModal({ type: 'dismiss', incident })
            }
            onAskAi={
              permissions.canReadIncidents ? handleAskAiForIncident : undefined
            }
          />

          <div className="shrink-0">
            <IncidentCursorPagination
              pageIndex={pagination.pageIndex}
              itemCount={visibleIncidents.length}
              hasPrevious={pagination.hasPrevious}
              nextCursor={incidentsQuery.data?.nextCursor}
              isLoading={incidentsQuery.isLoading}
              isFetching={incidentsQuery.isFetching}
              isError={incidentsQuery.isError}
              onPrevious={() => {
                setSelectedCandidateIds(new Set());
                pagination.goToPrevious();
              }}
              onNext={() => {
                setSelectedCandidateIds(new Set());
                pagination.goToNext(incidentsQuery.data?.nextCursor);
              }}
            />
          </div>
        </div>

        <AiSreCopilotDrawer
          isOpen={copilotOpen}
          sessions={aiChat.sessions}
          activeSessionId={aiChat.sessionId}
          turns={aiChat.turns}
          streamState={aiChat.streamState}
          isSending={aiChat.isSending}
          lastCompletedAnnouncement={aiChat.lastCompletedAnnouncement}
          contextIncidentId={copilotContext.incidentId}
          contextAssetRef={copilotContext.assetRef}
          assetNameMap={assetNameMap}
          canManageIncidents={permissions.canManageIncidents}
          canManageScheduling={permissions.canManageScheduling}
          onClose={() => setCopilotOpen(false)}
          onClearContext={() =>
            setCopilotContext({ incidentId: null, assetRef: null })
          }
          onSelectSession={(id) => void aiChat.selectSession(id)}
          onNewChat={aiChat.startNewChat}
          onSendMessage={(message) =>
            void aiChat.sendMessage({
              message,
              contextIncidentId: copilotContext.incidentId,
              contextAssetRef: copilotContext.assetRef,
            })
          }
          onReviewTicketDraft={(incidentId) => setDraftIncidentId(incidentId)}
          onRequestScheduleProposal={(incidentId, assetRef) =>
            setProposalContext({
              incidentId,
              assetRefs: assetRef ? [assetRef] : [],
            })
          }
        />
      </div>

      {selectedIncidentId && !copilotOpen ? (
        <IncidentQuickDrawer
          incidentId={selectedIncidentId}
          canManageIncidents={permissions.canManageIncidents}
          hasExternalModalOpen={Boolean(activeModal)}
          assetNameMap={assetNameMap}
          onClose={() => setSelectedIncidentId(null)}
          onOpenModal={setActiveModal}
        />
      ) : null}

      {activeModal?.type === 'confirm' || activeModal?.type === 'dismiss' ? (
        <ConfirmDismissIncidentModal
          incident={activeModal.incident}
          mode={activeModal.type}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      {activeModal?.type === 'severity' ? (
        <OverrideIncidentSeverityModal
          incident={activeModal.incident}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      {activeModal?.type === 'resolve' || activeModal?.type === 'close' ? (
        <ResolveCloseIncidentModal
          incident={activeModal.incident}
          mode={activeModal.type}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      {bulkDismissOpen ? (
        <BulkDismissCandidatesModal
          incidentIds={[...selectedCandidateIds]}
          onCompleted={() => setSelectedCandidateIds(new Set())}
          onClose={() => setBulkDismissOpen(false)}
        />
      ) : null}
      {draftIncidentId && draftDetailQuery.data ? (
        <PrepareTicketDraftModal
          detail={draftDetailQuery.data}
          canCreateTickets={permissions.canCreateTickets}
          onDraftPrepared={() => {}}
          onClose={() => setDraftIncidentId(null)}
        />
      ) : null}
      {proposalContext ? (
        <RequestScheduleProposalModal
          incidentId={proposalContext.incidentId}
          initialAssetRefs={proposalContext.assetRefs}
          onClose={() => setProposalContext(null)}
        />
      ) : null}
    </div>
  );
}
