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
import {
  normalizeAssetGraphSnapshot,
  normalizeBlastRadiusResult,
  normalizeGraphEdge,
} from './asset-graph-normalizer';

export {
  normalizeAssetGraphSnapshot,
  normalizeBlastRadiusResult,
  normalizeGraphEdge,
  normalizeGraphNode,
} from './asset-graph-normalizer';

const ASSET_GRAPH_SERVICE_NAME = 'asset' as const;

export const assetGraphService = {
  getSnapshot: (
    params: AssetGraphSnapshotParams = {}
  ): Promise<AssetGraphSnapshot> => {
    const qs = buildQueryString(params);
    return httpRequestSingle<unknown>(
      `${ASSET_GRAPH_ENDPOINTS.SNAPSHOT}${qs}`,
      { service: ASSET_GRAPH_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => normalizeAssetGraphSnapshot(data));
  },

  getBlastRadius: (assetRef: string, depth = 2): Promise<BlastRadiusResult> => {
    const qs = buildQueryString({ depth });
    return httpRequestSingle<unknown>(
      `${ASSET_GRAPH_ENDPOINTS.BLAST_RADIUS(assetRef)}${qs}`,
      { service: ASSET_GRAPH_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => normalizeBlastRadiusResult(data, depth));
  },

  createRelation: (
    payload: CreateAssetGraphRelationRequest,
    idempotencyKey?: string
  ): Promise<GraphEdge> =>
    httpRequestSingle<unknown>(ASSET_GRAPH_ENDPOINTS.RELATIONS, {
      service: ASSET_GRAPH_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => normalizeGraphEdge(data)),

  deleteRelation: (relationId: string): Promise<void> =>
    httpDeleteNoContent(ASSET_GRAPH_ENDPOINTS.RELATION_BY_ID(relationId), {
      service: ASSET_GRAPH_SERVICE_NAME,
    }),
};
