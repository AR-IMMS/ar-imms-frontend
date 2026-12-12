'use client';

import { Layers, Server } from 'lucide-react';
import {
  RACK_STATUS_COLOR,
  ROOM_STATUS_COLOR,
} from '@/features/web-dashboard/asset-management/lib/constant';
import type { RetiredRoomWithSite } from '@/hooks/asset/use-asset-topology-queries';
import type { AssetApiRack } from '@/types/assets';

interface ArchivedSearchResultsProps {
  racks: AssetApiRack[];
  retiredRooms: RetiredRoomWithSite[];
  isLoading: boolean;
  isError: boolean;
  selectedRoomId: string | null;
  selectedRackId: string | null;
  selectedNodeId: string | null;
  onSelectRack: (_rack: AssetApiRack) => void;
  onSelectRoom: (_room: RetiredRoomWithSite) => void;
  onRetry: () => void;
}

/**
 * Compact Blueprint CAD search results list for unplaced Racks and retired Rooms/Racks.
 */
export function ArchivedSearchResults({
  racks,
  retiredRooms,
  isLoading,
  isError,
  selectedRoomId,
  selectedRackId,
  selectedNodeId,
  onSelectRack,
  onSelectRoom,
  onRetry,
}: ArchivedSearchResultsProps) {
  const totalCount = racks.length + retiredRooms.length;
  if (!isLoading && !isError && totalCount === 0) {
    return null;
  }

  return (
    <section
      aria-label="Matching unplaced and retired topology"
      className="mb-2 border-b border-border pb-2"
    >
      <div className="mb-1.5 flex items-center justify-between px-2">
        <span className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Unplaced &amp; Retired
        </span>
        {(!isLoading || totalCount > 0) && (
          <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-muted-foreground">
            {totalCount}
          </span>
        )}
      </div>

      {isLoading && totalCount === 0 && (
        <div className="space-y-1.5 px-1" aria-busy="true">
          <div className="h-11 animate-pulse rounded-md bg-surface-2" />
        </div>
      )}

      {isError && totalCount === 0 && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-2.5 py-2 text-xs text-muted-foreground">
          <span>Could not search archived items.</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry
          </button>
        </div>
      )}

      {totalCount > 0 && (
        <div className="space-y-0.5">
          {retiredRooms.map((room) => {
            const isActive =
              selectedRoomId === room.id && !selectedRackId && !selectedNodeId;

            return (
              <button
                key={`retired-room-${room.id}`}
                type="button"
                onClick={() => onSelectRoom(room)}
                className={`flex min-h-10 w-full cursor-pointer flex-col gap-0.5 rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? 'border-primary/30 bg-primary/10 text-foreground'
                    : 'border-transparent text-foreground hover:bg-surface-2'
                }`}
              >
                <div className="flex w-full min-w-0 items-center gap-2">
                  <Layers
                    className="size-3.5 shrink-0 text-entity-room"
                    aria-hidden="true"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      isActive ? 'font-semibold' : 'font-medium'
                    }`}
                    title={room.name}
                  >
                    {room.name}
                  </span>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs leading-none font-medium ${ROOM_STATUS_COLOR.RETIRED}`}
                  >
                    RETIRED
                  </span>
                </div>
                <div className="w-full truncate pl-5 font-mono text-xs text-muted-foreground">
                  {room.siteName} · Retired room
                </div>
              </button>
            );
          })}

          {racks.map((rack) => {
            const isActive = selectedRackId === rack.id && !selectedNodeId;
            const isRetired = rack.status === 'RETIRED';

            return (
              <button
                key={`archived-rack-${rack.id}`}
                type="button"
                onClick={() => onSelectRack(rack)}
                className={`flex min-h-10 w-full cursor-pointer flex-col gap-0.5 rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? 'border-primary/30 bg-primary/10 text-foreground'
                    : 'border-transparent text-foreground hover:bg-surface-2'
                }`}
              >
                <div className="flex w-full min-w-0 items-center gap-2">
                  <Server
                    className="size-3.5 shrink-0 text-entity-rack"
                    aria-hidden="true"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      isActive ? 'font-semibold' : 'font-medium'
                    }`}
                    title={rack.name}
                  >
                    {rack.name}
                  </span>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs leading-none font-medium ${
                      isRetired
                        ? RACK_STATUS_COLOR.RETIRED
                        : 'border-border bg-surface-2 text-muted-foreground'
                    }`}
                  >
                    {isRetired ? 'RETIRED' : 'UNPLACED'}
                  </span>
                </div>
                <div className="w-full truncate pl-5 font-mono text-xs tabular-nums text-muted-foreground">
                  {rack.u_capacity}U ·{' '}
                  {isRetired ? 'Retired rack' : 'Unplaced rack'}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
