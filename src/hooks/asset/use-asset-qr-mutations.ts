import { useMutation } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import type { ApiError } from '@/types/api';
import type {
  AssetApiLabelExportRequest,
  AssignNodeToRackRequestDto,
  CreateMarkerRequestDto,
  CreateRackRequestDto,
  LabelFormat,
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

export function useAssignAssetQrMutation() {
  return useMutation({
    mutationFn: (assetId: string) => assetService.assignAssetQr(assetId),
    onSuccess: (_, assetId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.detail(assetId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.qr(assetId),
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
        queryKey: queryKeys.asset.assets.qr(assetId),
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
        queryKey: queryKeys.asset.racks.qr(rackId),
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
        queryKey: queryKeys.asset.racks.qr(rackId),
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
