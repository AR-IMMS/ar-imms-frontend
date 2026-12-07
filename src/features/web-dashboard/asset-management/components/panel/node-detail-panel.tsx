'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  Cpu,
  Pencil,
  Power,
  QrCode,
  Unlink,
  X,
} from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import {
  useAssetListQuery,
  useAssetPlacementHistoryQuery,
  useAssetQuery,
  useNodeLifecycleOperationsQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useAssetPermissions } from '../../hooks/useAssetPermissions';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_LIFECYCLE_COLOR,
  ASSET_PAGE_SIZE_MAX,
  NODE_LIFECYCLE_OPS_LIMIT,
} from '../../lib/constant';
import AssetQrModal from '../modal/asset-qr-modal';
import { NodeHardwareSection } from './node-hardware-section';
import { NodeOverviewSection } from './node-overview-section';
import { NodePendingOperationBanner } from './node-pending-operation-banner';
import { NodePlacementHistory } from './node-placement-history';

interface NodeDetailPanelProps {
  onClose: () => void;
}

export function NodeDetailPanel({ onClose }: NodeDetailPanelProps) {
  const [isQrOpen, setIsQrOpen] = useState(false);

  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);
  const { canManageAssets } = useAssetPermissions();
  const setAssetModalState = useAssetStore((s) => s.setAssetModalState);
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setLifecycleModalState = useAssetStore((s) => s.setLifecycleModalState);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const assetId = selectedAssetId ?? selectedNodeCode ?? '';
  const opsQuery = useNodeLifecycleOperationsQuery(
    NODE_LIFECYCLE_OPS_LIMIT,
    canManageAssets && Boolean(assetId)
  );
  const pendingOp = canManageAssets
    ? (opsQuery.data?.data.items.find(
        (op) => op.node_id === assetId && op.stage !== 'COMPLETE'
      ) ?? null)
    : null;
  const assetQuery = useAssetQuery(assetId, !!assetId);
  const listQuery = useAssetListQuery(
    { page_size: ASSET_PAGE_SIZE_MAX },
    !!assetId
  );
  const historyQuery = useAssetPlacementHistoryQuery(assetId, !!assetId);

  const asset = assetQuery.data?.data;
  const fullAsset = listQuery.data?.data.find((item) => item.id === assetId);
  const currentPlacement = assetQuery.isFetching
    ? fullAsset !== undefined
      ? fullAsset.current_placement
      : (asset?.current_placement ?? null)
    : asset !== undefined
      ? asset.current_placement
      : (fullAsset?.current_placement ?? null);

  const rackId = currentPlacement?.rack_id ?? '';
  const rackQuery = useRackQuery(rackId, !!rackId);
  const rack = rackQuery.data?.data;

  const roomId = rack?.current_location?.room_id ?? '';
  const roomQuery = useRoomQuery(roomId, !!roomId);

  if (!assetId) return null;

  const isRetired = asset?.lifecycle_state === 'RETIRED';
  const isPlaced = !!currentPlacement;
  const locationSummary = currentPlacement
    ? `${roomQuery.data?.data.name ?? 'Room'} · ${rack?.name ?? rackId} · U${currentPlacement.u_position}`
    : 'N/A';

  return (
    <>
      <aside
        aria-label="Node details"
        className="fixed inset-y-0 right-0 z-30 flex h-full w-full max-w-[380px] flex-col overflow-hidden border-l border-border bg-background shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none"
      >
        {/* Sticky Entity Header */}
        <div className="shrink-0 space-y-3.5 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded border border-entity-node/30 bg-entity-node/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-entity-node">
                <Cpu className="size-3" aria-hidden="true" />
                Node
              </span>

              {asset ? (
                <>
                  <div className="mt-1.5 flex items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-foreground text-balance">
                      {asset.name}
                    </h2>
                    {/* <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-xs font-medium ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
                  >
                    {asset.lifecycle_state}
                  </span> */}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">ID</span>
                    <CopyableUserId value={asset.id} />
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-2" aria-busy="true">
                  <div className="h-5 w-44 animate-pulse rounded bg-surface-2" />
                  <div className="h-4 w-36 animate-pulse rounded bg-surface-2" />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close node panel"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Action Strip */}
          {canManageAssets && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!asset}
                onClick={() => setIsQrOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <QrCode className="size-3.5" aria-hidden="true" />
                {/* <span>QR</span> */}
              </button>
              <button
                type="button"
                disabled={!asset || isRetired}
                onClick={() =>
                  asset &&
                  setAssetModalState({
                    isOpen: true,
                    mode: 'edit',
                    assetId: asset.id,
                  })
                }
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                {/* <span>Edit</span> */}
              </button>
              <button
                type="button"
                disabled={!asset || isRetired || Boolean(pendingOp)}
                onClick={() =>
                  asset &&
                  setAssignNodeModalState({
                    nodeId: asset.id,
                    rackId: currentPlacement?.rack_id ?? '',
                    isMove: isPlaced,
                    currentPlacement: currentPlacement
                      ? {
                          rackId: currentPlacement.rack_id,
                          uPosition: currentPlacement.u_position,
                        }
                      : null,
                  })
                }
                title={
                  pendingOp
                    ? 'Resolve pending Fleet gate operation first'
                    : isPlaced
                      ? 'Move to another rack/slot'
                      : 'Place in rack'
                }
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                {/* <span>{isPlaced ? 'Move' : 'Place'}</span> */}
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                {isPlaced && asset && (
                  <button
                    type="button"
                    disabled={Boolean(pendingOp)}
                    onClick={() =>
                      setLifecycleModalState({
                        entityType: 'node',
                        entityId: asset.id,
                        action: 'unmap-node',
                        displayName: asset.name,
                        isPlaced: true,
                      })
                    }
                    title={
                      pendingOp
                        ? 'Resolve pending Fleet gate operation first'
                        : 'Unmap node to Unmapped'
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-amber/35 bg-amber/10 px-2.5 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    <Unlink className="size-3.5" aria-hidden="true" />
                    <span>Unmap</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!asset || isRetired || Boolean(pendingOp)}
                  onClick={() =>
                    asset &&
                    setLifecycleModalState({
                      entityType: 'node',
                      entityId: asset.id,
                      action: 'retire-node',
                      displayName: asset.name,
                      isPlaced,
                    })
                  }
                  title={
                    pendingOp
                      ? 'Resolve pending Fleet gate operation first'
                      : 'Retire node'
                  }
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-critical/35 bg-critical/10 px-2.5 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  <Power className="size-3.5" aria-hidden="true" />
                  <span>Retire</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Recessed Body */}
        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {assetQuery.isError && (
            <div className="rounded-lg border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
              Could not load node details.{' '}
              <button
                type="button"
                onClick={() => assetQuery.refetch()}
                className="font-medium underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {canManageAssets && pendingOp && (
            <NodePendingOperationBanner
              operation={pendingOp}
              onOpenPendingOps={() => setPendingLifecycleOpsOpen(true)}
            />
          )}

          <NodeOverviewSection
            rackId={rackId}
            assetType={asset?.asset_type ?? 'NODE'}
            locationSummary={locationSummary}
            lifecycleState={asset?.lifecycle_state ?? null}
            isPlaced={isPlaced}
          />

          <NodeHardwareSection
            modelId={fullAsset?.model_id ?? null}
            manufacturerSerialNumber={
              fullAsset?.manufacturer_serial_number ?? null
            }
          />

          <NodePlacementHistory
            entries={historyQuery.data?.data ?? []}
            isLoading={historyQuery.isLoading}
          />
        </div>
      </aside>

      {canManageAssets && isQrOpen && asset && (
        <AssetQrModal
          target={{
            id: asset.id,
            type: 'node',
            code: asset.id,
            name: asset.name,
            isRetired,
          }}
          onClose={() => setIsQrOpen(false)}
        />
      )}
    </>
  );
}
