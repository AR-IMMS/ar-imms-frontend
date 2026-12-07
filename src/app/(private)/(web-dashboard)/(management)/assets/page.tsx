'use client';

import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetPermissions } from '@/features/web-dashboard/asset-management/hooks/useAssetPermissions';
import {
  useDefaultDataCenterQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';

import { Building2, Loader2 } from 'lucide-react';

import AssetFormModal from '@/features/web-dashboard/asset-management/components/modal/asset-form-modal';
import ConfirmRetireModal from '@/features/web-dashboard/asset-management/components/modal/confirm-activate-retire-modal';
import ConfirmMoveAsset from '@/features/web-dashboard/asset-management/components/modal/confirm-move-asset-modal';
import CreateEditRackModal from '@/features/web-dashboard/asset-management/components/modal/create-edit-rack-modal';
import PendingLifecycleOpsModal from '@/features/web-dashboard/asset-management/components/modal/pending-lifecycle-ops-modal';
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
      <div
        className="flex-1 h-full w-full flex flex-col items-center justify-center gap-3 p-8"
        aria-busy="true"
      >
        <Loader2 className="size-8 text-cyan animate-spin" />
        <span className="font-mono text-xs text-muted-foreground">
          Loading data center...
        </span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 h-full w-full flex flex-col items-center justify-center gap-4 text-center p-8">
        <div>
          <div className="text-sm font-mono font-semibold text-critical">
            Could not load the data center
          </div>
          <div className="text-xs font-mono text-muted-foreground/60 mt-1">
            Check your connection and try again.
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            dataCenterQuery.refetch();
            sitesQuery.refetch();
          }}
          className="px-4 py-2 bg-white/5 border border-critical/40 rounded-lg text-xs label-mono text-foreground hover:border-critical/70 transition cursor-pointer"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-6 w-full flex-1 min-h-0 h-full overflow-hidden">
      {hasNoSites ? (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="panel max-w-md space-y-4 p-8 text-center">
            <Building2 className="mx-auto size-8 text-cyan-ice" />
            <div className="title-display text-lg text-foreground">
              No sites registered
            </div>
            <p className="text-sm text-muted-foreground">
              Build the layout from the top: a site holds rooms, and each room
              holds the racks you place on its floor grid.
            </p>
            {canManageAssets && (
              <button
                type="button"
                onClick={() =>
                  setSiteModalState({ isOpen: true, mode: 'create' })
                }
                className="rounded-lg px-4 py-2 text-xs label-mono bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition"
              >
                Create first site
              </button>
            )}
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
          <PendingLifecycleOpsModal />
          <ConfirmRetireModal />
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
