import { useEffect } from 'react';
import { useRoomMapQuery } from '@/hooks/asset/use-asset-topology-queries';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { assetTopologyService } from '@/services/asset-topology/asset-topology-service';
import type {
  AssetTopologySingleResponseWithHeaders,
  RoomMap,
} from '@/types/asset-topology';
import { extractRoomEtag } from '../lib/utils/etag';
import { useAssetStore } from './useAssetStore';

/**
 * Queries a Room map and keeps its latest strong ETag synchronized into
 * `useAssetStore.roomEtags` for subsequent layout mutations.
 */
export function useRoomMapWithEtag(roomId: string, enabled = true) {
  const normalizedRoomId = roomId.trim();
  const query = useRoomMapQuery(normalizedRoomId, enabled);
  const setRoomEtag = useAssetStore((state) => state.setRoomEtag);

  const etag = extractRoomEtag(
    query.data?.headers,
    query.data?.data.layout_revision
  );

  const queryKey = queryKeys.assetTopology.roomMap(normalizedRoomId);
  const queryState = normalizedRoomId
    ? queryClient.getQueryState(queryKey)
    : undefined;
  const isFreshFromQuery =
    normalizedRoomId.length > 0 &&
    Boolean(etag) &&
    !query.isFetching &&
    !queryState?.isInvalidated;

  useEffect(() => {
    if (isFreshFromQuery && etag) {
      setRoomEtag(normalizedRoomId, etag);
    }
  }, [isFreshFromQuery, normalizedRoomId, etag, setRoomEtag]);

  return {
    ...query,
    roomMap: query.data?.data ?? null,
    etag,
  };
}

/**
 * Resolves a Room's latest strong ETag from React Query cache, Zustand store,
 * or an on-demand `getRoomMap` fetch when the Room has not been loaded yet.
 */
export async function resolveRoomEtag(roomId: string): Promise<string> {
  const normalizedRoomId = roomId.trim();
  if (!normalizedRoomId) {
    throw new Error('Room ID is required to resolve ETag.');
  }

  const queryKey = queryKeys.assetTopology.roomMap(normalizedRoomId);
  const queryState = queryClient.getQueryState(queryKey);
  const cachedResponse =
    queryClient.getQueryData<AssetTopologySingleResponseWithHeaders<RoomMap>>(
      queryKey
    );

  const isCacheFresh =
    Boolean(cachedResponse) &&
    Boolean(queryState) &&
    !queryState?.isInvalidated &&
    queryState?.fetchStatus !== 'fetching';

  if (isCacheFresh) {
    const cachedEtag = extractRoomEtag(
      cachedResponse?.headers,
      cachedResponse?.data.layout_revision
    );
    if (cachedEtag) {
      useAssetStore.getState().setRoomEtag(normalizedRoomId, cachedEtag);
      return cachedEtag;
    }
  }

  const storedEtag = useAssetStore.getState().roomEtags[normalizedRoomId];
  if (storedEtag && !queryState?.isInvalidated) {
    return storedEtag;
  }

  const fetched = await queryClient.fetchQuery({
    queryKey,
    queryFn: () => assetTopologyService.getRoomMap(normalizedRoomId),
    staleTime: 0,
  });

  const fetchedEtag = extractRoomEtag(
    fetched.headers,
    fetched.data.layout_revision
  );
  if (!fetchedEtag) {
    throw new Error(
      `Could not determine layout ETag for room ${normalizedRoomId}.`
    );
  }

  useAssetStore.getState().setRoomEtag(normalizedRoomId, fetchedEtag);
  return fetchedEtag;
}
