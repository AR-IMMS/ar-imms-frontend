'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { assetService } from '@/services/asset/asset-service';
import type {
  AssetNameMap,
  AssetNameRecord,
} from '@/features/web-dashboard/incidents/lib/incident-asset-display';

const EMPTY_ASSET_NAME_MAP: AssetNameMap = {};

export function useIncidentAssetNames(enabled: boolean): AssetNameMap {
  const query = useQuery({
    queryKey: ['incidents', 'asset-name-lookup'],
    queryFn: () => assetService.listAssets({ page_size: 100 }),
    enabled,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  return useMemo(() => {
    const items = query.data?.data;
    if (!items || items.length === 0) {
      return EMPTY_ASSET_NAME_MAP;
    }
    const map: AssetNameMap = {};
    for (const asset of items) {
      const record: AssetNameRecord = {
        id: asset.id,
        name: asset.name,
        rackId: asset.current_placement?.rack_id ?? null,
        hostname: asset.hardware?.hostname ?? null,
      };
      map[asset.id] = record;
      map[asset.id.toLowerCase()] = record;
      map[`asset:${asset.id}`] = record;
      map[`asset:${asset.id.toLowerCase()}`] = record;
    }
    return map;
  }, [query.data]);
}
