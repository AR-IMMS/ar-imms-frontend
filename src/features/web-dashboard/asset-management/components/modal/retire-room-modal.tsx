'use client';

import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { useRetireRoomMutation } from '@/hooks/asset/use-asset-topology-mutations';
import { useRoomMapQuery } from '@/hooks/asset/use-asset-topology-queries';
import { useAssetStore } from '../../hooks/useAssetStore';

export default function RetireRoomModal() {
  const state = useAssetStore((s) => s.retireRoomModalState);
  const setRetireRoomModalState = useAssetStore(
    (s) => s.setRetireRoomModalState
  );
  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const resetSelection = useAssetStore((s) => s.resetSelection);

  const retireRoom = useRetireRoomMutation();
  const roomMapQuery = useRoomMapQuery(
    state?.roomId ?? '',
    Boolean(state?.roomId)
  );
  const isPending = retireRoom.isPending;

  if (!state) return null;

  const activeRackCount =
    roomMapQuery.data?.data.capacity.active_rack_count ?? state.activeRackCount;
  const blocked = activeRackCount > 0;

  const handleClose = () => {
    if (isPending) return;
    setRetireRoomModalState(null);
  };

  const handleConfirm = () => {
    if (blocked || isPending) return;
    retireRoom.mutate(state.roomId, {
      onSuccess: () => {
        toast.success(`Room "${state.roomName}" retired.`);
        const siteId = useAssetStore.getState().selectedSiteId;
        setRetireRoomModalState(null);
        if (siteId) setSelectedSiteId(siteId);
        else resetSelection();
      },
    });
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // RETIRE ROOM"
      title={`Retire ${state.roomName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <div className="space-y-5 p-6">
        <div
          className={`flex items-start gap-3 rounded-md border p-4 ${
            blocked
              ? 'border-critical/30 bg-critical/10'
              : 'border-amber/30 bg-amber/10'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 size-5 shrink-0 ${
              blocked ? 'text-critical' : 'text-amber'
            }`}
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-foreground">
            {blocked
              ? `This room still holds ${activeRackCount} rack${
                  activeRackCount === 1 ? '' : 's'
                }. Unplace or move every rack out of the room before retiring it.`
              : 'The room will disappear from active lists and can no longer be edited or receive racks. Its record and room-map history are kept.'}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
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
            disabled={blocked || isPending}
            className="h-9 cursor-pointer rounded-md bg-destructive px-4 text-xs font-semibold text-destructive-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending ? 'Retiring…' : 'Retire room'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
