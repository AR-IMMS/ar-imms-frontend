'use client';

import { useMemo } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useRoomsQuery } from '@/hooks/asset/use-asset-topology-queries';
import { ChevronDown, ChevronRight, MapPin, Pencil, Plus } from 'lucide-react';
import type { Site } from '@/types/asset-topology';
import type { AssetApiAsset, AssetApiRack } from '@/types/assets';
import { RoomItem } from './RoomItem';
import type { TreeSelectionMode } from './types';

interface SiteItemProps {
  site: Site;
  maxLevel: 'rack' | 'node';
  selectionMode: TreeSelectionMode;
  query: string;
  racksByRoom: Map<string, AssetApiRack[]>;
  matchedNodeRackIds: Set<string>;
  matchedNodesByRack: Map<string, AssetApiAsset[]>;
  openNodes: Record<string, boolean>;
  onToggle: (_key: string, _currentlyOpen: boolean) => void;
  enableTopologyActions: boolean;
}

const ACTION_BTN =
  'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:size-9';

export function SiteItem({
  site,
  maxLevel,
  selectionMode,
  query,
  racksByRoom,
  matchedNodeRackIds,
  matchedNodesByRack,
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
        return (racksByRoom.get(room.id) ?? []).some(
          (rack) =>
            rack.name.toLowerCase().includes(query) ||
            matchedNodeRackIds.has(rack.id)
        );
      }),
    [rooms, siteMatches, query, racksByRoom, matchedNodeRackIds]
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
    selectionMode === 'topology' &&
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
    if (selectionMode === 'monitoring') {
      onToggle(site.id, siteOpen);
      return;
    }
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
      <div className="group/site flex w-full min-w-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => onToggle(site.id, siteOpen)}
          aria-expanded={siteOpen}
          aria-label={`${siteOpen ? 'Collapse' : 'Expand'} ${site.name}`}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {siteOpen ? (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleSiteClick}
          className={`flex min-h-8 flex-1 min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isActive
              ? 'border-primary/30 bg-primary/10 font-semibold text-foreground'
              : 'border-transparent text-foreground hover:bg-surface-2'
          }`}
        >
          <MapPin
            className="size-3.5 shrink-0 text-entity-site"
            aria-hidden="true"
          />
          <span className="flex-1 truncate font-medium">{site.name}</span>
        </button>

        {enableTopologyActions && (
          <div className="ml-0.5 flex shrink-0 items-center opacity-0 transition-opacity duration-150 group-hover/site:opacity-100 group-focus-within/site:opacity-100 [@media(hover:none)]:opacity-100">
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
              <Plus className="size-3.5" aria-hidden="true" />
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
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {siteOpen && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2.5">
          {roomsQuery.isLoading && (
            <div className="h-7 rounded-md bg-surface-2 animate-pulse" />
          )}
          {roomsQuery.isSuccess && visibleRooms.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">
              No rooms yet
            </p>
          )}
          {visibleRooms.map((room) => (
            <RoomItem
              key={room.id}
              room={room}
              siteId={site.id}
              maxLevel={maxLevel}
              selectionMode={selectionMode}
              racks={racksByRoom.get(room.id) ?? []}
              query={query}
              parentMatches={siteMatches}
              matchedNodeRackIds={matchedNodeRackIds}
              matchedNodesByRack={matchedNodesByRack}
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
