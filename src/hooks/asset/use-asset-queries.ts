import {
  keepPreviousData,
  skipToken,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import { queryKeys } from '@/lib/react-query/query-keys';
import type {
  AssetApiCursorListResponse,
  AssetApiListParams,
  AssetApiModelListParams,
  AssetApiNodeLifecycleOperation,
  AssetApiNodeLifecycleOpsParams,
  AssetApiRackListParams,
  AssetSummary,
  NodeContextResult,
  PendingAssignmentNodeView,
  RackTopologyResult,
} from '@/types/assets';

const DEFAULT_STALE_TIME = 30_000;

export function useAssetModelListQuery(
  params: AssetApiModelListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.asset.models(params),
    queryFn: () => assetService.listAssetModels(params),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

export function useAssetListQuery(
  params: AssetApiListParams = {},
  enabled = true,
  options?: { suppressErrorToast?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.asset.assets.list(params),
    queryFn: () => assetService.listAssets(params),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: keepPreviousData,
    ...(options?.suppressErrorToast
      ? { meta: { suppressErrorToast: true } }
      : {}),
  });
}

export function useInfiniteAssetListQuery(
  params: Omit<AssetApiListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.asset.assets.list(params), 'infinite'] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      assetService.listAssets({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useAssetQuery(assetId: string, enabled = true) {
  const normalizedAssetId = assetId.trim();

  return useQuery({
    queryKey: queryKeys.asset.assets.detail(normalizedAssetId),
    queryFn: () => assetService.getAsset(normalizedAssetId),
    enabled: Boolean(enabled && normalizedAssetId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useAssetPlacementHistoryQuery(assetId: string, enabled = true) {
  const normalizedAssetId = assetId.trim();

  return useQuery({
    queryKey: queryKeys.asset.assets.placementHistory(normalizedAssetId),
    queryFn: () => assetService.getAssetPlacementHistory(normalizedAssetId),
    enabled: Boolean(enabled && normalizedAssetId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function selectActivePendingNodeOps(
  items: readonly AssetApiNodeLifecycleOperation[] | undefined
): AssetApiNodeLifecycleOperation[] {
  if (!items || items.length === 0) return [];
  return items.filter((op) => op.stage !== 'COMPLETE');
}

export interface NodeLifecycleOpsQueryOptions {
  refetchInterval?:
    | number
    | false
    | ((
        _data:
          AssetApiCursorListResponse<AssetApiNodeLifecycleOperation> | undefined
      ) => number | false);
  refetchOnMount?: boolean | 'always';
}

export function useNodeLifecycleOperationsQuery(
  params: AssetApiNodeLifecycleOpsParams = {},
  enabled = true,
  options?: NodeLifecycleOpsQueryOptions
) {
  const interval = options?.refetchInterval;

  return useQuery({
    queryKey: queryKeys.asset.nodeLifecycleOperations(params),
    queryFn: () => assetService.listNodeLifecycleOperations(params),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    refetchOnMount: options?.refetchOnMount,
    refetchInterval:
      typeof interval === 'function'
        ? (query) => interval(query.state.data)
        : interval,
    meta: { suppressErrorToast: true },
  });
}

export function useRackListQuery(
  params: AssetApiRackListParams = {},
  enabled = true,
  options?: { suppressErrorToast?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.asset.racks.list(params),
    queryFn: () => assetService.listRacks(params),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: keepPreviousData,
    ...(options?.suppressErrorToast
      ? { meta: { suppressErrorToast: true } }
      : {}),
  });
}

export function useRackQuery(rackId: string, enabled = true) {
  const normalizedRackId = rackId.trim();

  return useQuery({
    queryKey: queryKeys.asset.racks.detail(normalizedRackId),
    queryFn: () => assetService.getRack(normalizedRackId),
    enabled: Boolean(enabled && normalizedRackId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useRackLocationHistoryQuery(rackId: string, enabled = true) {
  const normalizedRackId = rackId.trim();

  return useQuery({
    queryKey: queryKeys.asset.racks.locationHistory(normalizedRackId),
    queryFn: () => assetService.getRackLocationHistory(normalizedRackId),
    enabled: Boolean(enabled && normalizedRackId),
    staleTime: DEFAULT_STALE_TIME,
  });
}

export function useQrResolutionQuery(value: string, enabled = true) {
  const normalizedValue = value.trim();

  return useQuery({
    queryKey: queryKeys.asset.qrResolution(normalizedValue),
    queryFn: () => assetService.resolveQr(normalizedValue),
    enabled: Boolean(enabled && normalizedValue),
    staleTime: DEFAULT_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

export function useAssetQrQuery(assetId: string, enabled = true) {
  const normalizedAssetId = assetId.trim();

  return useQuery({
    queryKey: queryKeys.asset.assets.qr(normalizedAssetId),
    queryFn: () => assetService.getAssetQr(normalizedAssetId),
    enabled: Boolean(enabled && normalizedAssetId),
    staleTime: DEFAULT_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

export function useRackQrQuery(rackId: string, enabled = true) {
  const normalizedRackId = rackId.trim();

  return useQuery({
    queryKey: queryKeys.asset.racks.qr(normalizedRackId),
    queryFn: () => assetService.getRackQr(normalizedRackId),
    enabled: Boolean(enabled && normalizedRackId),
    staleTime: DEFAULT_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

// These UI hooks stay exported, but their former endpoints are not in the new contract.
export function useTopologyTreeQuery(_enabled = true) {
  return useQuery<RackTopologyResult[]>({
    queryKey: queryKeys.asset.topologyTree(),
    queryFn: skipToken,
  });
}

export function useRackTopologyQuery<TData = RackTopologyResult>(
  rackId: string,
  _enabled = true,
  options?: {
    select?: (_data: RackTopologyResult) => TData;
  }
) {
  return useQuery<RackTopologyResult, Error, TData>({
    queryKey: queryKeys.asset.rackTopology(rackId.trim()),
    queryFn: skipToken,
    select: options?.select,
  });
}

export function useAssetSummaryQuery(code: string, _enabled = true) {
  return useQuery<AssetSummary>({
    queryKey: queryKeys.asset.assetByCode(code.trim()),
    queryFn: skipToken,
  });
}

export function useNodeContextQuery(nodeId: string, _enabled = true) {
  return useQuery<NodeContextResult>({
    queryKey: queryKeys.asset.nodeContext(nodeId.trim()),
    queryFn: skipToken,
  });
}

export function useAssetSearchQuery(
  params?: { q?: string; type?: string },
  _enabled = true
) {
  return useQuery<AssetSummary[]>({
    queryKey: queryKeys.asset.search(params),
    queryFn: skipToken,
    placeholderData: keepPreviousData,
  });
}

export function usePendingAssignmentNodesQuery(_enabled = true) {
  return useQuery<PendingAssignmentNodeView[]>({
    queryKey: queryKeys.asset.pendingAssignmentNodes(),
    queryFn: skipToken,
  });
}
