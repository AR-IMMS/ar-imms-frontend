'use client';

import { useState } from 'react';
import { ArrowLeftRight, Pencil, Power, QrCode, Unlink, X } from 'lucide-react';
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
    : 'Unplaced (in drawer)';

  return (
    <>
      <div className="absolute inset-y-0 right-0 z-30 flex w-full max-w-md justify-end pointer-events-none">
        <div className="glass light:bg-muted/90 light:border-2 light:border-l-primary/50 relative h-full w-full max-w-md overflow-y-auto border-l border-cyan/20 p-5 pb-16 pointer-events-auto">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="label-mono light:text-primary light:font-bold text-[10px] text-cyan-ice uppercase tracking-wider">
                  NODE DETAIL PROFILE
                </div>
                {asset ? (
                  <>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="title-display text-lg text-foreground truncate">
                        {asset.name}
                      </div>
                      <span
                        className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[9px] font-bold ${ASSET_LIFECYCLE_COLOR[asset.lifecycle_state]}`}
                      >
                        {asset.lifecycle_state}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="font-mono text-xs text-muted-foreground/60">
                        NODE ID:
                      </span>
                      <CopyableUserId value={asset.id} />
                    </div>
                  </>
                ) : (
                  <div className="mt-2 space-y-2" aria-busy="true">
                    <div className="h-6 w-44 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                    <div className="h-4 w-36 rounded bg-white/5 light:bg-black/5 animate-pulse" />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1">
                {canManageAssets && (
                  <>
                    <button
                      type="button"
                      disabled={!asset}
                      onClick={() => setIsQrOpen(true)}
                      aria-label="Manage node QR"
                      title="Manage node QR"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-40"
                    >
                      <QrCode className="size-4" />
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
                      aria-label="Edit node"
                      title="Edit node"
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-35"
                    >
                      <Pencil className="size-4" />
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
                      aria-label="Place or move node"
                      title={
                        pendingOp
                          ? 'Resolve pending Fleet gate operation first'
                          : isPlaced
                            ? 'Move to another rack/slot'
                            : 'Place in rack'
                      }
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-cyan disabled:opacity-35"
                    >
                      <ArrowLeftRight className="size-4" />
                    </button>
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
                        aria-label="Unmap node"
                        title={
                          pendingOp
                            ? 'Resolve pending Fleet gate operation first'
                            : 'Unmap node to drawer'
                        }
                        className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-amber disabled:opacity-35"
                      >
                        <Unlink className="size-4" />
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
                      aria-label="Retire node"
                      title={
                        pendingOp
                          ? 'Resolve pending Fleet gate operation first'
                          : 'Retire node'
                      }
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-red-400 disabled:opacity-35"
                    >
                      <Power className="size-4 text-red-400" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close node panel"
                  className="rounded p-1 hover:bg-white/5 cursor-pointer"
                >
                  <X className="size-4 text-muted-foreground" />
                </button>
              </div>
            </div>

            {assetQuery.isError && (
              <div className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
                Could not load node details.{' '}
                <button
                  type="button"
                  onClick={() => assetQuery.refetch()}
                  className="underline underline-offset-2"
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
        </div>
      </div>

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
