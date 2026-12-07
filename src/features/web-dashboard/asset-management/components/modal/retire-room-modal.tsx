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
      <div className="p-6 space-y-5">
        <div
          className={`flex items-start gap-3 rounded-lg border p-4 ${
            blocked
              ? 'border-red-500/20 bg-red-500/10'
              : 'border-amber/30 bg-amber/5'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 size-5 shrink-0 ${
              blocked ? 'text-red-500' : 'text-amber'
            }`}
          />
          <p className="text-xs leading-relaxed text-foreground/80">
            {blocked
              ? `This room still holds ${activeRackCount} rack${
                  activeRackCount === 1 ? '' : 's'
                }. Unplace or move every rack out of the room before retiring it.`
              : 'The room will disappear from active lists and can no longer be edited or receive racks. Its record and room-map history are kept.'}
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#25304A] pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition disabled:opacity-40"
          >
            CANCEL
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={blocked || isPending}
            className="px-4 py-2 text-xs font-mono rounded-lg bg-red-500 text-white font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            {isPending ? 'RETIRING...' : 'RETIRE ROOM'}
          </button>
        </div>
      </div>
    </ModalLayout>
  );
}
