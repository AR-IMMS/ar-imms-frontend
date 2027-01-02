'use client';

import { useState } from 'react';
import { useRetryIncidentInvestigationMutation } from '@/hooks/incidents/use-incident-mutations';
import { useIncidentAssetNames } from '@/hooks/incidents/use-incident-asset-names';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import { useIncidentDetailQuery } from '@/hooks/incidents/use-incident-queries';
import { useIncidentEventStream } from '@/hooks/incidents/use-incident-stream';
import {
  isMaintenanceApiUnavailable,
  useMaintenanceActivitiesQuery,
} from '@/hooks/maintenance/use-maintenance-queries';
import type {
  IncidentTicketDraft,
  InvestigationChecklistDraftItem,
} from '@/types/incident';
import {
  getAllowedIncidentActions,
  INCIDENT_FALLBACK_POLL_MS,
} from '../../lib/incident-constants';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import {
  useIncidentStore,
  type IncidentWarRoomTab,
} from '../../hooks/useIncidentStore';
import { NormalizedAlertsTable } from '../alerts/normalized-alerts-table';
import { BlastRadiusExplorer } from '../graph/blast-radius-explorer';
import { CreateMaintenanceModal } from '../maintenance/create-maintenance-modal';
import { ConfirmDismissIncidentModal } from '../modals/confirm-dismiss-modal';
import { IncidentFeedbackModal } from '../modals/incident-feedback-modal';
import { OverrideIncidentSeverityModal } from '../modals/override-severity-modal';
import { ResolveCloseIncidentModal } from '../modals/resolve-close-modal';
import { PrepareTicketDraftModal } from '../modals/ticket-draft-modal';
import {
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { AiInvestigationTab } from './ai-investigation-tab';
import { IncidentContextRail } from './incident-context-rail';
import { IncidentLifecycleStepper } from './incident-lifecycle-stepper';
import { IncidentMaintenanceTab } from './incident-maintenance-tab';
import {
  IncidentWarRoomHeader,
  type WarRoomHeaderModalAction,
} from './incident-war-room-header';

type WarRoomModal =
  | WarRoomHeaderModalAction
  | { type: 'feedback'; investigationId?: string | null }
  | {
      type: 'create-maintenance';
      draftSteps?: InvestigationChecklistDraftItem[];
    };

export default function IncidentWarRoomView({
  incidentId,
}: {
  incidentId: string;
}) {
  const permissions = useIncidentPermissions();
  const activeTab = useIncidentStore((s) => s.activeWarRoomTab);
  const setActiveTab = useIncidentStore((s) => s.setActiveWarRoomTab);
  const focusedAssetRef = useIncidentStore((s) => s.focusedAssetRef);
  const setFocusedAssetRef = useIncidentStore((s) => s.setFocusedAssetRef);
  const jumpToBlastRadiusNode = useIncidentStore(
    (s) => s.jumpToBlastRadiusNode
  );

  const [modal, setModal] = useState<WarRoomModal | null>(null);
  const [latestDraft, setLatestDraft] = useState<IncidentTicketDraft | null>(
    null
  );
  const retryInvestigation = useRetryIncidentInvestigationMutation();
  const { getKeyFor: getRetryKey, resetKey: resetRetryKey } =
    useIdempotentKey();

  const stream = useIncidentEventStream(
    permissions.canReadIncidents,
    incidentId
  );
  const detailQuery = useIncidentDetailQuery(
    incidentId,
    permissions.canReadIncidents,
    stream.isFallbackPolling ? INCIDENT_FALLBACK_POLL_MS : false
  );

  const detail = detailQuery.data;
  const assetNameMap = useIncidentAssetNames(permissions.canReadAssetGraph);
  const maintenanceProbeQuery = useMaintenanceActivitiesQuery(
    { incident_id: detail?.incident_id },
    Boolean(detail && permissions.canReadMaintenance)
  );
  const maintenanceUnavailable =
    maintenanceProbeQuery.isError &&
    isMaintenanceApiUnavailable(maintenanceProbeQuery.error);
  const actions = detail
    ? getAllowedIncidentActions(detail.status, permissions.canManageIncidents)
    : null;

  const handleRetryInvestigation = () => {
    if (!detail) return;
    const idempotencyKey = getRetryKey(
      `retry-inv:${detail.incident_id}:${detail.investigation_runs?.length ?? 0}`
    );
    retryInvestigation.mutate(
      { incidentId: detail.incident_id, idempotencyKey },
      { onSuccess: resetRetryKey }
    );
  };

  const tabs: ReadonlyArray<{ key: IncidentWarRoomTab; label: string }> = [
    { key: 'overview', label: 'Overview & AI SRE' },
    { key: 'alerts', label: `Alerts (${detail?.alerts.length ?? 0})` },
    {
      key: 'blast-radius',
      label: `Blast Radius (${detail?.blast_radius_asset_refs.length ?? 0})`,
    },
    {
      key: 'maintenance',
      label: `Maintenance (${detail?.maintenance_activity_ids.length ?? 0})`,
    },
  ];

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <IncidentWarRoomHeader
        incidentId={incidentId}
        detail={detail}
        assetNameMap={assetNameMap}
        connectionState={stream.connectionState}
        canManageIncidents={permissions.canManageIncidents}
        isFetching={detailQuery.isFetching}
        onRefresh={() => void detailQuery.refetch()}
        onOpenModal={setModal}
      />

      <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
        {detailQuery.isError ? (
          <IncidentErrorState
            error={detailQuery.error}
            fallbackMessage="Could not load Incident detail."
            onRetry={() => void detailQuery.refetch()}
            isRetrying={detailQuery.isFetching}
          />
        ) : detailQuery.isLoading || !detail ? (
          <IncidentTableSkeleton rows={6} />
        ) : (
          <>
            <IncidentLifecycleStepper status={detail.status} />

            <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1 space-y-4">
                <nav
                  aria-label="War Room sections"
                  className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-1"
                >
                  {tabs.map((tab) => {
                    const active = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setActiveTab(tab.key)}
                        className={`inline-flex h-8 cursor-pointer items-center rounded-md border px-3 text-xs font-medium transition-colors ${
                          active
                            ? 'border-primary/40 bg-primary/12 font-semibold text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>

                {activeTab === 'overview' ? (
                  <AiInvestigationTab
                    detail={detail}
                    canManageMaintenance={permissions.canManageMaintenance}
                    canRetryInvestigation={Boolean(
                      actions?.canRetryInvestigation
                    )}
                    canSubmitFeedback={Boolean(actions?.canSubmitFeedback)}
                    isRetryingInvestigation={retryInvestigation.isPending}
                    maintenanceUnavailable={maintenanceUnavailable}
                    onJumpToAsset={jumpToBlastRadiusNode}
                    onRetryInvestigation={handleRetryInvestigation}
                    onOpenFeedback={(investigationId) =>
                      setModal({ type: 'feedback', investigationId })
                    }
                    onCreateMaintenanceFromDraft={(draftSteps) =>
                      setModal({ type: 'create-maintenance', draftSteps })
                    }
                  />
                ) : activeTab === 'alerts' ? (
                  <NormalizedAlertsTable
                    alerts={detail.alerts}
                    assetNameMap={assetNameMap}
                    hideIncidentColumn
                  />
                ) : activeTab === 'blast-radius' ? (
                  <BlastRadiusExplorer
                    rootAssetRef={detail.root_asset_ref}
                    fallbackAssetRefs={detail.blast_radius_asset_refs}
                    focusedAssetRef={focusedAssetRef}
                    onSelectAssetRef={setFocusedAssetRef}
                  />
                ) : (
                  <IncidentMaintenanceTab
                    detail={detail}
                    canReadMaintenance={permissions.canReadMaintenance}
                    canManageMaintenance={permissions.canManageMaintenance}
                    canExecuteMaintenance={permissions.canExecuteMaintenance}
                    onOpenCreateModal={() =>
                      setModal({ type: 'create-maintenance' })
                    }
                  />
                )}
              </div>

              <IncidentContextRail
                detail={detail}
                assetNameMap={assetNameMap}
                latestDraft={latestDraft}
                recentEvents={stream.recentEvents}
                canReadTickets={permissions.canReadTickets}
                canCreateTickets={permissions.canCreateTickets}
                canPrepareTicketDraft={Boolean(actions?.canPrepareTicketDraft)}
                onOpenTicketDraftModal={() =>
                  setModal({ type: 'ticket-draft' })
                }
              />
            </div>
          </>
        )}
      </div>

      {modal?.type === 'confirm' || modal?.type === 'dismiss' ? (
        <ConfirmDismissIncidentModal
          incident={modal.incident}
          mode={modal.type}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.type === 'severity' ? (
        <OverrideIncidentSeverityModal
          incident={modal.incident}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.type === 'resolve' || modal?.type === 'close' ? (
        <ResolveCloseIncidentModal
          incident={modal.incident}
          mode={modal.type}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.type === 'ticket-draft' && detail ? (
        <PrepareTicketDraftModal
          detail={detail}
          canCreateTickets={permissions.canCreateTickets}
          onDraftPrepared={setLatestDraft}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.type === 'feedback' && detail ? (
        <IncidentFeedbackModal
          incidentId={detail.incident_id}
          defaultInvestigationId={modal.investigationId}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.type === 'create-maintenance' && detail ? (
        <CreateMaintenanceModal
          defaultTicketId={detail.ticket_id}
          defaultIncidentId={detail.incident_id}
          defaultAssetIds={detail.asset_refs}
          initialChecklistDraft={modal.draftSteps}
          onCreated={() => setActiveTab('maintenance')}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
