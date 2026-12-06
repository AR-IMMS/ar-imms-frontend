import { useMutation } from '@tanstack/react-query';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import type {
  CreateRoomRequest,
  CreateSiteRequest,
  UpdateRoomRequest,
  UpdateSiteRequest,
} from '@/types/asset-topology';

export function useCreateSiteMutation() {
  return useMutation({
    mutationFn: ({
      dataCenterId,
      payload,
    }: {
      dataCenterId: string;
      payload: CreateSiteRequest;
    }) => assetTopologyService.createSite(dataCenterId, payload),
    onSuccess: (_, { dataCenterId }) =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.siteLists(dataCenterId),
      }),
  });
}

export function useUpdateSiteMutation() {
  return useMutation({
    mutationFn: ({
      siteId,
      payload,
    }: {
      siteId: string;
      payload: UpdateSiteRequest;
    }) => assetTopologyService.updateSite(siteId, payload),
    onSuccess: (_, { siteId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.site(siteId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      });
    },
  });
}

export function useCreateRoomMutation() {
  return useMutation({
    mutationFn: ({
      siteId,
      payload,
    }: {
      siteId: string;
      payload: CreateRoomRequest;
    }) => assetTopologyService.createRoom(siteId, payload),
    onSuccess: (_, { siteId }) =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.roomLists(siteId),
      }),
  });
}

export function useUpdateRoomMutation() {
  return useMutation({
    mutationFn: ({
      roomId,
      payload,
      etag,
    }: {
      roomId: string;
      payload: UpdateRoomRequest;
      etag?: string;
    }) => assetTopologyService.updateRoom(roomId, payload, etag),
    onSuccess: (_, { roomId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.room(roomId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.roomMap(roomId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      });
    },
  });
}

export function useRetireRoomMutation() {
  return useMutation({
    mutationFn: (roomId: string) => assetTopologyService.retireRoom(roomId),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      }),
  });
}
