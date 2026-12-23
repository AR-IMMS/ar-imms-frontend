import {
  httpDeleteNoContent,
  httpGetCursorListOptionalMeta,
  httpGetList,
  httpPostNoContent,
  httpRequestSingle,
  httpRequestSingleWithHeaders,
} from '@/lib/http/http-methods';
import { requestRawResponse } from '@/lib/http/http-wrapper';
import { parseMaintenanceStateResponse } from '@/features/web-dashboard/asset-management/lib/utils/maintenance-state';
import {
  ASSET_ENDPOINTS,
  ASSET_TOPOLOGY_ENDPOINTS,
} from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type { ApiError } from '@/types/api';
import type {
  AssetApiAsset,
  AssetApiCreateRackRequest,
  AssetApiCursorListResponse,
  AssetApiListParams,
  AssetApiListResponse,
  AssetApiMaintenanceStateRequest,
  AssetApiMaintenanceStateResponse,
  AssetApiModel,
  AssetApiModelListParams,
  AssetApiMoveRackRequest,
  AssetApiPlacement,
  AssetApiPlacementHistoryEntry,
  AssetApiPlacementRequest,
  AssetApiRack,
  AssetApiRackLayoutMutation,
  AssetApiRackListParams,
  AssetApiRackLocationHistory,
  AssetApiReference,
  AssetApiRegisterRequest,
  AssetApiSingleResponse,
  AssetApiSingleResponseWithHeaders,
  AssetApiUpdateRackRequest,
  AssetApiUpdateRequest,
} from '@/types/assets';
import { assetQrService } from './asset-qr-service';

const ASSET_REQUEST_OPTIONS = { service: 'asset' } as const;

export const assetService = {
  listAssetModels: (
    params: AssetApiModelListParams = {}
  ): Promise<AssetApiListResponse<AssetApiModel>> =>
    httpGetList<AssetApiModel>(
      `${ASSET_ENDPOINTS.ASSET_MODELS}${buildQueryString(params)}`,
      ASSET_REQUEST_OPTIONS
    ),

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

  retireAsset: (assetId: string): Promise<void> =>
    httpPostNoContent(
      ASSET_ENDPOINTS.RETIRE_ASSET(assetId),
      ASSET_REQUEST_OPTIONS
    ),

  unretireAsset: (assetId: string): Promise<void> =>
    httpPostNoContent(
      ASSET_ENDPOINTS.UNRETIRE_ASSET(assetId),
      ASSET_REQUEST_OPTIONS
    ),

  updateAssetMaintenanceState: async (
    assetId: string,
    payload: AssetApiMaintenanceStateRequest
  ): Promise<AssetApiMaintenanceStateResponse> => {
    const response = await requestRawResponse(
      ASSET_ENDPOINTS.ASSET_MAINTENANCE_STATE(assetId),
      {
        ...ASSET_REQUEST_OPTIONS,
        method: 'POST',
        json: payload,
      }
    );

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw {
        status: response.status,
        code: 'INVALID_RESPONSE',
        message: 'The API returned an invalid maintenance-state response.',
      } satisfies ApiError;
    }

    const parsed = parseMaintenanceStateResponse(json);
    if (!parsed) {
      throw {
        status: response.status,
        code: 'INVALID_RESPONSE',
        message: 'The API returned an invalid maintenance-state response.',
      } satisfies ApiError;
    }

    return parsed;
  },

  purgeAsset: (assetId: string): Promise<void> =>
    httpDeleteNoContent(
      ASSET_ENDPOINTS.PURGE_ASSET(assetId),
      ASSET_REQUEST_OPTIONS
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

  unmapAsset: (assetId: string): Promise<void> =>
    httpDeleteNoContent(
      ASSET_ENDPOINTS.ASSET_PLACEMENT(assetId),
      ASSET_REQUEST_OPTIONS
    ),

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

  purgeRack: (rackId: string): Promise<void> =>
    httpDeleteNoContent(
      ASSET_ENDPOINTS.PURGE_RACK(rackId),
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

  ...assetQrService,
};
