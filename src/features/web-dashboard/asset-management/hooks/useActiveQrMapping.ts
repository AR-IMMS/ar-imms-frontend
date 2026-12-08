'use client';

import { useEffect } from 'react';
import {
  useAssetQrQuery,
  useRackQrQuery,
} from '@/hooks/asset/use-asset-queries';
import type { AssetQrTargetType } from '@/types/assets';
import { useAssetStore } from './useAssetStore';
import { buildQrTargetKey } from '../lib/utils/qr-label';

/**
 * Loads the persisted active QR mapping for an Asset or Rack from the server
 * and keeps the Zustand `qrMappings` cache synchronized across reloads.
 */
export function useActiveQrMapping(
  apiTargetType: AssetQrTargetType,
  targetId: string
) {
  const targetKey = buildQrTargetKey(apiTargetType, targetId);
  const storeMapping = useAssetStore((s) => s.qrMappings[targetKey] ?? null);
  const setQrMapping = useAssetStore((s) => s.setQrMapping);
  const removeQrMapping = useAssetStore((s) => s.removeQrMapping);

  const assetQrQuery = useAssetQrQuery(targetId, apiTargetType === 'asset');
  const rackQrQuery = useRackQrQuery(targetId, apiTargetType === 'rack');
  const activeQuery = apiTargetType === 'rack' ? rackQrQuery : assetQrQuery;

  useEffect(() => {
    if (!activeQuery.isSuccess) return;
    if (activeQuery.data?.data) {
      setQrMapping(activeQuery.data.data);
    } else {
      removeQrMapping(apiTargetType, targetId);
    }
  }, [
    activeQuery.isSuccess,
    activeQuery.data,
    apiTargetType,
    targetId,
    setQrMapping,
    removeQrMapping,
  ]);

  const mapping = activeQuery.isSuccess
    ? (activeQuery.data?.data ?? null)
    : storeMapping;

  return {
    mapping,
    isLoading: activeQuery.isLoading,
  };
}
