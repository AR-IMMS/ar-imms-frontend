'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useMoveAssetPlacementMutation,
  usePlaceAssetMutation,
  useUnretireAssetMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useAssetQuery,
  useRackListQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { AssetApiAsset } from '@/types/assets';
import { useNodeActivePendingOp } from '../../hooks/useActivePendingOps';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_PAGE_SIZE_MAX,
  RACK_DEFAULT_U_CAPACITY,
} from '../../lib/constant';
import { isNodeLifecyclePendingError } from '../../lib/utils/etag';
import { NodePendingOperationBanner } from '../panel/node-pending-operation-banner';
import { NodeSlotGrid } from './node-slot-grid';

export default function SelectNodeSlotModal() {
  const modalState = useAssetStore((s) => s.assignNodeModalState);
  if (!modalState) return null;

  return (
    <SlotSelectionForm
      key={`${modalState.nodeId}-${modalState.rackId || 'pick'}`}
      nodeId={modalState.nodeId}
      initialRackId={modalState.rackId}
      isRetired={modalState.isRetired}
    />
  );
}

function SlotSelectionForm({
  nodeId,
  initialRackId,
  isRetired,
}: {
  nodeId: string;
  initialRackId: string;
  isRetired?: boolean;
}) {
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );
  const { pendingOp } = useNodeActivePendingOp(nodeId, Boolean(nodeId));

  const placeAsset = usePlaceAssetMutation();
  const moveAsset = useMoveAssetPlacementMutation();
  const unretireAsset = useUnretireAssetMutation();

  const racksQuery = useRackListQuery();
  const placedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.status !== 'RETIRED' && rack.current_location !== null
      ),
    [racksQuery.data]
  );

  const [selectedRackId, setSelectedRackId] = useState(initialRackId);
  const effectiveRackId = selectedRackId || placedRacks[0]?.id || '';

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const assetQuery = useAssetQuery(nodeId, !!nodeId);
  const rackQuery = useRackQuery(effectiveRackId, !!effectiveRackId);
  const rackAssetsQuery = useAssetListQuery(
    { rack_id: effectiveRackId, page_size: ASSET_PAGE_SIZE_MAX },
    !!effectiveRackId
  );

  const asset = assetQuery.data?.data;
  const rack = rackQuery.data?.data;
  const capacity = rack?.u_capacity ?? RACK_DEFAULT_U_CAPACITY;
  const rackName = rack?.name ?? effectiveRackId;
  const isAlreadyPlaced = !!asset?.current_placement;
  const isRetiredNode = Boolean(
    isRetired || asset?.lifecycle_state === 'RETIRED'
  );

  const occupiedMap = useMemo(() => {
    const map = new Map<number, AssetApiAsset>();
    for (const item of rackAssetsQuery.data?.data ?? []) {
      const uPos = item.current_placement?.u_position;
      if (typeof uPos === 'number') {
        map.set(uPos, item);
      }
    }
    return map;
  }, [rackAssetsQuery.data]);

  const isLoading =
    assetQuery.isLoading ||
    rackQuery.isLoading ||
    rackAssetsQuery.isLoading ||
    racksQuery.isLoading;

  const handleClose = () => {
    setAssignNodeModalState(null);
  };

  const handleNext = () => {
    if (pendingOp) {
      toast.warning(
        'This node has a pending Fleet gate operation. Resolve it in Pending Ops first.'
      );
      return;
    }
    if (!effectiveRackId || selectedSlot === null) {
      toast.error('Select a target rack and U-position slot.');
      return;
    }

    const unretireKey = crypto.randomUUID();
    const label = asset?.name ?? 'node';
    handleClose();
    setConfirmMoveModalState({
      assetType: 'node',
      assetId: nodeId,
      targetCoords: {
        siteCode: null,
        roomCode: null,
        rowCode: null,
        positionCode: `U${selectedSlot}`,
        rackId: effectiveRackId,
        rackName,
        uPosition: selectedSlot,
      },
      onConfirm: async () => {
        const payload = { rack_id: effectiveRackId, u_position: selectedSlot };
        try {
          if (isRetiredNode) {
            await unretireAsset.mutateAsync({
              assetId: nodeId,
              idempotencyKey: unretireKey,
            });
          }
          if (isAlreadyPlaced) {
            await moveAsset.mutateAsync({ assetId: nodeId, payload });
            toast.success(`Moved ${label} to ${rackName} (U${selectedSlot}).`);
          } else {
            await placeAsset.mutateAsync({ assetId: nodeId, payload });
            toast.success(
              `${isRetiredNode ? 'Restored and placed' : 'Placed'} ${label} in ${rackName} (U${selectedSlot}).`
            );
          }
        } catch (error) {
          if (isNodeLifecyclePendingError(error)) {
            const opId = isApiError(error) ? error.operationId : undefined;
            toast.warning(
              `Operation is pending in Fleet gate${opId ? ` (Operation ID: ${opId})` : ''}. Retry it from Pending Ops.`,
              {
                action: {
                  label: 'Open Pending Ops',
                  onClick: () => setPendingLifecycleOpsOpen(true),
                },
              }
            );
            return;
          }
          throw error;
        }
      },
    });
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="NODE PLACEMENT // SELECT TARGET SLOT"
      title={`Node: ${asset?.name ?? nodeId}`}
      isPending={isLoading}
      maxWidth="max-w-2xl"
    >
      <div className="flex max-h-[75vh] flex-col justify-between gap-4 p-6">
        <div className="custom-scrollbar space-y-4 overflow-y-auto pr-1">
          {pendingOp && (
            <NodePendingOperationBanner
              operation={pendingOp}
              onOpenPendingOps={() => {
                handleClose();
                setPendingLifecycleOpsOpen(true);
              }}
            />
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="target-rack-select"
              className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground"
            >
              Target rack
            </label>
            <select
              id="target-rack-select"
              value={effectiveRackId}
              disabled={
                Boolean(pendingOp) ||
                racksQuery.isLoading ||
                placedRacks.length === 0
              }
              onChange={(e) => {
                setSelectedRackId(e.target.value);
                setSelectedSlot(null);
              }}
              className="w-full rounded-lg border border-border bg-background p-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {placedRacks.length === 0 && (
                <option value="">No placed racks available</option>
              )}
              {placedRacks.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.u_capacity}U
                  {r.location_label ? ` · ${r.location_label}` : ''})
                </option>
              ))}
            </select>
          </div>

          {!effectiveRackId ? (
            <div className="rounded-lg border border-amber/30 bg-amber/10 p-4 text-xs text-amber">
              Place a rack on a room floor grid before mounting nodes.
            </div>
          ) : isLoading ? (
            <div
              className="grid animate-pulse grid-cols-4 gap-2 sm:grid-cols-6"
              aria-busy="true"
            >
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 rounded-md border border-border bg-surface-2"
                />
              ))}
            </div>
          ) : (
            <NodeSlotGrid
              capacity={capacity}
              nodeId={nodeId}
              occupiedMap={occupiedMap}
              selectedSlot={selectedSlot}
              disabled={Boolean(pendingOp)}
              onSelectSlot={setSelectedSlot}
            />
          )}
        </div>

        <div className="flex shrink-0 items-center justify-center gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-9 rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              Boolean(pendingOp) ||
              !effectiveRackId ||
              selectedSlot === null ||
              isLoading
            }
            onClick={handleNext}
            className="min-h-9 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Review Movement
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
