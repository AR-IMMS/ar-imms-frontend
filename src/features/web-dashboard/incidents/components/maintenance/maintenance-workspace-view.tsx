'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, RefreshCw, X } from 'lucide-react';
import { useCursorPagination } from '@/features/web-dashboard/fleet-management/hooks/useCursorPagination';
import { useIncidentPermissions } from '@/hooks/incidents/use-incident-permissions';
import {
  isMaintenanceApiUnavailable,
  useMaintenanceActivitiesQuery,
} from '@/hooks/maintenance/use-maintenance-queries';
import {
  MAINTENANCE_STATUSES,
  type MaintenanceActivity,
  type MaintenanceStatus,
} from '@/types/maintenance';
import { INCIDENT_PAGE_SIZE } from '../../lib/incident-constants';
import { MAINTENANCE_STATUS_META } from '../../lib/incident-domain-constants';
import { IncidentCursorPagination } from '../shared/incident-state-views';
import { AbortCancelMaintenanceModal } from './abort-cancel-maintenance-modal';
import { CompleteMaintenanceModal } from './complete-maintenance-modal';
import { CreateMaintenanceModal } from './create-maintenance-modal';
import {
  MaintenanceDetailDrawer,
  type MaintenanceActionModalRequest,
} from './maintenance-detail-drawer';
import { StartMaintenanceConfirmModal } from './start-maintenance-confirm-modal';
import { MaintenanceActivityTable } from './maintenance-table';
import { MaintenanceUnavailableNotice } from './maintenance-unavailable-notice';

const EMPTY_ACTIVITIES: MaintenanceActivity[] = [];

export default function MaintenanceWorkspaceView() {
  const searchParams = useSearchParams();
  const permissions = useIncidentPermissions();
  const pagination = useCursorPagination();

  const [statusFilter, setStatusFilter] = useState<MaintenanceStatus | 'ALL'>(
    'ALL'
  );
  const [ticketIdFilter, setTicketIdFilter] = useState(
    searchParams.get('ticketId') ?? ''
  );
  const [incidentIdFilter, setIncidentIdFilter] = useState(
    searchParams.get('incidentId') ?? ''
  );
  const [assetIdFilter, setAssetIdFilter] = useState(
    searchParams.get('assetId') ?? ''
  );
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    searchParams.get('activityId')
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [actionModal, setActionModal] =
    useState<MaintenanceActionModalRequest | null>(null);

  const queryParams = useMemo(() => {
    const parsedTicket = Number(ticketIdFilter.trim());
    return {
      page_size: INCIDENT_PAGE_SIZE,
      ...(pagination.cursor ? { cursor: pagination.cursor } : {}),
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      ...(Number.isInteger(parsedTicket) && parsedTicket > 0
        ? { ticket_id: parsedTicket }
        : {}),
      ...(incidentIdFilter.trim()
        ? { incident_id: incidentIdFilter.trim() }
        : {}),
      ...(assetIdFilter.trim() ? { asset_id: assetIdFilter.trim() } : {}),
    };
  }, [
    assetIdFilter,
    incidentIdFilter,
    pagination.cursor,
    statusFilter,
    ticketIdFilter,
  ]);

  const listQuery = useMaintenanceActivitiesQuery(
    queryParams,
    permissions.canReadMaintenance
  );
  const activities = listQuery.data?.data ?? EMPTY_ACTIVITIES;
  const isBackendPending =
    listQuery.isError && isMaintenanceApiUnavailable(listQuery.error);
  const hasFilter =
    statusFilter !== 'ALL' ||
    ticketIdFilter.trim().length > 0 ||
    incidentIdFilter.trim().length > 0 ||
    assetIdFilter.trim().length > 0;

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Maintenance Activities
        </h1>

        <div className="flex items-center gap-2">
          {permissions.canManageMaintenance ? (
            <button
              type="button"
              disabled={isBackendPending}
              title={
                isBackendPending
                  ? 'Maintenance Activities API pending backend (ISSUE-B3-05)'
                  : undefined
              }
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create Activity</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void listQuery.refetch()}
            disabled={listQuery.isFetching}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${listQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-hidden p-5">
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select
            aria-label="Filter maintenance by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as MaintenanceStatus | 'ALL');
              pagination.reset();
            }}
            className="h-9 rounded-md border border-input bg-surface-1 px-2.5 text-xs text-foreground"
          >
            <option value="ALL">Status: All</option>
            {MAINTENANCE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {MAINTENANCE_STATUS_META[st].label}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            aria-label="Filter by ticket_id"
            value={ticketIdFilter}
            onChange={(e) => {
              setTicketIdFilter(e.target.value);
              pagination.reset();
            }}
            placeholder="ticket_id…"
            className="h-9 w-36 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
          />

          <input
            type="text"
            aria-label="Filter by incident_id"
            value={incidentIdFilter}
            onChange={(e) => {
              setIncidentIdFilter(e.target.value);
              pagination.reset();
            }}
            placeholder="incident_id…"
            className="h-9 w-48 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
          />

          <input
            type="text"
            aria-label="Filter by asset_id"
            value={assetIdFilter}
            onChange={(e) => {
              setAssetIdFilter(e.target.value);
              pagination.reset();
            }}
            placeholder="asset_id…"
            className="h-9 w-48 rounded-md border border-input bg-surface-1 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground"
          />

          {hasFilter ? (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setTicketIdFilter('');
                setIncidentIdFilter('');
                setAssetIdFilter('');
                pagination.reset();
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-2 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        {isBackendPending ? (
          <MaintenanceUnavailableNotice
            onRetry={() => void listQuery.refetch()}
            isRetrying={listQuery.isFetching}
          />
        ) : (
          <MaintenanceActivityTable
            activities={activities}
            selectedActivityId={selectedActivityId}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            error={listQuery.error}
            isFetching={listQuery.isFetching}
            onRetry={() => void listQuery.refetch()}
            onSelect={setSelectedActivityId}
          />
        )}

        <div className="shrink-0">
          <IncidentCursorPagination
            pageIndex={pagination.pageIndex}
            itemCount={activities.length}
            hasPrevious={pagination.hasPrevious}
            nextCursor={listQuery.data?.nextCursor}
            isLoading={listQuery.isLoading}
            isFetching={listQuery.isFetching}
            isError={listQuery.isError}
            onPrevious={pagination.goToPrevious}
            onNext={() => pagination.goToNext(listQuery.data?.nextCursor)}
          />
        </div>
      </div>

      {selectedActivityId ? (
        <MaintenanceDetailDrawer
          activityId={selectedActivityId}
          canExecuteMaintenance={permissions.canExecuteMaintenance}
          canManageMaintenance={permissions.canManageMaintenance}
          hasExternalModalOpen={Boolean(actionModal)}
          onClose={() => setSelectedActivityId(null)}
          onOpenModal={setActionModal}
        />
      ) : null}

      {createOpen ? (
        <CreateMaintenanceModal
          onCreated={setSelectedActivityId}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}

      {actionModal?.type === 'start-confirm' ? (
        <StartMaintenanceConfirmModal
          activity={actionModal.activity}
          onClose={() => setActionModal(null)}
        />
      ) : null}

      {actionModal?.type === 'complete' ? (
        <CompleteMaintenanceModal
          activity={actionModal.activity}
          onClose={() => setActionModal(null)}
        />
      ) : null}

      {actionModal?.type === 'abort' || actionModal?.type === 'cancel' ? (
        <AbortCancelMaintenanceModal
          activity={actionModal.activity}
          mode={actionModal.type}
          onClose={() => setActionModal(null)}
        />
      ) : null}
    </div>
  );
}
