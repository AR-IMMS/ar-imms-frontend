'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useMoveAssetPlacementMutation,
  usePlaceAssetMutation,
} from '@/hooks/asset/use-asset-mutations';
import {
  useAssetListQuery,
  useAssetQuery,
  useRackListQuery,
  useRackQuery,
} from '@/hooks/asset/use-asset-queries';
import type { AssetApiAsset } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  ASSET_PAGE_SIZE_MAX,
  RACK_DEFAULT_U_CAPACITY,
} from '../../lib/constant';

export default function SelectNodeSlotModal() {
  const modalState = useAssetStore((s) => s.assignNodeModalState);
  if (!modalState) return null;

  return (
    <SlotSelectionForm
      key={`${modalState.nodeId}-${modalState.rackId || 'pick'}`}
      nodeId={modalState.nodeId}
      initialRackId={modalState.rackId}
    />
  );
}

function SlotSelectionForm({
  nodeId,
  initialRackId,
}: {
  nodeId: string;
  initialRackId: string;
}) {
  const setAssignNodeModalState = useAssetStore(
    (s) => s.setAssignNodeModalState
  );
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );

  const placeAsset = usePlaceAssetMutation();
  const moveAsset = useMoveAssetPlacementMutation();

  const racksQuery = useRackListQuery();
  const placedRacks = useMemo(
    () =>
      (racksQuery.data?.data ?? []).filter(
        (rack) => rack.current_location !== null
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
      <div className="p-6 flex flex-col max-h-[75vh] justify-between gap-4">
        <div className="space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1">
            <label
              htmlFor="target-rack-select"
              className="font-mono text-xs text-muted-foreground uppercase"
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
              className="w-full bg-background border border-[#25304A] text-foreground rounded-lg p-2.5 font-mono text-xs focus:outline-none focus:border-cyan disabled:opacity-60"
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
            <div className="rounded-lg border border-amber/30 bg-amber/5 p-4 text-xs text-amber">
              Place a rack on a room floor grid before mounting nodes.
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 animate-pulse">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-11 rounded bg-white/5 light:bg-black/5 border border-border/30"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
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
                    className={`h-11 rounded border font-mono text-[10px] tabular-nums flex flex-col items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
                      isSelf
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-not-allowed'
                        : isOccupied
                          ? 'bg-red-500/10 border-red-500/25 text-red-400/80 cursor-not-allowed'
                          : isSelected
                            ? 'bg-cyan/15 border-cyan text-cyan font-bold'
                            : 'bg-background border-[#25304A] text-foreground hover:border-cyan/50 hover:bg-cyan/10'
                    }`}
                  >
                    <span className="font-bold">U{slotNum}</span>
                    {isSelf && (
                      <span className="text-[8px] uppercase">Current</span>
                    )}
                    {isOccupied && !isSelf && (
                      <span className="max-w-full truncate px-1 text-[8px]">
                        {occupant.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#25304A] pt-4 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={!effectiveRackId || selectedSlot === null || isLoading}
            onClick={handleNext}
            className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            REVIEW MOVEMENT
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
