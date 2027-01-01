'use client';

import Link from 'next/link';
import { Activity, ArrowUpRight, Layers, Radio, Ticket } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import { queryKeys } from '@/lib/react-query/query-keys';
import { ticketService } from '@/services/tickets/ticket-service';
import type {
  IncidentDetail,
  IncidentSseEvent,
  IncidentTicketDraft,
} from '@/types/incident';
import {
  extractUnlinkedHostFromTitle,
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import {
  INCIDENT_DRAFT_STORAGE_KEY,
  INCIDENT_ROUTES,
} from '../../lib/incident-constants';
import {
  formatRelativeTime,
  formatUtcTimestamp,
} from '../../lib/incident-formatters';
import {
  IncidentAssetPill,
  IncidentRackPill,
  RecoveryObservedBadge,
  SignalClassBadge,
} from '../shared/incident-badges';

export function IncidentContextRail({
  detail,
  assetNameMap = {},
  latestDraft,
  recentEvents,
  canReadTickets,
  canCreateTickets,
  canPrepareTicketDraft,
  onOpenTicketDraftModal,
}: {
  detail: IncidentDetail;
  assetNameMap?: AssetNameMap;
  latestDraft: IncidentTicketDraft | null;
  recentEvents: IncidentSseEvent[];
  canReadTickets: boolean;
  canCreateTickets: boolean;
  canPrepareTicketDraft: boolean;
  onOpenTicketDraftModal: () => void;
}) {
  const primaryAssetRef = detail.root_asset_ref ?? detail.asset_refs[0] ?? null;
  const resolvedAsset = resolveAssetDisplayName(primaryAssetRef, assetNameMap);
  const effectiveRackId = detail.rack_id ?? resolvedAsset.rackId;
  const unlinkedHost = !primaryAssetRef
    ? extractUnlinkedHostFromTitle(detail.title)
    : null;
  const ticketQuery = useQuery({
    queryKey: queryKeys.tickets.detail('incident-rail', detail.ticket_id ?? 0),
    queryFn: () => ticketService.get(detail.ticket_id!),
    enabled: Boolean(detail.ticket_id && canReadTickets),
    meta: { suppressErrorToast: true },
  });

  const firingCount = detail.alerts.filter((a) => a.status === 'firing').length;
  const resolvedCount = detail.alerts.filter(
    (a) => a.status === 'resolved'
  ).length;
  const unresolvedCount = detail.alerts.filter(
    (a) => a.link_status === 'UNRESOLVED'
  ).length;
  const signalClasses = Array.from(
    new Set(detail.alerts.map((a) => a.signal_class))
  );

  const handlePromoteDraft = () => {
    if (!latestDraft || typeof window === 'undefined') return;
    window.sessionStorage.setItem(
      INCIDENT_DRAFT_STORAGE_KEY,
      JSON.stringify(latestDraft)
    );
  };

  return (
    <aside className="w-full space-y-4 xl:w-[360px] shrink-0">
      <DetailSection
        title="Scope & Affected Assets"
        icon={<Layers className="size-3.5 text-primary" />}
        count={detail.asset_refs.length}
      >
        <dl className="space-y-2.5 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Site / Room</dt>
            <dd className="font-mono text-foreground">
              {[detail.site_id, detail.room_id].filter(Boolean).join(' / ') ||
                '—'}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">Root Asset</dt>
            <dd className="flex flex-wrap items-center gap-1.5">
              <IncidentAssetPill
                assetRef={primaryAssetRef}
                assetNameMap={assetNameMap}
                fallbackHost={unlinkedHost}
              />
              <IncidentRackPill rackId={effectiveRackId} />
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">Affected Assets</dt>
            <dd className="flex flex-wrap gap-1.5">
              {detail.asset_refs.length === 0 ? (
                <span className="text-muted-foreground">None</span>
              ) : (
                detail.asset_refs.map((ref) => (
                  <IncidentAssetPill
                    key={ref}
                    assetRef={ref}
                    assetNameMap={assetNameMap}
                  />
                ))
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <dt className="text-muted-foreground">Opened</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {formatUtcTimestamp(detail.opened_at)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Updated</dt>
            <dd className="font-mono tabular-nums text-muted-foreground">
              {formatRelativeTime(detail.updated_at)}
            </dd>
          </div>
          {detail.last_alert_at ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Last Alert</dt>
              <dd className="font-mono tabular-nums text-foreground">
                {formatUtcTimestamp(detail.last_alert_at)}
              </dd>
            </div>
          ) : null}
          {detail.dismiss_reason ? (
            <div className="space-y-1 border-t border-border pt-2">
              <dt className="text-muted-foreground">Dismiss Reason</dt>
              <dd className="whitespace-pre-wrap text-foreground">
                {detail.dismiss_reason}
              </dd>
            </div>
          ) : null}
          {detail.resolution_summary ? (
            <div className="space-y-1 border-t border-border pt-2">
              <dt className="text-muted-foreground">Resolution Summary</dt>
              <dd className="whitespace-pre-wrap text-foreground">
                {detail.resolution_summary}
              </dd>
            </div>
          ) : null}
          {detail.closure_note ? (
            <div className="space-y-1 border-t border-border pt-2">
              <dt className="text-muted-foreground">Closure Note</dt>
              <dd className="whitespace-pre-wrap text-foreground">
                {detail.closure_note}
              </dd>
            </div>
          ) : null}
        </dl>
      </DetailSection>

      <DetailSection
        title="Flow 04 Ticket Linkage"
        icon={<Ticket className="size-3.5 text-primary" />}
      >
        <div className="space-y-3 p-3.5 text-xs">
          {detail.ticket_id ? (
            <div className="space-y-2 rounded border border-border bg-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-foreground">
                  Ticket #{detail.ticket_id}
                </span>
                {ticketQuery.data?.state ? (
                  <span className="rounded border border-border bg-surface-1 px-2 py-0.5 font-mono text-xs text-primary">
                    {ticketQuery.data.state}
                  </span>
                ) : null}
              </div>
              {ticketQuery.data ? (
                <p className="font-medium text-foreground">
                  {ticketQuery.data.title}
                </p>
              ) : null}
              {canReadTickets ? (
                <Link
                  href={INCIDENT_ROUTES.ticketDetail(detail.ticket_id)}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span>Open Ticket Workspace</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : latestDraft ? (
            <div className="space-y-2 rounded border border-primary/35 bg-primary/8 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Reviewed Ticket Draft Ready
                </span>
                <span className="font-mono text-muted-foreground">
                  rev:{latestDraft.revision}
                </span>
              </div>
              <CopyableUserId value={latestDraft.draft_id} size="xs" />
              <p className="line-clamp-2 text-muted-foreground">
                {latestDraft.title}
              </p>
              {canCreateTickets ? (
                <Link
                  href={`/tickets?incidentId=${encodeURIComponent(detail.incident_id)}&draftId=${encodeURIComponent(latestDraft.draft_id)}`}
                  onClick={handlePromoteDraft}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <span>Promote to Flow 04 Ticket</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-muted-foreground">
                No Ticket created yet (F3-BR-09: Alerts & Candidates never
                auto-create Tickets).
              </p>
              {canPrepareTicketDraft ? (
                <button
                  type="button"
                  onClick={onOpenTicketDraftModal}
                  className="inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  Prepare Reviewed Ticket Draft
                </button>
              ) : null}
            </div>
          )}
        </div>
      </DetailSection>

      <DetailSection
        title="Signal & Recovery Health"
        icon={<Activity className="size-3.5 text-primary" />}
      >
        <div className="space-y-3 p-3.5 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
            <div className="rounded border border-border bg-surface-2 p-2">
              <div className="text-sm font-semibold text-critical">
                {firingCount}
              </div>
              <div className="text-muted-foreground">Firing</div>
            </div>
            <div className="rounded border border-border bg-surface-2 p-2">
              <div className="text-sm font-semibold text-neon-green">
                {resolvedCount}
              </div>
              <div className="text-muted-foreground">Resolved</div>
            </div>
            <div className="rounded border border-border bg-surface-2 p-2">
              <div
                className={`text-sm font-semibold ${
                  unresolvedCount > 0 ? 'text-amber' : 'text-foreground'
                }`}
              >
                {unresolvedCount}
              </div>
              <div className="text-muted-foreground">Unlinked</div>
            </div>
          </div>

          {signalClasses.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {signalClasses.map((sc) => (
                <SignalClassBadge key={sc} signalClass={sc} />
              ))}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-muted-foreground">Recovery Watcher</span>
            {detail.recovery_observed ? (
              <RecoveryObservedBadge observed />
            ) : (
              <span className="font-mono text-muted-foreground">
                Awaiting clear + 60s hold
              </span>
            )}
          </div>

          {recentEvents.length > 0 ? (
            <div className="space-y-1 border-t border-border pt-2">
              <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
                <Radio className="size-3 text-neon-green" aria-hidden="true" />
                <span>Live SSE Updates</span>
              </div>
              <ul className="space-y-1 font-mono text-xs">
                {recentEvents.slice(0, 3).map((evt, i) => (
                  <li
                    key={`${evt.id ?? 'evt'}-${i}`}
                    className="flex justify-between gap-2 text-muted-foreground"
                  >
                    <span className="truncate text-foreground">
                      {evt.event}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatRelativeTime(evt.receivedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </DetailSection>
    </aside>
  );
}
