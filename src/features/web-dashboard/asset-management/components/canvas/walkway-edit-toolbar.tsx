'use client';

import { useState } from 'react';
import { Check, Eraser, Route, X } from 'lucide-react';
import { toast } from 'sonner';
import { useUpdateRoomMutation } from '@/hooks/asset/use-asset-topology-mutations';
import type { RoomMap, RoomMapCell } from '@/types/asset-topology';
import { useAssetStore } from '../../hooks/useAssetStore';
import { resolveRoomEtag } from '../../hooks/useRoomMapWithEtag';
import { handleRoomLayoutConflict } from '../../lib/utils/etag';
import { areWalkwayCellListsEqual } from '../../lib/utils/room-grid';

interface WalkwayEditToolbarProps {
  roomMap: RoomMap;
  activeWalkwayCells: RoomMapCell[];
}

export function WalkwayEditToolbar({
  roomMap,
  activeWalkwayCells,
}: WalkwayEditToolbarProps) {
  const setIsWalkwayEditMode = useAssetStore((s) => s.setIsWalkwayEditMode);
  const setDraftWalkwayCells = useAssetStore((s) => s.setDraftWalkwayCells);

  const updateRoom = useUpdateRoomMutation();
  const [isResolvingEtag, setIsResolvingEtag] = useState(false);

  const isDirty = !areWalkwayCellListsEqual(
    activeWalkwayCells,
    roomMap.walkway_cells
  );
  const isPending = updateRoom.isPending || isResolvingEtag;

  const handleCancel = () => {
    if (isPending) return;
    setIsWalkwayEditMode(false);
  };

  const handleClear = () => {
    if (isPending) return;
    setDraftWalkwayCells([]);
  };

  const handleSave = async () => {
    if (isPending) return;
    if (!isDirty) {
      setIsWalkwayEditMode(false);
      return;
    }

    setIsResolvingEtag(true);
    let etag: string;
    try {
      etag = await resolveRoomEtag(roomMap.id);
    } catch {
      toast.error('Could not resolve room layout ETag. Please retry.');
      setIsResolvingEtag(false);
      return;
    }
    setIsResolvingEtag(false);

    updateRoom.mutate(
      {
        roomId: roomMap.id,
        payload: { walkway_cells: activeWalkwayCells },
        etag,
      },
      {
        onSuccess: () => {
          toast.success('Room walkways updated.');
          setIsWalkwayEditMode(false);
        },
        onError: (error) => {
          if (handleRoomLayoutConflict(error, [roomMap.id])) {
            setDraftWalkwayCells(null);
          }
        },
      }
    );
  };

  return (
    <div
      role="region"
      aria-label="Walkway layout editor"
      className="glass absolute top-14 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center gap-3 rounded-xl border border-amber/40 bg-background/90 px-4 py-2.5 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center gap-2 font-mono text-xs">
        <Route className="size-4 text-amber shrink-0" />
        <span className="font-semibold text-foreground">Walkway Edit</span>
        <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[10px] tabular-nums text-amber">
          {activeWalkwayCells.length} cell
          {activeWalkwayCells.length === 1 ? '' : 's'}
        </span>
        {isDirty && <span className="text-[10px] text-cyan-ice">Unsaved</span>}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleClear}
          disabled={isPending || activeWalkwayCells.length === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors duration-150 hover:border-amber/40 hover:text-foreground disabled:opacity-40"
        >
          <Eraser className="size-3.5" />
          Clear
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={isPending}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors duration-150 hover:bg-white/5 hover:text-foreground disabled:opacity-40"
        >
          <X className="size-3.5" />
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan px-3 py-1.5 font-mono text-[11px] font-semibold text-primary-foreground transition-colors duration-150 hover:brightness-110 disabled:opacity-40"
        >
          <Check className="size-3.5" />
          {isPending ? 'Saving...' : 'Save walkways'}
        </button>
      </div>
    </div>
  );
}
