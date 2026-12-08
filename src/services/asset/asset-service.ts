import {
  httpDeleteNoContent,
  httpGetCursorListOptionalMeta,
  httpGetList,
  httpPostBlob,
  httpPostNoContent,
  httpRequestSingle,
  httpRequestSingleWithHeaders,
} from '@/lib/http/http-methods';
import {
  ASSET_ENDPOINTS,
  ASSET_TOPOLOGY_ENDPOINTS,
} from '@/lib/react-query/api-endpoint';
import { normalizeQrResolutionResponse } from '@/features/web-dashboard/asset-management/lib/utils/qr-resolution-normalizer';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  AssetApiAsset,
  AssetApiCursorListResponse,
  AssetApiLabelExportRequest,
  AssetApiListResponse,
  AssetApiListParams,
  AssetApiNodeLifecycleOperation,
  AssetApiNodeLifecycleOperations,
  AssetApiPlacement,
  AssetApiPlacementHistoryEntry,
  AssetApiPlacementRequest,
  AssetApiQrDeactivation,
  AssetApiQrMapping,
  AssetApiQrResolution,
  AssetApiReference,
  AssetApiRack,
  AssetApiRackLayoutMutation,
  AssetApiRackListParams,
  AssetApiRackLocationHistory,
  AssetApiRegisterRequest,
  AssetApiSingleResponse,
  AssetApiSingleResponseWithHeaders,
  AssetApiUpdateRackRequest,
  AssetApiUpdateRequest,
  AssetApiCreateRackRequest,
  AssetApiMoveRackRequest,
  LabelFormat,
} from '@/types/assets';

const ASSET_REQUEST_OPTIONS = { service: 'asset' } as const;

export const assetService = {
  listAssets: (
    params: AssetApiListParams = {}
  ): Promise<AssetApiCursorListResponse<AssetApiAsset>> =>
    httpGetCursorListOptionalMeta<AssetApiAsset>(
      `${ASSET_ENDPOINTS.ASSETS}${buildQueryString(params)}`,
      ASSET_REQUEST_OPTIONS
    ),

  registerAsset: (
    payload: AssetApiRegisterRequest
  ): Promise<AssetApiSingleResponse<AssetApiAsset>> =>
    httpRequestSingle<AssetApiAsset>(ASSET_ENDPOINTS.ASSETS, {
      ...ASSET_REQUEST_OPTIONS,
      method: 'POST',
      json: payload,
    }),

  getAsset: (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiReference>> =>
    httpRequestSingle<AssetApiReference>(ASSET_ENDPOINTS.ASSET_BY_ID(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'GET',
    }),

  updateAsset: (
    assetId: string,
    payload: AssetApiUpdateRequest
  ): Promise<AssetApiSingleResponse<AssetApiAsset>> =>
    httpRequestSingle<AssetApiAsset>(ASSET_ENDPOINTS.ASSET_BY_ID(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'PATCH',
      json: payload,
    }),

  retireAsset: (assetId: string, idempotencyKey?: string): Promise<void> =>
    httpPostNoContent(ASSET_ENDPOINTS.RETIRE_ASSET(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      idempotencyKey,
    }),

  unretireAsset: (assetId: string, idempotencyKey?: string): Promise<void> =>
    httpPostNoContent(ASSET_ENDPOINTS.UNRETIRE_ASSET(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      idempotencyKey,
    }),

  listNodeLifecycleOperations: (
    limit?: number
  ): Promise<AssetApiSingleResponse<AssetApiNodeLifecycleOperations>> =>
    httpRequestSingle<AssetApiNodeLifecycleOperations>(
      `${ASSET_ENDPOINTS.NODE_LIFECYCLE_OPERATIONS}${buildQueryString({ limit })}`,
      { ...ASSET_REQUEST_OPTIONS, method: 'GET' }
    ),

  retryNodeLifecycleOperation: (
    operationId: string
  ): Promise<AssetApiSingleResponse<AssetApiNodeLifecycleOperation>> =>
    httpRequestSingle<AssetApiNodeLifecycleOperation>(
      ASSET_ENDPOINTS.RETRY_NODE_LIFECYCLE_OPERATION(operationId),
      { ...ASSET_REQUEST_OPTIONS, method: 'POST' }
    ),

  placeAsset: (
    assetId: string,
    payload: AssetApiPlacementRequest
  ): Promise<AssetApiSingleResponse<AssetApiPlacement>> =>
    httpRequestSingle<AssetApiPlacement>(
      ASSET_ENDPOINTS.ASSET_PLACEMENT(assetId),
      { ...ASSET_REQUEST_OPTIONS, method: 'POST', json: payload }
    ),

  moveAsset: (
    assetId: string,
    payload: AssetApiPlacementRequest
  ): Promise<AssetApiSingleResponse<AssetApiPlacement>> =>
    httpRequestSingle<AssetApiPlacement>(
      ASSET_ENDPOINTS.ASSET_PLACEMENT(assetId),
      { ...ASSET_REQUEST_OPTIONS, method: 'PATCH', json: payload }
    ),

  unmapAsset: (assetId: string, idempotencyKey?: string): Promise<void> =>
    httpDeleteNoContent(ASSET_ENDPOINTS.ASSET_PLACEMENT(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      idempotencyKey,
    }),

  getAssetPlacementHistory: (
    assetId: string
  ): Promise<AssetApiListResponse<AssetApiPlacementHistoryEntry>> =>
    httpGetList<AssetApiPlacementHistoryEntry>(
      ASSET_ENDPOINTS.ASSET_PLACEMENT_HISTORY(assetId),
      ASSET_REQUEST_OPTIONS
    ),

  createRackInRoom: (
    roomId: string,
    etag: string,
    payload: AssetApiCreateRackRequest
  ): Promise<AssetApiSingleResponseWithHeaders<AssetApiRackLayoutMutation>> =>
    httpRequestSingleWithHeaders<AssetApiRackLayoutMutation>(
      ASSET_TOPOLOGY_ENDPOINTS.ROOM_RACKS(roomId),
      {
        ...ASSET_REQUEST_OPTIONS,
        method: 'POST',
        json: payload,
        headers: { 'If-Match': etag },
      }
    ),

  listRacks: (
    params: AssetApiRackListParams = {}
  ): Promise<AssetApiListResponse<AssetApiRack>> =>
    httpGetList<AssetApiRack>(
      `${ASSET_ENDPOINTS.RACKS}${buildQueryString(params)}`,
      ASSET_REQUEST_OPTIONS
    ),

  getRack: (rackId: string): Promise<AssetApiSingleResponse<AssetApiRack>> =>
    httpRequestSingle<AssetApiRack>(ASSET_ENDPOINTS.RACK_BY_ID(rackId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'GET',
    }),

  updateRack: (
    rackId: string,
    payload: AssetApiUpdateRackRequest
  ): Promise<AssetApiSingleResponse<AssetApiRack>> =>
    httpRequestSingle<AssetApiRack>(ASSET_ENDPOINTS.RACK_BY_ID(rackId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'PATCH',
      json: payload,
    }),

  retireRack: (rackId: string): Promise<void> =>
    httpPostNoContent(
      ASSET_ENDPOINTS.RETIRE_RACK(rackId),
      ASSET_REQUEST_OPTIONS
    ),

  unretireRack: (rackId: string): Promise<void> =>
    httpPostNoContent(
      ASSET_ENDPOINTS.UNRETIRE_RACK(rackId),
      ASSET_REQUEST_OPTIONS
    ),

  moveRack: (
    rackId: string,
    etag: string,
    payload: AssetApiMoveRackRequest,
    sourceEtag?: string
  ): Promise<AssetApiSingleResponseWithHeaders<AssetApiRackLayoutMutation>> =>
    httpRequestSingleWithHeaders<AssetApiRackLayoutMutation>(
      ASSET_ENDPOINTS.RACK_LOCATION(rackId),
      {
        ...ASSET_REQUEST_OPTIONS,
        method: 'PATCH',
        json: payload,
        headers: {
          'If-Match': etag,
          ...(sourceEtag ? { 'If-Match-Source': sourceEtag } : {}),
        },
      }
    ),

  unplaceRack: (
    rackId: string,
    etag?: string
  ): Promise<AssetApiSingleResponseWithHeaders<AssetApiRackLayoutMutation>> =>
    httpRequestSingleWithHeaders<AssetApiRackLayoutMutation>(
      ASSET_ENDPOINTS.RACK_LOCATION(rackId),
      {
        ...ASSET_REQUEST_OPTIONS,
        method: 'DELETE',
        ...(etag ? { headers: { 'If-Match': etag } } : {}),
      }
    ),

  getRackLocationHistory: (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiRackLocationHistory>> =>
    httpRequestSingle<AssetApiRackLocationHistory>(
      ASSET_ENDPOINTS.RACK_LOCATIONS(rackId),
      { ...ASSET_REQUEST_OPTIONS, method: 'GET' }
    ),

  getAssetQr: async (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping> | null> => {
    try {
      return await httpRequestSingle<AssetApiQrMapping>(
        ASSET_ENDPOINTS.ASSET_QR(assetId),
        { ...ASSET_REQUEST_OPTIONS, method: 'GET' }
      );
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },

  assignAssetQr: (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping>> =>
    httpRequestSingle<AssetApiQrMapping>(ASSET_ENDPOINTS.ASSET_QR(assetId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'POST',
    }),

  deactivateAssetQr: (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrDeactivation>> =>
    httpRequestSingle<AssetApiQrDeactivation>(
      ASSET_ENDPOINTS.ASSET_QR(assetId),
      { ...ASSET_REQUEST_OPTIONS, method: 'DELETE' }
    ),

  getRackQr: async (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping> | null> => {
    try {
      return await httpRequestSingle<AssetApiQrMapping>(
        ASSET_ENDPOINTS.RACK_QR(rackId),
        { ...ASSET_REQUEST_OPTIONS, method: 'GET' }
      );
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },

  assignRackQr: (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping>> =>
    httpRequestSingle<AssetApiQrMapping>(ASSET_ENDPOINTS.RACK_QR(rackId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'POST',
    }),

  deactivateRackQr: (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrDeactivation>> =>
    httpRequestSingle<AssetApiQrDeactivation>(ASSET_ENDPOINTS.RACK_QR(rackId), {
      ...ASSET_REQUEST_OPTIONS,
      method: 'DELETE',
    }),

  resolveQr: async (
    value: string
  ): Promise<AssetApiSingleResponse<AssetApiQrResolution>> => {
    const raw = await httpRequestSingle<unknown>(
      ASSET_ENDPOINTS.QR_BY_VALUE(value),
      {
        ...ASSET_REQUEST_OPTIONS,
        method: 'GET',
      }
    );
    return normalizeQrResolutionResponse(raw);
  },

  exportLabels: (
    format: LabelFormat,
    payload: AssetApiLabelExportRequest
  ): Promise<Blob> =>
    httpPostBlob(
      ASSET_ENDPOINTS.LABELS(format),
      payload,
      ASSET_REQUEST_OPTIONS
    ),
};
