import {
  httpDeleteNoContent,
  httpRequestSingle,
} from '@/lib/http/http-methods';
import { ASSET_GRAPH_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  AssetGraphSnapshot,
  AssetGraphSnapshotParams,
  BlastRadiusResult,
  CreateAssetGraphRelationRequest,
  GraphEdge,
} from '@/types/asset-graph';

const ASSET_GRAPH_SERVICE_NAME = 'asset' as const;

export const assetGraphService = {
  getSnapshot: (
    params: AssetGraphSnapshotParams = {}
  ): Promise<AssetGraphSnapshot> => {
    const qs = buildQueryString(params);
    return httpRequestSingle<AssetGraphSnapshot>(
      `${ASSET_GRAPH_ENDPOINTS.SNAPSHOT}${qs}`,
      { service: ASSET_GRAPH_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => data);
  },

  getBlastRadius: (
    assetRef: string,
    depth = 2
  ): Promise<BlastRadiusResult> => {
    const qs = buildQueryString({ depth });
    return httpRequestSingle<BlastRadiusResult>(
      `${ASSET_GRAPH_ENDPOINTS.BLAST_RADIUS(assetRef)}${qs}`,
      { service: ASSET_GRAPH_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => data);
  },

  createRelation: (
    payload: CreateAssetGraphRelationRequest,
    idempotencyKey?: string
  ): Promise<GraphEdge> =>
    httpRequestSingle<GraphEdge>(ASSET_GRAPH_ENDPOINTS.RELATIONS, {
      service: ASSET_GRAPH_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  deleteRelation: (relationId: string): Promise<void> =>
    httpDeleteNoContent(ASSET_GRAPH_ENDPOINTS.RELATION_BY_ID(relationId), {
      service: ASSET_GRAPH_SERVICE_NAME,
    }),
};
