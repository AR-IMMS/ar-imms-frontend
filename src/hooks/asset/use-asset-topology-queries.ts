import { useQuery } from '@tanstack/react-query';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import { queryKeys } from '@/lib/react-query/query-keys';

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

export function useRoomsQuery(siteId: string, search?: string, enabled = true) {
  const normalizedSiteId = siteId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.rooms(normalizedSiteId, search),
    queryFn: () => assetTopologyService.listRooms(normalizedSiteId, search),
    enabled: Boolean(enabled && normalizedSiteId),
    staleTime: DEFAULT_STALE_TIME,
  });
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
