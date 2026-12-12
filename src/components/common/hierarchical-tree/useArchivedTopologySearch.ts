'use client';

import { useCallback, useMemo } from 'react';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useRackListQuery } from '@/hooks/asset/use-asset-queries';
import {
  useAllRetiredRoomsQuery,
  type RetiredRoomWithSite,
} from '@/hooks/asset/use-asset-topology-queries';
import type { Site } from '@/types/asset-topology';
import type { AssetApiRack } from '@/types/assets';

interface UseArchivedTopologySearchOptions {
  debouncedQuery: string;
  enabled: boolean;
  sites: Site[];
  activeRacks: AssetApiRack[];
}

/**
 * Searches unplaced active racks, retired racks, and retired rooms
 * when `includeArchivedInSearch` is enabled in Asset Management.
 */
export function useArchivedTopologySearch({
  debouncedQuery,
  enabled,
  sites,
  activeRacks,
}: UseArchivedTopologySearchOptions) {
  const lowerQuery = debouncedQuery.trim().toLowerCase();
  const isActive = Boolean(enabled && lowerQuery.length > 0);

  const retiredRacksQuery = useRackListQuery(
    { status: 'RETIRED', search: debouncedQuery },
    isActive,
    { suppressErrorToast: true }
  );

  const retiredRoomsQuery = useAllRetiredRoomsQuery(
    sites,
    isActive,
    debouncedQuery,
    { suppressErrorToast: true }
  );

  const racks = useMemo(() => {
    if (!isActive) return [];

    const seen = new Set<string>();
    const results: AssetApiRack[] = [];

    for (const rack of activeRacks) {
      if (rack.status === 'RETIRED' || rack.current_location !== null) continue;
      if (!rack.name.toLowerCase().includes(lowerQuery)) continue;
      if (seen.has(rack.id)) continue;
      seen.add(rack.id);
      results.push(rack);
    }

    for (const rack of retiredRacksQuery.data?.data ?? []) {
      if (!rack.name.toLowerCase().includes(lowerQuery)) continue;
      if (seen.has(rack.id)) continue;
      seen.add(rack.id);
      results.push(rack);
    }

    return results;
  }, [isActive, activeRacks, lowerQuery, retiredRacksQuery.data]);

  const retiredRooms = useMemo(() => {
    if (!isActive) return [];
    return retiredRoomsQuery.rooms.filter((room) =>
      room.name.toLowerCase().includes(lowerQuery)
    );
  }, [isActive, retiredRoomsQuery.rooms, lowerQuery]);

  const selectArchivedRack = useCallback((rack: AssetApiRack) => {
    useAssetStore.setState({
      ...(rack.current_location === null
        ? { selectedSiteId: null, selectedRoomId: null }
        : {}),
      selectedRackId: rack.id,
      selectedAssetId: null,
      selectedNodeCode: null,
      activePanelType: 'rack',
    });
  }, []);

  const selectRetiredRoom = useCallback((room: RetiredRoomWithSite) => {
    useAssetStore.setState({
      selectedSiteId: room.site_id,
      selectedRoomId: room.id,
      selectedRackId: null,
      selectedAssetId: null,
      selectedNodeCode: null,
      activePanelType: 'room',
      isWalkwayEditMode: false,
      draftWalkwayCells: null,
    });
  }, []);

  const refetch = useCallback(() => {
    void retiredRacksQuery.refetch();
    retiredRoomsQuery.refetch();
  }, [retiredRacksQuery, retiredRoomsQuery]);

  return {
    racks,
    retiredRooms,
    totalCount: racks.length + retiredRooms.length,
    isLoading: retiredRacksQuery.isLoading || retiredRoomsQuery.isLoading,
    isError: retiredRacksQuery.isError || retiredRoomsQuery.isError,
    refetch,
    selectArchivedRack,
    selectRetiredRoom,
  };
}
