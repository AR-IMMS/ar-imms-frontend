'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import {
  useCreateRoomMutation,
  useUpdateRoomMutation,
} from '@/hooks/asset/use-asset-topology-mutations';
import {
  useRoomQuery,
  useSiteQuery,
} from '@/hooks/asset/use-asset-topology-queries';
import type { UpdateRoomRequest } from '@/types/asset-topology';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { formatRoomSize, gridCellCount } from '../../lib/utils/room-format';

const INPUT_CLASS =
  'w-full bg-background border border-[#25304A] text-foreground rounded-lg p-2.5 font-mono text-xs tabular-nums focus:outline-none focus:border-cyan disabled:opacity-60';
const LABEL_CLASS =
  'font-mono text-xs text-muted-foreground/80 light:text-muted-foreground light:font-bold uppercase';
const SNAP_PRESETS = [600, 1000, 1200];

function parsePositiveInt(value: string): number | null {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isInteger(parsed) && parsed >= 1
    ? parsed
    : null;
}

export default function RoomFormModal() {
  const roomModalState = useAssetStore((s) => s.roomModalState);
  if (!roomModalState?.isOpen) return null;

  return (
    <RoomFormLoader
      key={`${roomModalState.mode}-${roomModalState.roomId ?? 'new'}-${roomModalState.siteId}`}
      mode={roomModalState.mode}
      siteId={roomModalState.siteId}
      roomId={roomModalState.roomId ?? null}
    />
  );
}

function RoomFormLoader({
  mode,
  siteId,
  roomId,
}: {
  mode: 'create' | 'edit';
  siteId: string;
  roomId: string | null;
}) {
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const roomQuery = useRoomQuery(roomId ?? '', mode === 'edit');
  const room = roomQuery.data?.data;

  if (mode === 'edit' && !room) {
    return (
      <ModalLayout
        onClose={() => setRoomModalState(null)}
        eyebrow="ADMIN // EDIT ROOM"
        title="Edit room"
        maxWidth="max-w-lg"
      >
        <div className="p-6 space-y-3" aria-busy="true">
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          {roomQuery.isError && (
            <p className="text-xs text-critical">
              Could not load this room. Close and try again.
            </p>
          )}
        </div>
      </ModalLayout>
    );
  }

  return (
    <RoomForm
      mode={mode}
      siteId={siteId}
      room={
        room
          ? {
              id: room.id,
              name: room.name,
              width_mm: room.width_mm,
              depth_mm: room.depth_mm,
              grid_snap_mm: room.grid_snap_mm,
              status: room.status,
            }
          : null
      }
    />
  );
}

interface RoomFormValues {
  id: string;
  name: string;
  width_mm: number;
  depth_mm: number;
  grid_snap_mm: number;
  status: 'ACTIVE' | 'RETIRED';
}

function RoomForm({
  mode,
  siteId,
  room,
}: {
  mode: 'create' | 'edit';
  siteId: string;
  room: RoomFormValues | null;
}) {
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );

  const siteQuery = useSiteQuery(siteId);
  const siteName = siteQuery.data?.data.name;

  const createRoom = useCreateRoomMutation();
  const updateRoom = useUpdateRoomMutation();
  const [isResolving, setIsResolving] = useState(false);
  const isPending = createRoom.isPending || updateRoom.isPending || isResolving;
  const isRetired = room?.status === 'RETIRED';

  const [name, setName] = useState(room?.name ?? '');
  const [width, setWidth] = useState(room ? String(room.width_mm) : '');
  const [depth, setDepth] = useState(room ? String(room.depth_mm) : '');
  const [snap, setSnap] = useState(room ? String(room.grid_snap_mm) : '1000');

  const trimmed = name.trim();
  const widthMm = parsePositiveInt(width);
  const depthMm = parsePositiveInt(depth);
  const snapMm = parsePositiveInt(snap);

  const columns = widthMm && snapMm ? gridCellCount(widthMm, snapMm) : null;
  const rows = depthMm && snapMm ? gridCellCount(depthMm, snapMm) : null;
  const hasGrid = columns !== null && rows !== null && columns * rows > 0;

  let error: string | null = null;
  if (trimmed.length === 0) error = 'Room name is required.';
  else if (trimmed.length > 128)
    error = 'Room name must be 128 characters or fewer.';
  else if (!widthMm || !depthMm || !snapMm)
    error =
      'Width, depth and grid snap must be whole numbers of at least 1 mm.';
  else if (!hasGrid)
    error =
      'The room is smaller than one grid cell. Reduce the grid snap or enlarge the room.';

  const handleClose = () => {
    if (isPending) return;
    setRoomModalState(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error || isPending || !widthMm || !depthMm || !snapMm) return;

    if (mode === 'create') {
      createRoom.mutate(
        {
          siteId,
          payload: {
            name: trimmed,
            width_mm: widthMm,
            depth_mm: depthMm,
            grid_snap_mm: snapMm,
          },
        },
        {
          onSuccess: (res) => {
            toast.success(`Room "${res.data.name}" created.`);
            setSelectedRoomId(res.data.id, siteId);
            setIsUnmappedDrawerOpen(false);
            setRoomModalState(null);
          },
        }
      );
      return;
    }

    if (!room || isRetired) return;

    const payload: UpdateRoomRequest = {};
    if (trimmed !== room.name) payload.name = trimmed;
    if (widthMm !== room.width_mm) payload.width_mm = widthMm;
    if (depthMm !== room.depth_mm) payload.depth_mm = depthMm;
    if (snapMm !== room.grid_snap_mm) payload.grid_snap_mm = snapMm;

    if (Object.keys(payload).length === 0) {
      setRoomModalState(null);
      return;
    }

    // Name-only updates must not send If-Match; layout changes require it.
    const layoutChanged =
      payload.width_mm !== undefined ||
      payload.depth_mm !== undefined ||
      payload.grid_snap_mm !== undefined;

    let etag: string | undefined;
    if (layoutChanged) {
      setIsResolving(true);
      try {
        etag = await resolveRoomEtag(room.id);
      } catch {
        toast.error('Could not read the latest room layout. Please try again.');
        setIsResolving(false);
        return;
      }
      setIsResolving(false);
    }

    updateRoom.mutate(
      { roomId: room.id, payload, etag },
      {
        onSuccess: (res) => {
          toast.success(`Room "${res.data.name}" updated.`);
          setRoomModalState(null);
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow={mode === 'edit' ? 'ADMIN // EDIT ROOM' : 'ADMIN // NEW ROOM'}
      title={mode === 'edit' ? 'Edit room' : 'Create room'}
      isPending={isPending}
      maxWidth="max-w-lg"
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 overflow-y-auto p-6 space-y-4"
      >
        <div className="space-y-1">
          <label className={LABEL_CLASS}>Site</label>
          <div className="w-full rounded-lg border border-[#25304A]/60 bg-background/40 p-2.5 font-mono text-xs text-muted-foreground">
            {siteName ?? 'Loading...'}
          </div>
        </div>

        {isRetired && (
          <p className="rounded-lg border border-critical/30 bg-critical/5 p-3 text-xs text-critical">
            This room is retired and can no longer be edited.
          </p>
        )}

        <div className="space-y-1">
          <label htmlFor="room-name" className={LABEL_CLASS}>
            Room name
          </label>
          <input
            id="room-name"
            type="text"
            value={name}
            disabled={isPending || isRetired}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. Server Room A"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="room-width" className={LABEL_CLASS}>
              Width (mm)
            </label>
            <input
              id="room-width"
              type="number"
              inputMode="numeric"
              min={1}
              value={width}
              disabled={isPending || isRetired}
              onChange={(e) => setWidth(e.target.value)}
              className={INPUT_CLASS}
              placeholder="6000"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="room-depth" className={LABEL_CLASS}>
              Depth (mm)
            </label>
            <input
              id="room-depth"
              type="number"
              inputMode="numeric"
              min={1}
              value={depth}
              disabled={isPending || isRetired}
              onChange={(e) => setDepth(e.target.value)}
              className={INPUT_CLASS}
              placeholder="4000"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="room-snap" className={LABEL_CLASS}>
            Grid snap (mm)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="room-snap"
              type="number"
              inputMode="numeric"
              min={1}
              value={snap}
              disabled={isPending || isRetired}
              onChange={(e) => setSnap(e.target.value)}
              className={`${INPUT_CLASS} max-w-32`}
            />
            {SNAP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isPending || isRetired}
                onClick={() => setSnap(String(preset))}
                className={`rounded-md border px-2.5 py-2 font-mono text-[11px] tabular-nums transition-colors duration-150 disabled:opacity-40 ${
                  snapMm === preset
                    ? 'border-cyan/50 bg-cyan/10 text-cyan'
                    : 'border-border text-muted-foreground hover:border-cyan/30 hover:text-foreground'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="panel p-3 font-mono text-xs" aria-live="polite">
          <div className="label-mono text-[10px] text-muted-foreground">
            Grid preview
          </div>
          {widthMm && depthMm && snapMm ? (
            <div className="mt-1 text-foreground tabular-nums">
              {formatRoomSize(widthMm, depthMm)} · {columns} × {rows} cells (
              {(columns ?? 0) * (rows ?? 0)} total)
            </div>
          ) : (
            <div className="mt-1 text-muted-foreground/70">
              Enter width, depth and grid snap to preview the grid.
            </div>
          )}
        </div>

        {error && (widthMm || name.length > 0 || width || depth) && (
          <p className="text-[11px] text-critical">{error}</p>
        )}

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
            type="submit"
            disabled={isPending || !!error || isRetired}
            className="px-4 py-2 text-xs font-mono rounded-lg bg-cyan text-primary-foreground font-semibold hover:brightness-110 transition disabled:opacity-40"
          >
            {isPending
              ? 'SAVING...'
              : mode === 'edit'
                ? 'SAVE CHANGES'
                : 'CREATE ROOM'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
