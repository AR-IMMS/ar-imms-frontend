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
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-amber/30 bg-amber/10 px-4 py-2"
    >
      <div className="flex items-center gap-2 text-xs">
        <Route className="size-4 shrink-0 text-amber" aria-hidden="true" />
        <span className="font-semibold text-foreground">Walkway edit mode</span>
        <span className="rounded border border-amber/35 bg-surface-1 px-2 py-0.5 font-mono text-xs tabular-nums text-amber">
          {activeWalkwayCells.length} cell
          {activeWalkwayCells.length === 1 ? '' : 's'}
        </span>
        {isDirty && (
          <span className="text-xs font-medium text-primary">
            Unsaved changes
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleClear}
          disabled={isPending || activeWalkwayCells.length === 0}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-amber/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Eraser className="size-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={isPending}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <X className="size-3.5" aria-hidden="true" />
          <span>Cancel</span>
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Check className="size-3.5" aria-hidden="true" />
          <span>{isPending ? 'Saving…' : 'Save walkways'}</span>
        </button>
      </div>
    </div>
  );
}
