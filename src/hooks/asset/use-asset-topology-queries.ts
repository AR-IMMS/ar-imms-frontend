import { useQueries, useQuery } from '@tanstack/react-query';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import { queryKeys } from '@/lib/react-query/query-keys';
import type { Room, RoomStatus, Site } from '@/types/asset-topology';

const DEFAULT_STALE_TIME = 30_000;

export function useDefaultDataCenterQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.assetTopology.defaultDataCenter(),
    queryFn: () => assetTopologyService.getDefaultDataCenter(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useSitesQuery(
  dataCenterId: string,
  search?: string,
  enabled = true
) {
  const normalizedDataCenterId = dataCenterId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.sites(normalizedDataCenterId, search),
    queryFn: () =>
      assetTopologyService.listSites(normalizedDataCenterId, search),
    enabled: Boolean(enabled && normalizedDataCenterId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useSiteQuery(siteId: string, enabled = true) {
  const normalizedSiteId = siteId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.site(normalizedSiteId),
    queryFn: () => assetTopologyService.getSite(normalizedSiteId),
    enabled: Boolean(enabled && normalizedSiteId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRoomsQuery(
  siteId: string,
  search?: string,
  enabled = true,
  status?: RoomStatus
) {
  const normalizedSiteId = siteId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.rooms(normalizedSiteId, search, status),
    queryFn: () =>
      assetTopologyService.listRooms(normalizedSiteId, search, status),
    enabled: Boolean(enabled && normalizedSiteId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export interface RetiredRoomWithSite extends Room {
  siteName: string;
}

export function useAllRetiredRoomsQuery(
  sites: Site[],
  enabled = true,
  search?: string,
  options?: { suppressErrorToast?: boolean }
) {
  const normalizedSearch = search?.trim() || undefined;
  const queries = useQueries({
    queries: sites.map((site) => ({
      queryKey: queryKeys.assetTopology.rooms(
        site.id,
        normalizedSearch,
        'RETIRED'
      ),
      queryFn: () =>
        assetTopologyService.listRooms(site.id, normalizedSearch, 'RETIRED'),
      enabled: Boolean(enabled && site.id),
      staleTime: DEFAULT_STALE_TIME,
      ...(options?.suppressErrorToast
        ? { meta: { suppressErrorToast: true } }
        : {}),
    })),
  });

  const rooms: RetiredRoomWithSite[] = [];
  queries.forEach((query, index) => {
    const siteName = sites[index]?.name ?? 'Site';
    for (const room of query.data?.data ?? []) {
      rooms.push({ ...room, siteName });
    }
  });

  return {
    rooms,
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.some((query) => query.isError),
    refetch: () => {
      for (const query of queries) {
        void query.refetch();
      }
    },
  };
}

export function useRoomQuery(roomId: string, enabled = true) {
  const normalizedRoomId = roomId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.room(normalizedRoomId),
    queryFn: () => assetTopologyService.getRoom(normalizedRoomId),
    enabled: Boolean(enabled && normalizedRoomId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRoomMapQuery(roomId: string, enabled = true) {
  const normalizedRoomId = roomId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.roomMap(normalizedRoomId),
    queryFn: () => assetTopologyService.getRoomMap(normalizedRoomId),
    enabled: Boolean(enabled && normalizedRoomId),
    staleTime: DEFAULT_STALE_TIME,
  });
}
