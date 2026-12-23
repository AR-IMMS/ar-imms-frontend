'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useUnplaceRackMutation } from '@/hooks/asset/use-asset-mutations';
import { useRetireRoomMutation } from '@/hooks/asset/use-asset-topology-mutations';
import { useRoomMapQuery } from '@/hooks/asset/use-asset-topology-queries';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { unplaceAllRacksInRoom } from '../../lib/utils/batch-topology-detach';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { AttachedRacksList } from './purge-attached-list';

export default function RetireRoomModal() {
  const state = useAssetStore((s) => s.retireRoomModalState);
  const setRetireRoomModalState = useAssetStore(
    (s) => s.setRetireRoomModalState
  );
  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const resetSelection = useAssetStore((s) => s.resetSelection);

  const retireRoom = useRetireRoomMutation();
  const unplaceRack = useUnplaceRackMutation();
  const roomMapQuery = useRoomMapQuery(
    state?.roomId ?? '',
    Boolean(state?.roomId)
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!state) return null;

  const placedRacks = roomMapQuery.data?.data.racks ?? [];
  const activeRackCount =
    roomMapQuery.data?.data.capacity.active_rack_count ?? state.activeRackCount;
  const hasMountedRacks = placedRacks.length > 0 || activeRackCount > 0;
  const isPending =
    isExecuting || retireRoom.isPending || unplaceRack.isPending;

  const handleClose = () => {
    if (isPending) return;
    setErrorMessage(null);
    setProgressText(null);
    setRetireRoomModalState(null);
  };

  const handleConfirm = async () => {
    if (isPending || roomMapQuery.isLoading) return;
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const racksToUnplace = roomMapQuery.data?.data.racks ?? [];
      if (racksToUnplace.length > 0) {
        await unplaceAllRacksInRoom({
          roomId: state.roomId,
          racks: racksToUnplace,
          resolveInitialEtag: resolveRoomEtag,
          unplaceRack: ({ rackId, etag, roomId }) =>
            unplaceRack.mutateAsync({ rackId, etag, roomId }),
          onProgress: setProgressText,
        });
      }

      setProgressText('Retiring room…');
      await retireRoom.mutateAsync(state.roomId);

      toast.success(
        racksToUnplace.length > 0
          ? `Unplaced ${racksToUnplace.length} rack(s) and retired room "${state.roomName}".`
          : `Room "${state.roomName}" retired.`
      );
      const siteId = useAssetStore.getState().selectedSiteId;
      setRetireRoomModalState(null);
      if (siteId) setSelectedSiteId(siteId);
      else resetSelection();
    } catch (error) {
      handleRoomLayoutConflict(error, [state.roomId]);
      void roomMapQuery.refetch();
      setErrorMessage(
        isApiError(error)
          ? (error.detail ?? error.message)
          : 'Could not finish retiring this room. Check remaining racks and retry.'
      );
    } finally {
      setIsExecuting(false);
      setProgressText(null);
    }
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // RETIRE ROOM"
      title={`Retire ${state.roomName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 p-6">
        <div
          className={`flex items-start gap-3 rounded-md border p-4 ${
            hasMountedRacks
              ? 'border-amber/35 bg-amber/10'
              : 'border-amber/30 bg-amber/10'
          }`}
        >
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0 text-amber"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-foreground">
            {hasMountedRacks
              ? `This room currently holds ${placedRacks.length || activeRackCount} rack${
                  (placedRacks.length || activeRackCount) === 1 ? '' : 's'
                }. Clicking "Unplace all & Retire" will move all listed racks to Archived Store (without deleting them) and then retire this room.`
              : 'The room will disappear from active lists and can no longer be edited or receive racks. Its record and room-map history are kept.'}
          </p>
        </div>

        <AttachedRacksList racks={placedRacks} />

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-critical/40 bg-critical/10 px-3.5 py-2.5 text-xs leading-relaxed text-critical"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending || roomMapQuery.isLoading}
            className="h-9 cursor-pointer rounded-md bg-destructive px-4 text-xs font-semibold text-destructive-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending
              ? (progressText ?? 'Retiring…')
              : hasMountedRacks
                ? 'Unplace all & Retire'
                : 'Retire room'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
