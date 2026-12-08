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

  const isRestoreAndPlace =
    rack?.status === 'RETIRED' || asset?.lifecycle_state === 'RETIRED';

  const currentRows =
    assetType === 'rack'
      ? [
          {
            label: 'ROOM',
            value: rack?.current_location
              ? (currentRoomQuery.data?.data.name ??
                rack.current_location.room_id)
              : rack?.status === 'RETIRED'
                ? 'RETIRED (Drawer)'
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
              : asset?.lifecycle_state === 'RETIRED'
                ? 'RETIRED (Drawer)'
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
            { label: 'ROOM', value: 'UNPLACED' },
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
            { label: 'RACK', value: 'UNMAPPED' },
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
      <div className="space-y-4 p-6">
        {isRestoreAndPlace && !isLoading && (
          <div className="rounded-lg border border-neon-green/35 bg-neon-green/10 px-3.5 py-2.5 text-xs text-neon-green">
            Confirming will restore this retired {assetType} to ACTIVE and place
            it at the target location.
          </div>
        )}
        {isLoading ? (
          <div className="grid grid-cols-7 items-center gap-2" aria-busy="true">
            <div className="col-span-3 h-28 animate-pulse rounded-lg bg-surface-2" />
            <div className="col-span-1" />
            <div className="col-span-3 h-28 animate-pulse rounded-lg bg-surface-2" />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-7 sm:gap-0">
            <div className="space-y-3 rounded-lg border border-border bg-surface-1 p-4 sm:col-span-3">
              <div className="border-b border-border pb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Current
              </div>
              <dl className="space-y-1.5 text-xs">
                {currentRows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">{row.label}:</dt>
                    <dd className="truncate font-semibold tabular-nums text-foreground">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex justify-center text-primary sm:col-span-1">
              <ArrowRight
                className="size-5 rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
            </div>

            <div className="space-y-3 rounded-lg border border-primary/35 bg-primary/5 p-4 sm:col-span-3">
              <div className="border-b border-primary/25 pb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Target
              </div>
              <dl className="space-y-1.5 text-xs">
                {targetRows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">{row.label}:</dt>
                    <dd className="truncate font-semibold tabular-nums text-primary">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-center gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="min-h-9 rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading || isSubmitting}
            onClick={handleConfirm}
            className="min-h-9 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isSubmitting ? 'Confirming…' : 'Confirm Movement'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
