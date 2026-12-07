'use client';

import { useMemo } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useRoomsQuery } from '@/hooks/asset/use-asset-topology-queries';
import { ChevronDown, ChevronRight, MapPin, Pencil, Plus } from 'lucide-react';
import type { Site } from '@/types/asset-topology';
import type { AssetApiRack } from '@/types/assets';
import { RoomItem } from './RoomItem';

interface SiteItemProps {
  site: Site;
  maxLevel: 'rack' | 'node';
  query: string;
  racksByRoom: Map<string, AssetApiRack[]>;
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
  enableTopologyActions: boolean;
}

const ACTION_BTN =
  'rounded p-1 text-muted-foreground transition-colors duration-150 hover:text-cyan-ice focus-visible:outline-2 focus-visible:outline-cyan';

export function SiteItem({
  site,
  maxLevel,
  query,
  racksByRoom,
  openNodes,
  onToggle,
  enableTopologyActions,
}: SiteItemProps) {
  const selectedSiteId = useAssetStore((s) => s.selectedSiteId);
  const selectedRoomId = useAssetStore((s) => s.selectedRoomId);
  const selectedRackId = useAssetStore((s) => s.selectedRackId);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);

  const setSelectedSiteId = useAssetStore((s) => s.setSelectedSiteId);
  const resetSelection = useAssetStore((s) => s.resetSelection);
  const setIsUnmappedDrawerOpen = useAssetStore(
    (s) => s.setIsUnmappedDrawerOpen
  );
  const setSiteModalState = useAssetStore((s) => s.setSiteModalState);
  const setRoomModalState = useAssetStore((s) => s.setRoomModalState);

  const explicitOpen = openNodes[site.id];
  const loadRooms =
    explicitOpen === true ||
    selectedSiteId === site.id ||
    !!query ||
    !!selectedRackId;

  const roomsQuery = useRoomsQuery(site.id, undefined, loadRooms);
  const rooms = useMemo(() => roomsQuery.data?.data ?? [], [roomsQuery.data]);

  const siteMatches = !query || site.name.toLowerCase().includes(query);
  const visibleRooms = useMemo(
    () =>
      rooms.filter((room) => {
        if (siteMatches) return true;
        if (room.name.toLowerCase().includes(query)) return true;
        return (racksByRoom.get(room.id) ?? []).some((rack) =>
          rack.name.toLowerCase().includes(query)
        );
      }),
    [rooms, siteMatches, query, racksByRoom]
  );

  const containsSelectedRack =
    !!selectedRackId &&
    rooms.some((room) =>
      (racksByRoom.get(room.id) ?? []).some(
        (rack) => rack.id === selectedRackId
      )
    );
  const siteOpen =
    explicitOpen ??
    (selectedSiteId === site.id ||
      containsSelectedRack ||
      (!!query && !siteMatches && visibleRooms.length > 0));

  const isActive =
    selectedSiteId === site.id &&
    !selectedRoomId &&
    !selectedRackId &&
    !selectedAssetId &&
    !selectedNodeCode;

  if (
    query &&
    !siteMatches &&
    roomsQuery.isSuccess &&
    visibleRooms.length === 0
  ) {
    return null;
  }

  const handleSiteClick = () => {
    if (isActive) {
      resetSelection();
      return;
    }
    setSelectedSiteId(site.id);
    setIsUnmappedDrawerOpen(false);
    if (!siteOpen) onToggle(site.id, siteOpen);
  };

  return (
    <div className="w-full">
      <div className="group/site flex items-center w-full min-w-0">
        <button
          type="button"
          onClick={() => onToggle(site.id, siteOpen)}
          aria-expanded={siteOpen}
          aria-label={`${siteOpen ? 'Collapse' : 'Expand'} ${site.name}`}
          className="p-1 shrink-0 text-muted-foreground hover:text-cyan-ice"
        >
          {siteOpen ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
        </button>

        <button
          type="button"
          onClick={handleSiteClick}
          className={`flex-1 text-left px-2 py-1.5 rounded flex items-center gap-2 min-w-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
            isActive
              ? 'bg-cyan/10 text-cyan border border-cyan/30 font-semibold light:bg-primary/30 hover:light:bg-primary/40'
              : 'text-foreground hover:bg-white/3 hover:light:bg-primary/15 border border-transparent'
          }`}
        >
          <MapPin className="size-3.5 text-purple shrink-0" />
          <span className="truncate flex-1 font-semibold">{site.name}</span>
        </button>

        {enableTopologyActions && (
          <div className="ml-0.5 flex shrink-0 items-center opacity-0 transition-opacity duration-150 group-hover/site:opacity-100 group-focus-within/site:opacity-100">
            <button
              type="button"
              onClick={() =>
                setRoomModalState({
                  isOpen: true,
                  mode: 'create',
                  siteId: site.id,
                })
              }
              aria-label={`Add room to ${site.name}`}
              title="Add room"
              className={ACTION_BTN}
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                setSiteModalState({
                  isOpen: true,
                  mode: 'edit',
                  siteId: site.id,
                })
              }
              aria-label={`Edit site ${site.name}`}
              title="Edit site"
              className={ACTION_BTN}
            >
              <Pencil className="size-3" />
            </button>
          </div>
        )}
      </div>

      {siteOpen && (
        <div className="ml-2 border-l border-border/40 pl-2 space-y-0.5 mt-0.5">
          {roomsQuery.isLoading && (
            <div className="h-6 rounded bg-white/5 light:bg-black/5 animate-pulse" />
          )}
          {roomsQuery.isSuccess && visibleRooms.length === 0 && (
            <p className="px-2 py-1 text-[10px] text-muted-foreground/60">
              No rooms yet
            </p>
          )}
          {visibleRooms.map((room) => (
            <RoomItem
              key={room.id}
              room={room}
              siteId={site.id}
              maxLevel={maxLevel}
              racks={racksByRoom.get(room.id) ?? []}
              query={query}
              parentMatches={siteMatches}
              openNodes={openNodes}
              onToggle={onToggle}
              enableTopologyActions={enableTopologyActions}
            />
          ))}
        </div>
      )}
    </div>
  );
}
