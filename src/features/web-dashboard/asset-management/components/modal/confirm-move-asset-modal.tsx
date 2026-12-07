'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useAssetQuery, useRackQuery } from '@/hooks/asset/use-asset-queries';
import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useAssetStore } from '../../hooks/useAssetStore';
import { formatCellLabel } from '../../lib/utils/room-grid';

export default function ConfirmMoveAsset() {
  const confirmMoveModalState = useAssetStore((s) => s.confirmMoveModalState);
  const setConfirmMoveModalState = useAssetStore(
    (s) => s.setConfirmMoveModalState
  );

  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOpen = !!confirmMoveModalState;
  const assetType = confirmMoveModalState?.assetType ?? null;
  const assetId = confirmMoveModalState?.assetId ?? null;
  const targetCoords = confirmMoveModalState?.targetCoords ?? null;

  const rackQuery = useRackQuery(
    assetId ?? '',
    isOpen && assetType === 'rack' && assetId !== null
  );
  const assetQuery = useAssetQuery(
    assetId ?? '',
    isOpen && assetType === 'node' && assetId !== null
  );

  const rack = rackQuery.data?.data;
  const asset = assetQuery.data?.data;

  const currentRackRoomId = rack?.current_location?.room_id ?? '';
  const currentRoomQuery = useRoomQuery(
    currentRackRoomId,
    isOpen && assetType === 'rack' && !!currentRackRoomId
  );

  const currentNodeRackId = asset?.current_placement?.rack_id ?? '';
  const currentNodeRackQuery = useRackQuery(
    currentNodeRackId,
    isOpen && assetType === 'node' && !!currentNodeRackId
  );

  const isLoading =
    rackQuery.isLoading ||
    assetQuery.isLoading ||
    currentRoomQuery.isLoading ||
    currentNodeRackQuery.isLoading;

  if (!isOpen || !targetCoords || !confirmMoveModalState) return null;

  const assetName =
    assetType === 'rack' ? (rack?.name ?? 'Rack') : (asset?.name ?? 'Node');

  const handleClose = () => {
    if (isSubmitting) return;
    setConfirmMoveModalState(null);
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await confirmMoveModalState.onConfirm();
    } finally {
      setIsSubmitting(false);
      setConfirmMoveModalState(null);
    }
  };

  const currentRows =
    assetType === 'rack'
      ? [
          {
            label: 'ROOM',
            value: rack?.current_location
              ? (currentRoomQuery.data?.data.name ??
                rack.current_location.room_id)
              : 'UNPLACED',
          },
          {
            label: 'CELL',
            value: rack?.current_location
              ? formatCellLabel(
                  rack.current_location.column,
                  rack.current_location.row
                )
              : '—',
          },
          {
            label: 'ROTATION',
            value: rack?.current_location
              ? `${rack.current_location.rotation}°`
              : '—',
          },
        ]
      : [
          {
            label: 'RACK',
            value: asset?.current_placement
              ? (currentNodeRackQuery.data?.data.name ??
                asset.current_placement.rack_id)
              : 'UNMAPPED',
          },
          {
            label: 'U-SLOT',
            value: asset?.current_placement
              ? `U${asset.current_placement.u_position}`
              : '—',
          },
        ];

  const targetRows =
    assetType === 'rack'
      ? targetCoords.isUnplace
        ? [
            { label: 'ROOM', value: 'UNPLACED (Drawer)' },
            { label: 'CELL', value: '—' },
            { label: 'ROTATION', value: '—' },
          ]
        : [
            {
              label: 'ROOM',
              value:
                targetCoords.roomName ?? targetCoords.roomCode ?? 'UNASSIGNED',
            },
            {
              label: 'CELL',
              value:
                targetCoords.column !== null &&
                targetCoords.column !== undefined &&
                targetCoords.row !== null &&
                targetCoords.row !== undefined
                  ? formatCellLabel(targetCoords.column, targetCoords.row)
                  : (targetCoords.positionCode ?? '—'),
            },
            {
              label: 'ROTATION',
              value:
                targetCoords.rotation !== null &&
                targetCoords.rotation !== undefined
                  ? `${targetCoords.rotation}°`
                  : '0°',
            },
          ]
      : targetCoords.isUnmap
        ? [
            { label: 'RACK', value: 'UNMAPPED (Drawer)' },
            { label: 'U-SLOT', value: '—' },
          ]
        : [
            {
              label: 'RACK',
              value:
                targetCoords.rackName ?? targetCoords.rackId ?? 'UNASSIGNED',
            },
            {
              label: 'U-SLOT',
              value:
                targetCoords.uPosition !== null &&
                targetCoords.uPosition !== undefined
                  ? `U${targetCoords.uPosition}`
                  : (targetCoords.positionCode ?? '—'),
            },
          ];

  return (
    <ModalLayout
      onClose={handleClose}
      isPending={isLoading || isSubmitting}
      eyebrow="RE-LOCATION ASSET // VERIFICATION"
      title={`Confirm Movement for ${assetType === 'rack' ? 'RACK' : 'NODE'} ${assetName}`}
      maxWidth="max-w-xl"
    >
      <div className="p-6">
        {isLoading ? (
          <div className="grid grid-cols-7 items-center gap-2" aria-busy="true">
            <div className="col-span-3 h-28 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
            <div className="col-span-1" />
            <div className="col-span-3 h-28 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-7 items-center">
            <div className="col-span-3 border border-[#25304A]/50 bg-[#111827] rounded-lg p-4 space-y-3">
              <div className="font-mono text-xs text-muted-foreground light:font-bold border-b border-[#25304A]/50 pb-1">
                CURRENT
              </div>
              <div className="space-y-1.5 font-mono text-xs">
                {currentRows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-2">
                    <span className="text-muted-foreground/70 light:font-bold">
                      {row.label}:
                    </span>
                    <span className="text-foreground font-bold truncate tabular-nums">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-1 flex justify-center text-cyan">
              <ArrowRight className="size-5" />
            </div>

            <div className="col-span-3 border border-cyan/20 bg-[#111827] rounded-lg p-4 space-y-3">
              <div className="font-mono text-xs text-cyan light:font-bold uppercase border-b border-cyan/20 pb-1">
                TARGET
              </div>
              <div className="space-y-1.5 font-mono text-xs">
                {targetRows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-2">
                    <span className="text-muted-foreground/70 light:font-bold">
                      {row.label}:
                    </span>
                    <span className="text-cyan font-bold truncate tabular-nums">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[#25304A] pt-4 mt-6">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition disabled:opacity-40"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={isLoading || isSubmitting}
            onClick={handleConfirm}
            className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            {isSubmitting ? 'CONFIRMING...' : 'CONFIRM MOVEMENT'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
