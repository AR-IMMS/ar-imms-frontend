'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { queryKeys } from '@/lib/react-query/query-keys';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import type { Room, RoomListResponse } from '@/types/asset-topology';
import type {
  AssetApiAsset,
  AssetApiRack,
  AssetApiSingleResponseWithHeaders,
} from '@/types/assets';
import type { TreeNodeSearchScope, TreeSelectionMode } from './types';

interface UseTopologyNodeSearchOptions {
  search: string;
  enableNodeSearch: boolean;
  nodeSearchScope: TreeNodeSearchScope;
  selectionMode: TreeSelectionMode;
  racksById: Map<string, AssetApiRack>;
}

/**
 * Debounced BE Node search (`GET /api/v1/asset-topology/assets?search=...`)
 * plus selection/navigation helpers for both Asset Management and Monitoring.
 */
export function useTopologyNodeSearch({
  search,
  enableNodeSearch,
  nodeSearchScope,
  selectionMode,
  racksById,
}: UseTopologyNodeSearchOptions) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const trimmed = search.trim();
    if (!enableNodeSearch || !trimmed) {
      const id = window.setTimeout(() => setDebouncedQuery(''), 0);
      return () => window.clearTimeout(id);
    }

    const timer = window.setTimeout(() => setDebouncedQuery(trimmed), 250);
    return () => window.clearTimeout(timer);
  }, [search, enableNodeSearch]);

  const isSearching = Boolean(enableNodeSearch && debouncedQuery.length > 0);

  const searchQuery = useAssetListQuery(
    {
      search: debouncedQuery,
      page_size: 50,
      ...(nodeSearchScope === 'placed' ? { is_placed: true } : {}),
    },
    isSearching,
    { suppressErrorToast: true }
  );

  const nodes = useMemo(
    () => (isSearching ? (searchQuery.data?.data ?? []) : []),
    [isSearching, searchQuery.data]
  );

  const hasMore = Boolean(
    isSearching && searchQuery.data?.pagination.next_cursor
  );

  const { matchedNodeRackIds, matchedNodesByRack } = useMemo(() => {
    const rackIds = new Set<string>();
    const byRack = new Map<string, AssetApiAsset[]>();
    for (const node of nodes) {
      const rackId = node.current_placement?.rack_id;
      if (!rackId) continue;
      rackIds.add(rackId);
      const bucket = byRack.get(rackId);
      if (bucket) bucket.push(node);
      else byRack.set(rackId, [node]);
    }
    return { matchedNodeRackIds: rackIds, matchedNodesByRack: byRack };
  }, [nodes]);

  const resolveSiteIdForRoom = useCallback(
    async (roomId: string): Promise<string | null> => {
      const cachedRoom = queryClient.getQueryData<
        AssetApiSingleResponseWithHeaders<Room>
      >(queryKeys.assetTopology.room(roomId));
      if (cachedRoom?.data.site_id) {
        return cachedRoom.data.site_id;
      }

      const roomLists = queryClient.getQueriesData<RoomListResponse>({
        queryKey: ['asset-topology', 'rooms'],
      });
      for (const [, list] of roomLists) {
        const match = list?.data.find((room) => room.id === roomId);
        if (match?.site_id) {
          return match.site_id;
        }
      }

      try {
        const fetched = await assetTopologyService.getRoom(roomId);
        queryClient.setQueryData(queryKeys.assetTopology.room(roomId), fetched);
        return fetched.data.site_id;
      } catch {
        return null;
      }
    },
    [queryClient]
  );

  const selectSearchedNode = useCallback(
    async (asset: AssetApiAsset) => {
      const rackId = asset.current_placement?.rack_id ?? null;
      const placedRack = rackId ? racksById.get(rackId) : undefined;
      const roomId = placedRack?.current_location?.room_id ?? null;

      if (selectionMode === 'monitoring') {
        if (!rackId) return;
        const siteId = roomId ? await resolveSiteIdForRoom(roomId) : null;
        useAssetStore.setState({
          ...(siteId ? { selectedSiteId: siteId } : {}),
          ...(roomId ? { selectedRoomId: roomId } : {}),
          selectedRackId: rackId,
          selectedAssetId: asset.id,
          selectedNodeCode: asset.id,
        });
        router.push(`/monitoring/${rackId}/${asset.id}`);
        return;
      }

      if (roomId && rackId) {
        const siteId = await resolveSiteIdForRoom(roomId);
        useAssetStore.setState({
          ...(siteId ? { selectedSiteId: siteId } : {}),
          selectedRoomId: roomId,
          selectedRackId: rackId,
          selectedAssetId: asset.id,
          selectedNodeCode: asset.id,
          activePanelType: 'node',
          isUnmappedDrawerOpen: false,
          isWalkwayEditMode: false,
          draftWalkwayCells: null,
        });
        return;
      }

      useAssetStore.setState({
        selectedRackId: rackId,
        selectedAssetId: asset.id,
        selectedNodeCode: asset.id,
        activePanelType: 'node',
      });
    },
    [racksById, resolveSiteIdForRoom, router, selectionMode]
  );

  return {
    debouncedQuery,
    isSearching,
    nodes,
    hasMore,
    matchedNodeRackIds,
    matchedNodesByRack,
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    refetch: searchQuery.refetch,
    selectSearchedNode,
  };
}
