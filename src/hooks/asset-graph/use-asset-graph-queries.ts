import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/react-query/query-keys';
import { assetGraphService } from '@/services/asset-graph/asset-graph-service';
import type { AssetGraphSnapshotParams } from '@/types/asset-graph';

const DEFAULT_GRAPH_STALE_TIME = 20_000;

export function useAssetGraphSnapshotQuery(
  params: AssetGraphSnapshotParams = {},
  enabled = true,
  suppressErrorToast = false
) {
  return useQuery({
    queryKey: queryKeys.assetGraph.snapshot(params),
    queryFn: () => assetGraphService.getSnapshot(params),
    enabled,
    staleTime: DEFAULT_GRAPH_STALE_TIME,
    ...(suppressErrorToast ? { meta: { suppressErrorToast: true } } : {}),
  });
}

export function useAssetBlastRadiusQuery(
  assetRef?: string | null,
  depth = 2,
  enabled = true
) {
  const normalizedRef = assetRef?.trim() ?? '';

  return useQuery({
    queryKey: queryKeys.assetGraph.blastRadius(normalizedRef, depth),
    queryFn: () => assetGraphService.getBlastRadius(normalizedRef, depth),
    enabled: enabled && normalizedRef.length > 0,
    staleTime: DEFAULT_GRAPH_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}
