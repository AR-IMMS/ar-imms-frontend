import { useMutation } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import {
  isConflictError,
  isNodeLifecyclePendingError,
} from '@/features/web-dashboard/asset-management/lib/utils/etag';
import type {
  AssetApiPlacementRequest,
  AssetApiRegisterRequest,
  AssetApiUpdateRequest,
} from '@/types/assets';

export * from './use-asset-rack-mutations';
export * from './use-asset-qr-mutations';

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
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      } else if (isNodeLifecyclePendingError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
        });
      }
    },
  });
}

export function useUnretireAssetMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      idempotencyKey,
    }: {
      assetId: string;
      idempotencyKey?: string;
    }) => assetService.unretireAsset(assetId, idempotencyKey),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.nodeLifecycleOperationsAll,
      });
    },
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      } else if (isNodeLifecyclePendingError(error)) {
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
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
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
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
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
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      } else if (isNodeLifecyclePendingError(error)) {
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
