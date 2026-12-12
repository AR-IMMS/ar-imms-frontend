'use client';

import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useAssetListQuery } from '@/hooks/asset/use-asset-queries';
import { queryKeys } from '@/lib/react-query/query-keys';
import { assetService } from '@/services/asset/asset-service';
import type { MappedNodeInfo } from '../components/inventory/fleet-inventory-table';
import { FLEET_DEFAULT_STALE_TIME_MS } from '../lib/fleet-constants';
import { FLEET_ASSET_NODES_PAGE_SIZE } from '../lib/fleet-ui-constants';

const MAX_ON_DEMAND_NODE_LOOKUPS = 50;

/**
 * Resolves Node UUID -> `{ name, rackId }` using page 1 of NODE assets (100)
 * plus on-demand `getAsset` calls for any nodes on the current Fleet page beyond 100.
 */
export function useFleetNodeLookup(
  visibleNodeIds: readonly string[],
  enabled = true
): Map<string, MappedNodeInfo> {
  const nodesQuery = useAssetListQuery(
    { asset_type: 'NODE', page_size: FLEET_ASSET_NODES_PAGE_SIZE },
    enabled
  );

  const pageIds = useMemo(
    () => new Set((nodesQuery.data?.data ?? []).map((node) => node.id)),
    [nodesQuery.data?.data]
  );

  const missingIds = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const rawId of visibleNodeIds) {
      const id = rawId.trim();
      if (!id || pageIds.has(id) || seen.has(id)) {
        continue;
      }
      seen.add(id);
      list.push(id);
      if (list.length >= MAX_ON_DEMAND_NODE_LOOKUPS) {
        break;
      }
    }
    return list;
  }, [pageIds, visibleNodeIds]);

  const detailQueries = useQueries({
    queries: missingIds.map((nodeId) => ({
      queryKey: queryKeys.asset.assets.detail(nodeId),
      queryFn: () => assetService.getAsset(nodeId),
      enabled,
      staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    })),
  });

  return useMemo(() => {
    const map = new Map<string, MappedNodeInfo>();
    for (const node of nodesQuery.data?.data ?? []) {
      map.set(node.id, {
        name: node.name,
        rackId: node.current_placement?.rack_id ?? null,
      });
    }
    for (const query of detailQueries) {
      const asset = query.data?.data;
      if (asset) {
        map.set(asset.id, {
          name: asset.name,
          rackId: asset.current_placement?.rack_id ?? null,
        });
      }
    }
    return map;
  }, [detailQueries, nodesQuery.data?.data]);
}
