import { httpPostBlob, httpRequestSingle } from '@/lib/http/http-methods';
import { ASSET_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import { normalizeQrResolutionResponse } from '@/features/web-dashboard/asset-management/lib/utils/qr-resolution-normalizer';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  AssetApiLabelExportRequest,
  AssetApiQrDeactivation,
  AssetApiQrMapping,
  AssetApiQrResolution,
  AssetApiSingleResponse,
  LabelFormat,
} from '@/types/assets';

const ASSET_QR_REQUEST_OPTIONS = { service: 'asset' } as const;

export const assetQrService = {
  getAssetQr: async (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping> | null> => {
    try {
      return await httpRequestSingle<AssetApiQrMapping>(
        ASSET_ENDPOINTS.ASSET_QR(assetId),
        { ...ASSET_QR_REQUEST_OPTIONS, method: 'GET' }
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
      ...ASSET_QR_REQUEST_OPTIONS,
      method: 'POST',
    }),

  deactivateAssetQr: (
    assetId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrDeactivation>> =>
    httpRequestSingle<AssetApiQrDeactivation>(
      ASSET_ENDPOINTS.ASSET_QR(assetId),
      { ...ASSET_QR_REQUEST_OPTIONS, method: 'DELETE' }
    ),

  getRackQr: async (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrMapping> | null> => {
    try {
      return await httpRequestSingle<AssetApiQrMapping>(
        ASSET_ENDPOINTS.RACK_QR(rackId),
        { ...ASSET_QR_REQUEST_OPTIONS, method: 'GET' }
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
      ...ASSET_QR_REQUEST_OPTIONS,
      method: 'POST',
    }),

  deactivateRackQr: (
    rackId: string
  ): Promise<AssetApiSingleResponse<AssetApiQrDeactivation>> =>
    httpRequestSingle<AssetApiQrDeactivation>(ASSET_ENDPOINTS.RACK_QR(rackId), {
      ...ASSET_QR_REQUEST_OPTIONS,
      method: 'DELETE',
    }),

  resolveQr: async (
    value: string
  ): Promise<AssetApiSingleResponse<AssetApiQrResolution>> => {
    const raw = await httpRequestSingle<unknown>(
      ASSET_ENDPOINTS.QR_BY_VALUE(value),
      {
        ...ASSET_QR_REQUEST_OPTIONS,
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
      ASSET_QR_REQUEST_OPTIONS
    ),
};
