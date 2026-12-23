'use client';

import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetPermissions } from '@/features/web-dashboard/asset-management/hooks/useAssetPermissions';
import {
  useDefaultDataCenterQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';

import { Building2 } from 'lucide-react';
import { WorkspaceBreadcrumbBar } from '@/components/common/workspace-breadcrumbs';

import AssetFormModal from '@/features/web-dashboard/asset-management/components/modal/asset-form-modal';
import ConfirmRetireModal from '@/features/web-dashboard/asset-management/components/modal/confirm-activate-retire-modal';
import ConfirmPurgeModal from '@/features/web-dashboard/asset-management/components/modal/confirm-purge-modal';
import ConfirmMoveAsset from '@/features/web-dashboard/asset-management/components/modal/confirm-move-asset-modal';
import CreateEditRackModal from '@/features/web-dashboard/asset-management/components/modal/create-edit-rack-modal';
import QrLookupModal from '@/features/web-dashboard/asset-management/components/modal/qr-lookup-modal';
import RelocateRackModal from '@/features/web-dashboard/asset-management/components/modal/relocate-rack-modal';
import RetireRoomModal from '@/features/web-dashboard/asset-management/components/modal/retire-room-modal';
import RoomFormModal from '@/features/web-dashboard/asset-management/components/modal/room-form-modal';
import AssignUnmapNodeModal from '@/features/web-dashboard/asset-management/components/modal/select-node-slot-modal';
import SiteFormModal from '@/features/web-dashboard/asset-management/components/modal/site-form-modal';
import { TopologyPage } from '@/features/web-dashboard/asset-management/data-center-view';

// Data center / Site / Room layer
export default function AssetOverviewtPage() {
  const createEditRackModal = useAssetStore((s) => s.createEditRackModal);
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const { canManageAssets } = useAssetPermissions();

  const dataCenterQuery = useDefaultDataCenterQuery();
  const dataCenter = dataCenterQuery.data?.data;
  const sitesQuery = useSitesQuery(
    dataCenter?.id ?? '',
    undefined,
    !!dataCenter
  );

  const isLoading = dataCenterQuery.isLoading || sitesQuery.isLoading;
  const isError = dataCenterQuery.isError || sitesQuery.isError;
  const hasNoSites = sitesQuery.isSuccess && sitesQuery.data.data.length === 0;

  if (isLoading) {
    return (
      <div className="flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden">
        <WorkspaceBreadcrumbBar />
        <div
          className="blueprint-grid grid h-full w-full flex-1 grid-cols-1 gap-4 p-8 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Loading data center"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-lg border border-border bg-surface-1 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden">
        <WorkspaceBreadcrumbBar />
        <div className="blueprint-grid flex h-full w-full flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="max-w-sm rounded-lg border border-border bg-surface-1 p-6 space-y-3">
            <div className="text-sm font-semibold text-critical">
              Could not load the data center
            </div>
            <p className="text-xs text-muted-foreground">
              Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => {
                dataCenterQuery.refetch();
                sitesQuery.refetch();
              }}
              className="h-9 cursor-pointer rounded-md border border-critical/40 bg-critical/10 px-4 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Retry loading
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-1 min-h-0 overflow-hidden">
      {hasNoSites ? (
        <div className="flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden">
          <WorkspaceBreadcrumbBar />
          <div className="blueprint-grid flex flex-1 items-center justify-center p-8">
            <div className="panel max-w-md space-y-4 p-8 text-center">
              <Building2
                className="mx-auto size-8 text-primary"
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold text-foreground text-balance">
                No sites registered
              </h2>
              <p className="text-sm text-muted-foreground text-pretty">
                Build the layout from the top: a site holds rooms, and each room
                holds the racks you place on its floor grid.
              </p>
              {canManageAssets && (
                <button
                  type="button"
                  onClick={() =>
                    setSiteModalState({ isOpen: true, mode: 'create' })
                  }
                  className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Create first site
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <TopologyPage />
      )}
      <QrLookupModal />
      {canManageAssets && (
        <>
          <SiteFormModal />
          <RoomFormModal />
          <RetireRoomModal />
          <AssetFormModal />
          <ConfirmRetireModal />
          <ConfirmPurgeModal />
          <AssignUnmapNodeModal />
          <ConfirmMoveAsset />
          <RelocateRackModal />
          <CreateEditRackModal
            key={
              createEditRackModal?.isOpen
                ? createEditRackModal?.rackId || 'new'
                : 'closed'
            }
          />
        </>
      )}
    </div>
  );
}
