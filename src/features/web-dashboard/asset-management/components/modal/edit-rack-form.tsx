'use client';

import { useState } from 'react';
// import { ArrowLeftRight } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useUpdateRackApiMutation } from '@/hooks/asset/use-asset-mutations';
import { useRackQuery } from '@/hooks/asset/use-asset-queries';
// import { useRoomQuery } from '@/hooks/asset/use-asset-topology-queries';
import type { AssetApiUpdateRackRequest, RackRotation } from '@/types/assets';
import { useAssetStore } from '../../hooks/useAssetStore';
import { ASSET_NAME_MAX_LENGTH } from '../../lib/constant';

const INPUT_CLASS =
  'w-full bg-background border border-[#25304A] text-foreground rounded-lg p-2.5 font-mono text-xs focus:outline-none focus:border-cyan disabled:opacity-60';
const LABEL_CLASS =
  'font-mono text-xs text-muted-foreground/80 light:text-muted-foreground light:font-bold uppercase';

export function EditRackLoader({ rackId }: { rackId: string }) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  const rackQuery = useRackQuery(rackId);
  const rack = rackQuery.data?.data;

  if (!rack) {
    return (
      <ModalLayout
        onClose={() => setCreateEditRackModal(null)}
        eyebrow="ADMIN // EDIT RACK"
        title="Edit rack"
        maxWidth="max-w-md"
      >
        <div className="p-6 space-y-3" aria-busy="true">
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          {rackQuery.isError && (
            <p className="text-xs text-critical">Could not load rack.</p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <EditRackForm
      rackId={rack.id}
      initialName={rack.name}
      initialCapacity={rack.u_capacity}
      currentRoomId={rack.current_location?.room_id ?? null}
      locationLabel={rack.location_label}
      rotation={rack.current_location?.rotation ?? null}
    />
  );
}

function EditRackForm({
  rackId,
  initialName,
  initialCapacity,
  // currentRoomId,
  // locationLabel,
  // rotation,
}: {
  rackId: string;
  initialName: string;
  initialCapacity: number;
  currentRoomId: string | null;
  locationLabel: string | null;
  rotation: RackRotation | null;
}) {
  const setCreateEditRackModal = useAssetStore((s) => s.setCreateEditRackModal);
  // const setRelocateRackModalState = useAssetStore(
  //   (s) => s.setRelocateRackModalState
  // );

  // const roomQuery = useRoomQuery(currentRoomId ?? '', !!currentRoomId);
  const updateRack = useUpdateRackApiMutation();
  const isPending = updateRack.isPending;

  const [name, setName] = useState(initialName);
  const [uCapacity, setUCapacity] = useState(String(initialCapacity));

  const trimmed = name.trim();
  const parsedCapacity = Number(uCapacity);
  const validCapacity =
    uCapacity.trim() !== '' &&
    Number.isInteger(parsedCapacity) &&
    parsedCapacity >= 1;

  let error: string | null = null;
  if (!trimmed) error = 'Rack name is required.';
  else if (trimmed.length > ASSET_NAME_MAX_LENGTH)
    error = `Rack name must be ${ASSET_NAME_MAX_LENGTH} characters or fewer.`;
  else if (!validCapacity) error = 'U capacity must be a whole number >= 1.';

  const handleClose = () => {
    if (isPending) return;
    setCreateEditRackModal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending) return;

    const payload: AssetApiUpdateRackRequest = {};
    if (trimmed !== initialName) payload.name = trimmed;
    if (parsedCapacity !== initialCapacity) payload.u_capacity = parsedCapacity;

    if (Object.keys(payload).length === 0) {
      setCreateEditRackModal(null);
      return;
    }

    updateRack.mutate(
      { rackId, payload },
      {
        onSuccess: (res) => {
          toast.success(`Rack "${res.data.name}" updated.`);
          setCreateEditRackModal(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="ADMIN // EDIT RACK"
      title={`Edit ${initialName}`}
      isPending={isPending}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-1">
          <label htmlFor="edit-rack-name" className={LABEL_CLASS}>
            Rack name
          </label>
          <input
            id="edit-rack-name"
            type="text"
            autoFocus
            disabled={isPending}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="edit-rack-capacity" className={LABEL_CLASS}>
            Capacity (U)
          </label>
          <input
            id="edit-rack-capacity"
            type="number"
            min={1}
            disabled={isPending}
            value={uCapacity}
            onChange={(e) => setUCapacity(e.target.value)}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>

        {/* <div className="panel p-3 flex items-center justify-between gap-3">
          <div className="min-w-0 text-xs">
            <div className="label-mono text-[10px] text-muted-foreground">
              Current location
            </div>
            <div className="mt-0.5 truncate font-mono text-foreground">
              {currentRoomId
                ? `${roomQuery.data?.data.name ?? 'Room'} · ${locationLabel ?? ''} (${rotation ?? 0}°)`
                : 'Unplaced (in drawer)'}
            </div>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setCreateEditRackModal(null);
              setRelocateRackModalState({ isOpen: true, rackId });
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] text-cyan-ice hover:border-cyan/40 transition"
          >
            <ArrowLeftRight className="size-3.5" />
            Relocate
          </button>
        </div> */}

        {error && <p className="text-[11px] text-critical">{error}</p>}

        <div className="flex items-center justify-end gap-3 border-t border-[#25304A] pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="px-4 py-2 text-xs font-mono rounded-lg border border-border/30 text-muted-foreground hover:text-foreground hover:bg-white/5 transition"
          >
            CANCEL
          </button>
          <button
            type="submit"
            disabled={isPending || !!error}
            className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            {isPending ? 'SAVING...' : 'SAVE CHANGES'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
