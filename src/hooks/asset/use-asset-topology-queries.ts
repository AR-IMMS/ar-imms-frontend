import { skipToken, useQuery } from '@tanstack/react-query';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import { queryKeys } from '@/lib/react-query/query-keys';

const DEFAULT_STALE_TIME = 30_000;

export function useDefaultDataCenterQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.assetTopology.defaultDataCenter(),
    queryFn: enabled
      ? () => assetTopologyService.getDefaultDataCenter()
      : skipToken,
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
    queryFn:
      enabled && normalizedDataCenterId
        ? () => assetTopologyService.listSites(normalizedDataCenterId, search)
        : skipToken,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useSiteQuery(siteId: string, enabled = true) {
  const normalizedSiteId = siteId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.site(normalizedSiteId),
    queryFn:
      enabled && normalizedSiteId
        ? () => assetTopologyService.getSite(normalizedSiteId)
        : skipToken,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRoomsQuery(siteId: string, search?: string, enabled = true) {
  const normalizedSiteId = siteId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.rooms(normalizedSiteId, search),
    queryFn:
      enabled && normalizedSiteId
        ? () => assetTopologyService.listRooms(normalizedSiteId, search)
        : skipToken,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRoomQuery(roomId: string, enabled = true) {
  const normalizedRoomId = roomId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.room(normalizedRoomId),
    queryFn:
      enabled && normalizedRoomId
        ? () => assetTopologyService.getRoom(normalizedRoomId)
        : skipToken,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRoomMapQuery(roomId: string, enabled = true) {
  const normalizedRoomId = roomId.trim();

  return useQuery({
    queryKey: queryKeys.assetTopology.roomMap(normalizedRoomId),
    queryFn:
      enabled && normalizedRoomId
        ? () => assetTopologyService.getRoomMap(normalizedRoomId)
        : skipToken,
    staleTime: DEFAULT_STALE_TIME,
  });
}
