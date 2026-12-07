'use client';

import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { ChevronDown, ChevronRight, Layers, Pencil } from 'lucide-react';
import type { Room } from '@/types/asset-topology';
import type { AssetApiRack } from '@/types/assets';
import { RackItem } from './RackItem';

interface RoomItemProps {
  room: Room;
  siteId: string;
  maxLevel: 'rack' | 'node';
  racks: AssetApiRack[];
  /** Lower-cased search text; empty when not searching. */
  query: string;
  /** True when the parent Site name already matches the search. */
  parentMatches: boolean;
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
  enableTopologyActions: boolean;
}

export function RoomItem({
  room,
  siteId,
  maxLevel,
  racks,
  query,
  parentMatches,
  openNodes,
  onToggle,
  enableTopologyActions,
}: RoomItemProps) {
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const setSelectedRoomId = useAssetStore((s) => s.setSelectedRoomId);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);

  const roomMatches = !query || room.name.toLowerCase().includes(query);
  const showAllRacks = !query || parentMatches || roomMatches;
  const visibleRacks = showAllRacks
    ? racks
    : racks.filter((rack) => rack.name.toLowerCase().includes(query));

  const containsSelectedRack =
    !!selectedRackId && racks.some((rack) => rack.id === selectedRackId);
  const roomOpen =
    openNodes[room.id] ??
    (selectedRoomId === room.id ||
      containsSelectedRack ||
      (!!query && !showAllRacks && visibleRacks.length > 0));

  const isActive =
    selectedRoomId === room.id &&
    !selectedRackId &&
    !selectedAssetId &&
    !selectedNodeCode;

  const handleRoomClick = () => {
    if (isActive) {
      setSelectedSiteId(siteId);
      return;
    }
    setSelectedRoomId(room.id, siteId);
    setIsUnmappedDrawerOpen(false);
    if (!roomOpen) onToggle(room.id, roomOpen);
  };

  return (
    <div className="w-full">
      <div className="group/room flex items-center w-full min-w-0">
        <button
          type="button"
          onClick={() => onToggle(room.id, roomOpen)}
          aria-expanded={roomOpen}
          aria-label={`${roomOpen ? 'Collapse' : 'Expand'} ${room.name}`}
          className="p-1 shrink-0 text-muted-foreground hover:text-cyan-ice"
        >
          {roomOpen ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
        </button>

        <button
          type="button"
          onClick={handleRoomClick}
          className={`flex-1 text-left px-2 py-1 rounded flex items-center gap-2 min-w-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
            isActive
              ? 'bg-cyan/10 text-cyan border border-cyan/30 font-semibold light:bg-primary/30 hover:light:bg-primary/40'
              : 'text-foreground hover:bg-white/3 hover:light:bg-primary/15 border border-transparent'
          }`}
        >
          <Layers className="size-3.5 text-cyan-ice shrink-0" />
          <span className="truncate flex-1">{room.name}</span>
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {racks.length}
          </span>
        </button>

        {enableTopologyActions && (
          <button
            type="button"
            onClick={() =>
              setRoomModalState({
                isOpen: true,
                mode: 'edit',
                siteId,
                roomId: room.id,
              })
            }
            aria-label={`Edit room ${room.name}`}
            title="Edit room"
            className="ml-0.5 shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity duration-150 hover:text-cyan-ice focus-visible:opacity-100 group-hover/room:opacity-100 group-focus-within/room:opacity-100"
          >
            <Pencil className="size-3" />
          </button>
        )}
      </div>

      {roomOpen && (
        <div
          className={`${
            maxLevel === 'rack' ? 'ml-8' : 'ml-2'
          } border-l border-border/40 pl-2 space-y-0.5 mt-0.5`}
        >
          {visibleRacks.length === 0 && (
            <p className="px-2 py-1 text-[10px] text-muted-foreground/60">
              No racks placed
            </p>
          )}
          {visibleRacks.map((rack) => (
            <RackItem
              key={rack.id}
              rack={{ id: rack.id, displayName: rack.name }}
              siteId={siteId}
              roomId={room.id}
              maxLevel={maxLevel}
              openNodes={openNodes}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
