import {
  httpDeleteNoContent,
  httpGetList,
  httpPostNoContent,
  httpRequestSingle,
  httpRequestSingleWithHeaders,
} from '@/lib/http/http-methods';
import { ASSET_TOPOLOGY_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  AssetTopologySingleResponseWithHeaders,
  CreateRoomRequest,
  CreateSiteRequest,
  DataCenter,
  DataCenterResponse,
  Room,
  RoomListResponse,
  RoomMap,
  RoomResponse,
  RoomStatus,
  Site,
  SiteListResponse,
  SiteResponse,
  UpdateRoomRequest,
  UpdateSiteRequest,
} from '@/types/asset-topology';

const ASSET_TOPOLOGY_REQUEST_OPTIONS = {
  service: 'asset',
  cache: 'no-store',
} as const;

export const assetTopologyService = {
  getDefaultDataCenter: (): Promise<DataCenterResponse> =>
    httpRequestSingle<DataCenter>(
      ASSET_TOPOLOGY_ENDPOINTS.DEFAULT_DATA_CENTER,
      { ...ASSET_TOPOLOGY_REQUEST_OPTIONS, method: 'GET' }
    ),

  listSites: (
    dataCenterId: string,
    search?: string
  ): Promise<SiteListResponse> =>
    httpGetList<Site>(
      `${ASSET_TOPOLOGY_ENDPOINTS.SITES_BY_DATA_CENTER(dataCenterId)}${buildQueryString({ search })}`,
      ASSET_TOPOLOGY_REQUEST_OPTIONS
    ),

  createSite: (
    dataCenterId: string,
    payload: CreateSiteRequest
  ): Promise<SiteResponse> =>
    httpRequestSingle<Site>(
      ASSET_TOPOLOGY_ENDPOINTS.SITES_BY_DATA_CENTER(dataCenterId),
      {
        ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
        method: 'POST',
        json: payload,
      }
    ),

  getSite: (siteId: string): Promise<SiteResponse> =>
    httpRequestSingle<Site>(ASSET_TOPOLOGY_ENDPOINTS.SITE_BY_ID(siteId), {
      ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
      method: 'GET',
    }),

  updateSite: (
    siteId: string,
    payload: UpdateSiteRequest
  ): Promise<SiteResponse> =>
    httpRequestSingle<Site>(ASSET_TOPOLOGY_ENDPOINTS.SITE_BY_ID(siteId), {
      ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
      method: 'PATCH',
      json: payload,
    }),

  purgeSite: (siteId: string): Promise<void> =>
    httpDeleteNoContent(
      ASSET_TOPOLOGY_ENDPOINTS.PURGE_SITE(siteId),
      ASSET_TOPOLOGY_REQUEST_OPTIONS
    ),

  listRooms: (
    siteId: string,
    search?: string,
    status?: RoomStatus
  ): Promise<RoomListResponse> =>
    httpGetList<Room>(
      `${ASSET_TOPOLOGY_ENDPOINTS.ROOMS_BY_SITE(siteId)}${buildQueryString({ search, status })}`,
      ASSET_TOPOLOGY_REQUEST_OPTIONS
    ),

  createRoom: (
    siteId: string,
    payload: CreateRoomRequest
  ): Promise<RoomResponse> =>
    httpRequestSingle<Room>(ASSET_TOPOLOGY_ENDPOINTS.ROOMS_BY_SITE(siteId), {
      ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
      method: 'POST',
      json: payload,
    }),

  getRoom: (
    roomId: string
  ): Promise<AssetTopologySingleResponseWithHeaders<Room>> =>
    httpRequestSingleWithHeaders<Room>(
      ASSET_TOPOLOGY_ENDPOINTS.ROOM_BY_ID(roomId),
      {
        ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
        method: 'GET',
      }
    ),

  updateRoom: (
    roomId: string,
    payload: UpdateRoomRequest,
    etag?: string
  ): Promise<AssetTopologySingleResponseWithHeaders<Room>> =>
    httpRequestSingleWithHeaders<Room>(
      ASSET_TOPOLOGY_ENDPOINTS.ROOM_BY_ID(roomId),
      {
        ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
        method: 'PATCH',
        json: payload,
        ...(etag ? { headers: { 'If-Match': etag } } : {}),
      }
    ),

  retireRoom: (roomId: string): Promise<void> =>
    httpDeleteNoContent(ASSET_TOPOLOGY_ENDPOINTS.ROOM_BY_ID(roomId), {
      ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
    }),

  unretireRoom: (roomId: string): Promise<void> =>
    httpPostNoContent(
      ASSET_TOPOLOGY_ENDPOINTS.UNRETIRE_ROOM(roomId),
      ASSET_TOPOLOGY_REQUEST_OPTIONS
    ),

  purgeRoom: (roomId: string): Promise<void> =>
    httpDeleteNoContent(
      ASSET_TOPOLOGY_ENDPOINTS.PURGE_ROOM(roomId),
      ASSET_TOPOLOGY_REQUEST_OPTIONS
    ),

  getRoomMap: (
    roomId: string
  ): Promise<AssetTopologySingleResponseWithHeaders<RoomMap>> =>
    httpRequestSingleWithHeaders<RoomMap>(
      ASSET_TOPOLOGY_ENDPOINTS.ROOM_MAP(roomId),
      {
        ...ASSET_TOPOLOGY_REQUEST_OPTIONS,
        method: 'GET',
      }
    ),
};
