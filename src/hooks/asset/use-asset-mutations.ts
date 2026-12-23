import { useMutation } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { isConflictError } from '@/features/web-dashboard/asset-management/lib/utils/etag';
import type {
  AssetApiMaintenanceStateRequest,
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
    mutationFn: ({ assetId }: { assetId: string }) =>
      assetService.retireAsset(assetId),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      invalidateFleetBindings();
    },
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
  });
}

export function useUnretireAssetMutation() {
  return useMutation({
    mutationFn: ({ assetId }: { assetId: string }) =>
      assetService.unretireAsset(assetId),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
    },
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
  });
}

export function useUpdateAssetMaintenanceStateMutation() {
  return useMutation({
    mutationFn: ({
      assetId,
      payload,
    }: {
      assetId: string;
      payload: AssetApiMaintenanceStateRequest;
    }) => assetService.updateAssetMaintenanceState(assetId, payload),
    onSuccess: (_, { assetId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.asset.racks.all });
    },
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.asset.assets.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.asset.assets.detail(assetId),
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
    mutationFn: ({ assetId }: { assetId: string }) =>
      assetService.unmapAsset(assetId),
    onSuccess: (_, { assetId }) => {
      invalidateAssetPlacement(assetId);
    },
    onError: (error, { assetId }) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
  });
}

export function usePurgeAssetMutation() {
  return useMutation({
    mutationFn: (assetId: string) => assetService.purgeAsset(assetId),
    onSuccess: (_, assetId) => {
      const store = useAssetStore.getState();
      store.removeQrMapping('asset', assetId);

      if (
        store.selectedAssetId === assetId ||
        store.selectedNodeCode === assetId
      ) {
        store.setSelectedAssetId(null);
        store.setSelectedNodeCode(null);
        if (store.activePanelType === 'node') {
          store.setActivePanelType(null);
        }
      }

      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === queryKeys.asset.all[0] &&
          query.queryKey[1] === 'assets' &&
          query.queryKey[2] === 'list',
      });
      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === queryKeys.asset.all[0] &&
          query.queryKey[1] === 'racks' &&
          query.queryKey[2] === 'list',
      });
      invalidateFleetBindings();

      window.setTimeout(() => {
        queryClient.removeQueries({
          queryKey: queryKeys.asset.assets.detail(assetId),
        });
        queryClient.removeQueries({
          queryKey: queryKeys.asset.assets.qr(assetId),
        });
        queryClient.removeQueries({
          queryKey: queryKeys.asset.assets.placementHistory(assetId),
        });
      }, 0);
    },
    onError: (error, assetId) => {
      if (isConflictError(error)) {
        invalidateAssetPlacement(assetId);
      }
    },
  });
}

function invalidateFleetBindings() {
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetInventory.agents.all,
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetInventory.agents.summary,
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetInventory.assetAssociations.all,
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
