import { useMutation } from '@tanstack/react-query';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import {
  extractRoomEtag,
  invalidateRoomLayoutQueries,
  isLayoutConflictError,
} from '@/features/web-dashboard/asset-management/lib/utils/etag';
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
    onSuccess: (result, { roomId }) => {
      const nextEtag = extractRoomEtag(
        result.headers,
        result.data.layout_revision
      );
      if (nextEtag) {
        useAssetStore.getState().setRoomEtag(roomId, nextEtag);
      }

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
    onError: (error, { roomId }) => {
      if (isLayoutConflictError(error)) {
        void invalidateRoomLayoutQueries([roomId]);
      }
    },
  });
}

export function invalidateActiveTopologyQueries() {
  return queryClient.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === queryKeys.assetTopology.all[0] &&
      query.queryKey[4] !== 'RETIRED',
  });
}

async function syncRoomLifecycleQueries(roomId: string): Promise<void> {
  useAssetStore.getState().clearRoomEtag(roomId);
  await queryClient.invalidateQueries({
    queryKey: queryKeys.assetTopology.room(roomId),
    refetchType: 'all',
  });
  await queryClient.invalidateQueries({
    queryKey: queryKeys.assetTopology.all,
    refetchType: 'none',
  });
  void queryClient.refetchQueries({
    predicate: (query) =>
      query.queryKey[0] === queryKeys.assetTopology.all[0] &&
      query.queryKey[4] !== 'RETIRED',
    type: 'active',
  });
}

export function useRetireRoomMutation() {
  return useMutation({
    mutationFn: (roomId: string) => assetTopologyService.retireRoom(roomId),
    onSuccess: (_, roomId) => syncRoomLifecycleQueries(roomId),
  });
}

export function useUnretireRoomMutation() {
  return useMutation({
    mutationFn: (roomId: string) => assetTopologyService.unretireRoom(roomId),
    onSuccess: (_, roomId) => syncRoomLifecycleQueries(roomId),
  });
}

export function usePurgeSiteMutation() {
  return useMutation({
    mutationFn: (siteId: string) => assetTopologyService.purgeSite(siteId),
    onSuccess: (_, siteId) => {
      const store = useAssetStore.getState();
      if (store.selectedSiteId === siteId) {
        store.resetSelection();
      }

      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === queryKeys.assetTopology.all[0] &&
          query.queryKey[1] === 'sites',
      });

      window.setTimeout(() => {
        queryClient.removeQueries({
          queryKey: queryKeys.assetTopology.site(siteId),
        });
        queryClient.removeQueries({
          queryKey: queryKeys.assetTopology.roomLists(siteId),
        });
      }, 0);
    },
  });
}

export function usePurgeRoomMutation() {
  return useMutation({
    mutationFn: ({ roomId }: { roomId: string; siteId?: string | null }) =>
      assetTopologyService.purgeRoom(roomId),
    onSuccess: (_, { roomId, siteId }) => {
      const store = useAssetStore.getState();
      store.clearRoomEtag(roomId);

      if (store.selectedRoomId === roomId) {
        if (siteId) {
          store.setSelectedSiteId(siteId);
        } else {
          store.resetSelection();
        }
      }

      if (siteId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.roomLists(siteId),
        });
      } else {
        void queryClient.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === queryKeys.assetTopology.all[0] &&
            query.queryKey[1] === 'rooms' &&
            query.queryKey[4] !== 'RETIRED',
        });
      }

      window.setTimeout(() => {
        queryClient.removeQueries({
          queryKey: queryKeys.assetTopology.room(roomId),
        });
      }, 0);
    },
  });
}
