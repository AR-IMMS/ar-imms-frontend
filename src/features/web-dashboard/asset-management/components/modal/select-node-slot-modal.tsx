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
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_PAGE_SIZE_MAX,
  RACK_DEFAULT_U_CAPACITY,
} from '../../lib/constant';
import { isNodeLifecyclePendingError } from '../../lib/utils/etag';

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
    if (!effectiveRackId || selectedSlot === null) {
      toast.error('Select a target rack and U-position slot.');
      return;
    }

    const unretireKey = crypto.randomUUID();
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
        const payload = {
          rack_id: effectiveRackId,
          u_position: selectedSlot,
        };
        if (isRetiredNode) {
          try {
            await unretireAsset.mutateAsync({
              assetId: nodeId,
              idempotencyKey: unretireKey,
            });
          } catch (error) {
            if (isNodeLifecyclePendingError(error)) {
              const opId = isApiError(error) ? error.operationId : undefined;
              toast.warning(
                `Restore operation is pending in Fleet gate${opId ? ` (Operation ID: ${opId})` : ''}. Retry it from Pending Ops before placing.`,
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
          await placeAsset.mutateAsync({ assetId: nodeId, payload });
          toast.success(
            `Restored and placed ${asset?.name ?? 'node'} in ${rackName} (U${selectedSlot}).`
          );
          return;
        }
        if (isAlreadyPlaced) {
          await moveAsset.mutateAsync({ assetId: nodeId, payload });
          toast.success(
            `Moved ${asset?.name ?? 'node'} to ${rackName} (U${selectedSlot}).`
          );
        } else {
          await placeAsset.mutateAsync({ assetId: nodeId, payload });
          toast.success(
            `Placed ${asset?.name ?? 'node'} in ${rackName} (U${selectedSlot}).`
          );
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
              disabled={racksQuery.isLoading || placedRacks.length === 0}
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
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: capacity }, (_, idx) => {
                const slotNum = idx + 1;
                const occupant = occupiedMap.get(slotNum);
                const isSelf = occupant?.id === nodeId;
                const isOccupied = !!occupant;
                const isSelected = selectedSlot === slotNum;

                return (
                  <button
                    key={slotNum}
                    type="button"
                    disabled={isOccupied}
                    title={
                      isSelf
                        ? 'Current slot'
                        : occupant
                          ? `Occupied by ${occupant.name}`
                          : `Select U${slotNum}`
                    }
                    onClick={() => setSelectedSlot(slotNum)}
                    className={`flex h-12 flex-col items-center justify-center rounded-md border px-1 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelf
                        ? 'cursor-not-allowed border-neon-green/35 bg-neon-green/10 text-neon-green'
                        : isOccupied
                          ? 'cursor-not-allowed border-critical/30 bg-critical/10 text-critical/80'
                          : isSelected
                            ? 'border-primary bg-primary/15 font-semibold text-primary'
                            : 'border-border bg-surface-1 text-foreground hover:border-primary/50 hover:bg-surface-2'
                    }`}
                  >
                    <span className="font-semibold">U{slotNum}</span>
                    {isSelf && (
                      <span className="max-w-full truncate text-xs font-normal">
                        Here
                      </span>
                    )}
                    {isOccupied && !isSelf && (
                      <span className="max-w-full truncate text-xs font-normal opacity-80">
                        {occupant.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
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
            disabled={!effectiveRackId || selectedSlot === null || isLoading}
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
