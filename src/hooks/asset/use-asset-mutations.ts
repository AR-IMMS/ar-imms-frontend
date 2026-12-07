import { useMutation } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import {
  extractLayoutRevisionsMap,
  extractRoomEtag,
  invalidateRoomLayoutQueries,
  isLayoutConflictError,
  isNodeLifecyclePendingError,
} from '@/features/web-dashboard/asset-management/lib/utils/etag';
import type { ApiError } from '@/types/api';
import type {
  AssetApiCreateRackRequest,
  AssetApiLabelExportRequest,
  AssetApiMoveRackRequest,
  AssetApiPlacementRequest,
  AssetApiRegisterRequest,
  AssetApiUpdateRackRequest,
  AssetApiUpdateRequest,
  LabelFormat,
  AssignNodeToRackRequestDto,
  CreateMarkerRequestDto,
  CreateRackRequestDto,
  MarkerEntity,
  UpdateRackRequestDto,
} from '@/types/assets';

function unsupportedOperation(operation: string): Promise<never> {
  return Promise.reject({
    status: 501,
    code: 'UNSUPPORTED_CONTRACT_OPERATION',
    message: `${operation} is not available in the Asset & Topology API contract.`,
  } satisfies ApiError);
}

export function useRegisterAssetMutation() {
  return useMutation({
    mutationFn: (payload: AssetApiRegisterRequest) =>
      assetService.registerAsset(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all }),
  });
}

export function useUpdateAssetMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      payload,
    }: {
      assetId: string;
      payload: AssetApiUpdateRequest;
    }) => assetService.updateAsset(assetId, payload),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
    },
  });
}

export function useRetireAssetMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      idempotencyKey,
    }: {
      assetId: string;
      idempotencyKey?: string;
    }) => assetService.retireAsset(assetId, idempotencyKey),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
      });
    },
    onError: (error) => {
      if (isNodeLifecyclePendingError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
        });
      }
    },
  });
}

export function usePlaceAssetMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      payload,
    }: {
      assetId: string;
      payload: AssetApiPlacementRequest;
    }) => assetService.placeAsset(assetId, payload),
    onSuccess: (_, { assetId }) => invalidateAssetPlacement(assetId),
  });
}

export function useMoveAssetPlacementMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      payload,
    }: {
      assetId: string;
      payload: AssetApiPlacementRequest;
    }) => assetService.moveAsset(assetId, payload),
    onSuccess: (_, { assetId }) => invalidateAssetPlacement(assetId),
  });
}

export function useUnmapAssetMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      idempotencyKey,
    }: {
      assetId: string;
      idempotencyKey?: string;
    }) => assetService.unmapAsset(assetId, idempotencyKey),
    onSuccess: (_, { assetId }) => {
      invalidateAssetPlacement(assetId);
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
      });
    },
    onError: (error) => {
      if (isNodeLifecyclePendingError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
        });
      }
    },
  });
}

export function useRetryNodeLifecycleOperationMutation() {
  return useMutation({
    mutationFn: (operationId: string) =>
      assetService.retryNodeLifecycleOperation(operationId),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
      }),
  });
}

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
    onError: (error, { payload, sourceRoomId }) => {
      if (isLayoutConflictError(error)) {
        void invalidateRoomLayoutQueries([payload.room_id, sourceRoomId]);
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
      }
    },
  });
}

export function useAssignAssetQrMutation() {
  return useMutation({
    mutationFn: (assetId: string) => assetService.assignAssetQr(assetId),
    onSuccess: (_, assetId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.qrResolutions,
      });
    },
  });
}

export function useDeactivateAssetQrMutation() {
  return useMutation({
    mutationFn: (assetId: string) => assetService.deactivateAssetQr(assetId),
    onSuccess: (_, assetId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.qrResolutions,
      });
    },
  });
}

export function useAssignRackQrMutation() {
  return useMutation({
    mutationFn: (rackId: string) => assetService.assignRackQr(rackId),
    onSuccess: (_, rackId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.racks.detail(rackId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.qrResolutions,
      });
    },
  });
}

export function useDeactivateRackQrMutation() {
  return useMutation({
    mutationFn: (rackId: string) => assetService.deactivateRackQr(rackId),
    onSuccess: (_, rackId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.racks.detail(rackId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.qrResolutions,
      });
    },
  });
}

export function useExportAssetLabelsMutation() {
  return useMutation({
    mutationFn: ({
      format,
      payload,
    }: {
      format: LabelFormat;
      payload: AssetApiLabelExportRequest;
    }) => assetService.exportLabels(format, payload),
  });
}

function invalidateAssetPlacement(assetId: string) {
  queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
  queryClient.invalidateQueries({
    queryKey: queryKeys.asset.assets.detail(assetId),
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.asset.assets.placementHistory(assetId),
  });
  queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
}

// These mutation hooks remain for unchanged UI flows that have no matching contract operation.
export function useCreateRackMutation() {
  return useMutation({
    mutationFn: (_payload: CreateRackRequestDto) =>
      unsupportedOperation('Legacy Rack creation'),
  });
}

export function useUpdateRackMutation() {
  return useMutation({
    mutationFn: (_variables: {
      rackId: string;
      payload: UpdateRackRequestDto;
    }) => unsupportedOperation('Legacy Rack update'),
  });
}

export function useActivateRackMutation() {
  return useMutation({
    mutationFn: (_rackId: string) => unsupportedOperation('Rack activation'),
  });
}

export function useRetireRackMutation() {
  return useMutation({
    mutationFn: (_rackId: string) => unsupportedOperation('Rack retirement'),
  });
}

export function useRetireAndReplaceRackMutation() {
  return useMutation({
    mutationFn: (_variables: { rackId: string }) =>
      unsupportedOperation('Rack retirement and replacement'),
  });
}

export function useAssignNodeMutation() {
  return useMutation({
    mutationFn: (_variables: {
      nodeId: string;
      payload: AssignNodeToRackRequestDto;
    }) => unsupportedOperation('Legacy Node assignment'),
  });
}

export function useActivateNodeMutation() {
  return useMutation({
    mutationFn: (_nodeId: string) => unsupportedOperation('Node activation'),
  });
}

export function useRetireNodeMutation() {
  return useMutation({
    mutationFn: (_nodeId: string) => unsupportedOperation('Node retirement'),
  });
}

export function useRetireAndReplaceNodeMutation() {
  return useMutation({
    mutationFn: (_variables: { nodeId: string }) =>
      unsupportedOperation('Node retirement and replacement'),
  });
}

export function useCreateMarkerMutation() {
  return useMutation<MarkerEntity, Error, CreateMarkerRequestDto>({
    mutationFn: (_payload: CreateMarkerRequestDto) =>
      unsupportedOperation('Marker creation'),
  });
}
