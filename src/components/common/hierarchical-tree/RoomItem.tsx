'use client';

import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { ChevronDown, ChevronRight, Layers, Pencil } from 'lucide-react';
import type { Room } from '@/types/asset-topology';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { RackItem } from './RackItem';
import type { TreeSelectionMode } from './types';

interface RoomItemProps {
  room: Room;
  siteId: string;
  maxLevel: 'rack' | 'node';
  selectionMode: TreeSelectionMode;
  racks: AssetApiRack[];
  /** Lower-cased search text; empty when not searching. */
  query: string;
  /** True when the parent Site name already matches the search. */
  parentMatches: boolean;
  matchedNodeRackIds: Set<string>;
  matchedNodesByRack: Map<string, AssetApiAsset[]>;
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
  enableTopologyActions: boolean;
}

export function RoomItem({
  room,
  siteId,
  maxLevel,
  selectionMode,
  racks,
  query,
  parentMatches,
  matchedNodeRackIds,
  matchedNodesByRack,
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
    : racks.filter(
        (rack) =>
          rack.name.toLowerCase().includes(query) ||
          matchedNodeRackIds.has(rack.id)
      );

  const containsSelectedRack =
    !!selectedRackId && racks.some((rack) => rack.id === selectedRackId);
  const roomOpen =
    openNodes[room.id] ??
    (selectedRoomId === room.id ||
      containsSelectedRack ||
      (!!query && !showAllRacks && visibleRacks.length > 0));

  const isActive =
    selectionMode === 'topology' &&
    selectedRoomId === room.id &&
    !selectedRackId &&
    !selectedAssetId &&
    !selectedNodeCode;

  const handleRoomClick = () => {
    if (selectionMode === 'monitoring') {
      onToggle(room.id, roomOpen);
      return;
    }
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
      <div className="group/room flex w-full min-w-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => onToggle(room.id, roomOpen)}
          aria-expanded={roomOpen}
          aria-label={`${roomOpen ? 'Collapse' : 'Expand'} ${room.name}`}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {roomOpen ? (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleRoomClick}
          className={`flex min-h-8 flex-1 min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isActive
              ? 'border-primary/30 bg-primary/10 font-semibold text-foreground'
              : 'border-transparent text-foreground hover:bg-surface-2'
          }`}
        >
          <Layers
            className="size-3.5 shrink-0 text-entity-room"
            aria-hidden="true"
          />
          <span className="flex-1 truncate">{room.name}</span>
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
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
            className="ml-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity duration-150 hover:bg-surface-2 hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover/room:opacity-100 group-focus-within/room:opacity-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:size-9"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {roomOpen && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2.5">
          {visibleRacks.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">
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
              query={query}
              parentMatches={showAllRacks}
              matchedNodes={matchedNodesByRack.get(rack.id)}
              openNodes={openNodes}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
