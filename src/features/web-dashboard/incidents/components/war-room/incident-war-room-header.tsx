'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import type {
  IncidentDetail,
  IncidentSummary,
  IncidentStreamConnectionState,
} from '@/types/incident';
import {
  extractUnlinkedHostFromTitle,
  replaceAssetRefsInText,
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import {
  getAllowedIncidentActions,
  INCIDENT_ROUTES,
} from '../../lib/incident-constants';
import {
  IncidentAssetPill,
  IncidentRackPill,
  IncidentSeverityBadge,
  IncidentStatusBadge,
  RecoveryObservedBadge,
  SseStatusPill,
} from '../shared/incident-badges';

export type WarRoomHeaderModalAction =
  | {
      type: 'confirm' | 'dismiss' | 'severity' | 'resolve' | 'close';
      incident: IncidentSummary;
    }
  | { type: 'ticket-draft' };

export function IncidentWarRoomHeader({
  incidentId,
  detail,
  assetNameMap = {},
  connectionState,
  canManageIncidents,
  isFetching,
  onRefresh,
  onOpenModal,
}: {
  incidentId: string;
  detail?: IncidentDetail;
  assetNameMap?: AssetNameMap;
  connectionState: IncidentStreamConnectionState;
  canManageIncidents: boolean;
  isFetching: boolean;
  onRefresh: () => void;
  onOpenModal: (_action: WarRoomHeaderModalAction) => void;
}) {
  const actions = detail
    ? getAllowedIncidentActions(detail.status, canManageIncidents)
    : null;
  const primaryAssetRef = detail
    ? (detail.root_asset_ref ?? detail.asset_refs[0] ?? null)
    : null;
  const displayTitle = detail
    ? replaceAssetRefsInText(detail.title, assetNameMap)
    : 'Loading Incident War Room…';
  const resolvedAsset = resolveAssetDisplayName(primaryAssetRef, assetNameMap);
  const effectiveRackId = detail
    ? (detail.rack_id ?? resolvedAsset.rackId)
    : null;
  const unlinkedHost =
    detail && !primaryAssetRef
      ? extractUnlinkedHostFromTitle(displayTitle)
      : null;
  const extraAssetCount = detail
    ? Math.max(0, detail.asset_refs.length - (primaryAssetRef ? 1 : 0))
    : 0;

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={INCIDENT_ROUTES.queue}
            className="inline-flex h-7 items-center gap-1 rounded border border-border bg-surface-2 px-2 text-xs font-medium text-foreground hover:bg-surface-3"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Incidents</span>
          </Link>
          <CopyableUserId value={incidentId} size="xs" />
          <SseStatusPill state={connectionState} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
            {displayTitle}
          </h1>
          {detail ? (
            <>
              <IncidentSeverityBadge
                severity={detail.severity}
                derivedSeverity={detail.derived_severity}
              />
              <IncidentStatusBadge status={detail.status} />
              <IncidentAssetPill
                assetRef={primaryAssetRef}
                assetNameMap={assetNameMap}
                fallbackHost={unlinkedHost}
                extraCount={extraAssetCount}
              />
              <IncidentRackPill rackId={effectiveRackId} />
              <RecoveryObservedBadge observed={detail.recovery_observed} />
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {detail && actions ? (
          <>
            {actions.canConfirm ? (
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: 'confirm', incident: detail })
                }
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Confirm & Start AI SRE
              </button>
            ) : null}
            {actions.canDismiss ? (
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: 'dismiss', incident: detail })
                }
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-critical/40 bg-critical/10 px-3 text-xs font-medium text-critical hover:bg-critical/15"
              >
                Dismiss
              </button>
            ) : null}
            {actions.canPrepareTicketDraft && !detail.ticket_id ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'ticket-draft' })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Prepare Ticket Draft
              </button>
            ) : null}
            {actions.canResolve ? (
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: 'resolve', incident: detail })
                }
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Resolve Incident
              </button>
            ) : null}
            {actions.canClose ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'close', incident: detail })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Close Incident
              </button>
            ) : null}
            {actions.canOverrideSeverity ? (
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: 'severity', incident: detail })
                }
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:bg-surface-3"
              >
                Override Severity
              </button>
            ) : null}
          </>
        ) : null}

        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>
    </header>
  );
}
