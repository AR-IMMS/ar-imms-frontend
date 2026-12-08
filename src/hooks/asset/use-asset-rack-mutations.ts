import { useMutation } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import {
  extractLayoutRevisionsMap,
  extractRoomEtag,
  extractSourceRoomEtag,
  invalidateRoomLayoutQueries,
  isConflictError,
  isLayoutConflictError,
} from '@/features/web-dashboard/asset-management/lib/utils/etag';
import type {
  AssetApiCreateRackRequest,
  AssetApiMoveRackRequest,
  AssetApiUpdateRackRequest,
} from '@/types/assets';

export function useCreateRackInRoomMutation() {
  return useMutation({
    mutationFn: ({
      roomId,
      etag,
      payload,
    }: {
      roomId: string;
      etag: string;
      payload: AssetApiCreateRackRequest;
    }) => assetService.createRackInRoom(roomId, etag, payload),
    onSuccess: (result, { roomId }) => {
      const revisionsMap = extractLayoutRevisionsMap(
        result.data.layout_revisions
      );
      if (Object.keys(revisionsMap).length > 0) {
        useAssetStore.getState().setRoomEtags(revisionsMap);
      } else {
        const fallbackEtag = extractRoomEtag(result.headers);
        if (fallbackEtag) {
          useAssetStore.getState().setRoomEtag(roomId, fallbackEtag);
        }
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.roomMap(roomId),
      });
    },
    onError: (error, { roomId }) => {
      if (isLayoutConflictError(error)) {
        void invalidateRoomLayoutQueries([roomId]);
      } else if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.all,
        });
      }
    },
  });
}

export function useUpdateRackApiMutation() {
  return useMutation({
    mutationFn: ({
      rackId,
      payload,
    }: {
      rackId: string;
      payload: AssetApiUpdateRackRequest;
    }) => assetService.updateRack(rackId, payload),
    onSuccess: (_, { rackId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.racks.detail(rackId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      });
    },
  });
}

export function useRetireRackApiMutation() {
  return useMutation({
    mutationFn: (rackId: string) => assetService.retireRack(rackId),
    onSuccess: (_, rackId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.racks.detail(rackId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.assetTopology.all });
    },
    onError: (error) => {
      if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.all,
        });
      }
    },
  });
}

export function useUnretireRackApiMutation() {
  return useMutation({
    mutationFn: (rackId: string) => assetService.unretireRack(rackId),
    onSuccess: (_, rackId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.racks.detail(rackId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.assetTopology.all });
    },
    onError: (error) => {
      if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.all,
        });
      }
    },
  });
}

export function useMoveRackMutation() {
  return useMutation({
    mutationFn: ({
      rackId,
      etag,
      sourceEtag,
      payload,
    }: {
      rackId: string;
      etag: string;
      sourceEtag?: string;
      sourceRoomId?: string;
      payload: AssetApiMoveRackRequest;
    }) => assetService.moveRack(rackId, etag, payload, sourceEtag),
    onSuccess: (result, { payload, sourceRoomId }) => {
      const revisionsMap = extractLayoutRevisionsMap(
        result.data.layout_revisions
      );
      if (Object.keys(revisionsMap).length > 0) {
        useAssetStore.getState().setRoomEtags(revisionsMap);
      } else {
        const destEtag = extractRoomEtag(result.headers);
        const fallbackMap: Record<string, string> = {};
        if (destEtag) fallbackMap[payload.room_id] = destEtag;
        const srcEtag = extractSourceRoomEtag(result.headers);
        if (srcEtag && sourceRoomId && sourceRoomId !== payload.room_id) {
          fallbackMap[sourceRoomId] = srcEtag;
        }
        if (Object.keys(fallbackMap).length > 0) {
          useAssetStore.getState().setRoomEtags(fallbackMap);
        }
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      });
    },
    onError: (error, { payload, sourceRoomId }) => {
      if (isLayoutConflictError(error)) {
        void invalidateRoomLayoutQueries([payload.room_id, sourceRoomId]);
      } else if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.all,
        });
      }
    },
  });
}

export function useUnplaceRackMutation() {
  return useMutation({
    mutationFn: ({
      rackId,
      etag,
    }: {
      rackId: string;
      etag?: string;
      roomId?: string;
    }) => assetService.unplaceRack(rackId, etag),
    onSuccess: (result) => {
      const revisionsMap = extractLayoutRevisionsMap(
        result.data.layout_revisions
      );
      if (Object.keys(revisionsMap).length > 0) {
        useAssetStore.getState().setRoomEtags(revisionsMap);
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.assetTopology.all,
      });
    },
    onError: (error, { roomId }) => {
      if (isLayoutConflictError(error) && roomId) {
        void invalidateRoomLayoutQueries([roomId]);
      } else if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.assetTopology.all,
        });
      }
    },
  });
}
