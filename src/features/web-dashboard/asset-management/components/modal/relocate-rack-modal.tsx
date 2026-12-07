'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useMoveRackMutation } from '@/hooks/asset/use-asset-mutations';
import { useRackQuery } from '@/hooks/asset/use-asset-queries';
import {
  useDefaultDataCenterQuery,
  useRoomQuery,
  useRoomsQuery,
  useSitesQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import type { RoomMapCell } from '@/types/asset-topology';
import type { AssetApiRack, RackRotation } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  resolveRoomEtag,
  useRoomMapWithEtag,
} from '../../hooks/useRoomMapWithEtag';
import { RACK_ROTATIONS } from '../../lib/constant';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { formatCellLabel } from '../../lib/utils/room-grid';
import { RoomCellPicker } from './room-cell-picker';

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface-1 px-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS = 'block text-xs font-medium text-foreground';

export default function RelocateRackModal() {
  const modal = useAssetStore((s) => s.relocateRackModalState);
  if (!modal?.isOpen) return null;

  return <RelocateRackLoader key={modal.rackId} rackId={modal.rackId} />;
}

function RelocateRackLoader({ rackId }: { rackId: string }) {
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const rackQuery = useRackQuery(rackId);
  const rack = rackQuery.data?.data;

  const sourceRoomId = rack?.current_location?.room_id ?? '';
  const sourceRoomQuery = useRoomQuery(sourceRoomId, !!sourceRoomId);
  const sourceRoom = sourceRoomQuery.data?.data;

  if (!rack || (!!sourceRoomId && sourceRoomQuery.isLoading)) {
    return (
      <ModalLayout
        onClose={() => setRelocateRackModalState(null)}
        eyebrow="ADMIN // RELOCATE RACK"
        title="Relocate rack"
        maxWidth="max-w-xl"
      >
        <div className="p-6 space-y-3" aria-busy="true">
          <div className="h-9 rounded-md bg-surface-2 animate-pulse" />
          <div className="h-44 rounded-md bg-surface-2 animate-pulse" />
          {rackQuery.isError && (
            <p className="text-xs text-critical">Could not load rack.</p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <RelocateRackForm
      rack={rack}
      initialSiteId={sourceRoom?.site_id ?? selectedSiteId ?? ''}
      sourceRoomName={sourceRoom?.name ?? null}
    />
  );
}

function RelocateRackForm({
  rack,
  initialSiteId,
  sourceRoomName,
}: {
  rack: AssetApiRack;
  initialSiteId: string;
  sourceRoomName: string | null;
}) {
  const setRelocateRackModalState = useAssetStore(
    (s) => s.setRelocateRackModalState
  );
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setActivePanelType = useAssetStore((s) => s.setActivePanelType);

  const dcQuery = useDefaultDataCenterQuery();
  const sitesQuery = useSitesQuery(
    dcQuery.data?.data.id ?? '',
    undefined,
    !!dcQuery.data?.data.id
  );
  const sites = sitesQuery.data?.data ?? [];

  const [siteId, setSiteId] = useState(initialSiteId);
  const effectiveSiteId = siteId || sites[0]?.id || '';

  const roomsQuery = useRoomsQuery(
    effectiveSiteId,
    undefined,
    !!effectiveSiteId
  );
  const rooms = roomsQuery.data?.data ?? [];

  const sourceLoc = rack.current_location;
  const [roomId, setRoomId] = useState(sourceLoc?.room_id ?? '');
  const effectiveRoomId = roomId || rooms[0]?.id || '';

  const { roomMap, isLoading: isMapLoading } = useRoomMapWithEtag(
    effectiveRoomId,
    !!effectiveRoomId
  );

  const [selectedCell, setSelectedCell] = useState<RoomMapCell | null>(
    sourceLoc ? { column: sourceLoc.column, row: sourceLoc.row } : null
  );
  const [rotation, setRotation] = useState<RackRotation>(
    sourceLoc?.rotation ?? RACK_ROTATIONS[0]
  );
  const [isResolving, setIsResolving] = useState(false);

  const moveRack = useMoveRackMutation();
  const isPending = moveRack.isPending || isResolving;

  const isNoOp =
    !!sourceLoc &&
    effectiveRoomId === sourceLoc.room_id &&
    selectedCell?.column === sourceLoc.column &&
    selectedCell?.row === sourceLoc.row &&
    rotation === sourceLoc.rotation;

  const canSubmit =
    !!effectiveRoomId &&
    !!selectedCell &&
    roomMap?.status === 'ACTIVE' &&
    !isNoOp &&
    !isPending;

  const handleClose = () => {
    if (isPending) return;
    setRelocateRackModalState(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedCell) return;

    const sourceRoomId = sourceLoc?.room_id ?? null;

    setIsResolving(true);
    let destEtag: string;
    let sourceEtag: string | undefined;
    try {
      destEtag = await resolveRoomEtag(effectiveRoomId);
      if (sourceRoomId && sourceRoomId !== effectiveRoomId) {
        sourceEtag = await resolveRoomEtag(sourceRoomId);
      }
    } catch {
      toast.error('Could not resolve room layout ETag.');
      setIsResolving(false);
      return;
    }
    setIsResolving(false);

    moveRack.mutate(
      {
        rackId: rack.id,
        etag: destEtag,
        sourceEtag,
        sourceRoomId: sourceRoomId ?? undefined,
        payload: {
          room_id: effectiveRoomId,
          column: selectedCell.column,
          row: selectedCell.row,
          rotation,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            `Moved ${rack.name} to ${formatCellLabel(selectedCell.column, selectedCell.row)}.`
          );
          setSelectedRoomId(effectiveRoomId, effectiveSiteId);
          setSelectedRackId(rack.id);
          setActivePanelType('rack');
          setRelocateRackModalState(null);
        },
        onError: (err) => {
          if (handleRoomLayoutConflict(err, [effectiveRoomId, sourceRoomId])) {
            setSelectedCell(null);
          }
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // RELOCATE RACK"
      title={`Relocate ${rack.name}`}
      isPending={isPending}
      maxWidth="max-w-xl"
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 space-y-4 overflow-y-auto p-6 custom-scrollbar"
      >
        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-2/60 p-3 text-xs">
          <span className="text-muted-foreground">Current</span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {sourceLoc
              ? `${sourceRoomName ?? sourceLoc.room_id} · ${formatCellLabel(sourceLoc.column, sourceLoc.row)} · ${sourceLoc.rotation}°`
              : 'Unplaced (in Unmapped)'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="relocate-site" className={LABEL_CLASS}>
              Destination site
            </label>
            <select
              id="relocate-site"
              value={effectiveSiteId}
              disabled={isPending || sitesQuery.isLoading}
              onChange={(e) => {
                setSiteId(e.target.value);
                setRoomId('');
                setSelectedCell(null);
              }}
              className={INPUT_CLASS}
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="relocate-room" className={LABEL_CLASS}>
              Destination room
            </label>
            <select
              id="relocate-room"
              value={effectiveRoomId}
              disabled={isPending || roomsQuery.isLoading || rooms.length === 0}
              onChange={(e) => {
                setRoomId(e.target.value);
                setSelectedCell(null);
              }}
              className={INPUT_CLASS}
            >
              {rooms.length === 0 && <option value="">No active rooms</option>}
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className={LABEL_CLASS}>Destination cell</span>
            <span className="font-mono text-xs tabular-nums text-primary">
              {selectedCell
                ? formatCellLabel(selectedCell.column, selectedCell.row)
                : 'Select cell'}
            </span>
          </div>
          <RoomCellPicker
            roomMap={roomMap}
            isLoading={isMapLoading}
            selectedCell={selectedCell}
            onSelectCell={setSelectedCell}
            currentRackId={rack.id}
          />
        </div>

        <div className="space-y-1.5">
          <span className={LABEL_CLASS}>Orientation</span>
          <div className="grid grid-cols-4 gap-2">
            {RACK_ROTATIONS.map((deg) => (
              <button
                key={deg}
                type="button"
                disabled={isPending}
                onClick={() => setRotation(deg)}
                className={`h-9 cursor-pointer rounded-md border font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                  rotation === deg
                    ? 'border-primary bg-primary/10 font-semibold text-primary'
                    : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending ? 'Moving…' : 'Move rack'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
