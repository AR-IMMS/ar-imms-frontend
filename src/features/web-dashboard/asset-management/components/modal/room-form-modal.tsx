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
  'h-9 w-full rounded-md border border-border bg-surface-1 px-3 text-xs tabular-nums text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60';
const LABEL_CLASS = 'block text-xs font-medium text-foreground';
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
          <div className="h-9 rounded-md bg-surface-2 animate-pulse" />
          <div className="h-9 rounded-md bg-surface-2 animate-pulse" />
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
        className="flex-1 space-y-4 overflow-y-auto p-6 custom-scrollbar"
      >
        <div className="space-y-1.5">
          <span className={LABEL_CLASS}>Site</span>
          <div className="flex h-9 w-full items-center rounded-md border border-border bg-surface-2/60 px-3 text-xs text-muted-foreground">
            {siteName ?? 'Loading…'}
          </div>
        </div>

        {isRetired && (
          <p className="rounded-md border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
            This room is retired and can no longer be edited.
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="room-name" className={LABEL_CLASS}>
            Room name
          </label>
          <input
            id="room-name"
            name="roomName"
            type="text"
            autoComplete="off"
            value={name}
            disabled={isPending || isRetired}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. Server Room A…"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="room-width" className={LABEL_CLASS}>
              Width (mm)
            </label>
            <input
              id="room-width"
              name="roomWidth"
              type="number"
              inputMode="numeric"
              min={1}
              value={width}
              disabled={isPending || isRetired}
              onChange={(e) => setWidth(e.target.value)}
              className={`${INPUT_CLASS} font-mono`}
              placeholder="6000"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="room-depth" className={LABEL_CLASS}>
              Depth (mm)
            </label>
            <input
              id="room-depth"
              name="roomDepth"
              type="number"
              inputMode="numeric"
              min={1}
              value={depth}
              disabled={isPending || isRetired}
              onChange={(e) => setDepth(e.target.value)}
              className={`${INPUT_CLASS} font-mono`}
              placeholder="4000"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="room-snap" className={LABEL_CLASS}>
            Grid snap (mm)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="room-snap"
              name="roomSnap"
              type="number"
              inputMode="numeric"
              min={1}
              value={snap}
              disabled={isPending || isRetired}
              onChange={(e) => setSnap(e.target.value)}
              className={`${INPUT_CLASS} max-w-32 font-mono`}
            />
            {SNAP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isPending || isRetired}
                onClick={() => setSnap(String(preset))}
                className={`h-9 cursor-pointer rounded-md border px-3 font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                  snapMm === preset
                    ? 'border-primary bg-primary/10 font-semibold text-primary'
                    : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div
          className="rounded-md border border-border bg-surface-2/60 p-3 text-xs"
          aria-live="polite"
        >
          <div className="font-medium text-muted-foreground">Grid preview</div>
          {widthMm && depthMm && snapMm ? (
            <div className="mt-1 tabular-nums text-foreground">
              {formatRoomSize(widthMm, depthMm)} · {columns} × {rows} cells (
              {(columns ?? 0) * (rows ?? 0)} total)
            </div>
          ) : (
            <div className="mt-1 text-muted-foreground">
              Enter width, depth and grid snap to preview the grid.
            </div>
          )}
        </div>

        {error && (widthMm || name.length > 0 || width || depth) && (
          <p className="text-xs text-critical" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-center gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="h-9 cursor-pointer rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || !!error || isRetired}
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            {isPending
              ? 'Saving…'
              : mode === 'edit'
                ? 'Save changes'
                : 'Create room'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
