import type { ApiContractMeta, ListResponse, SingleResponse } from './api';

export type RoomStatus = 'ACTIVE' | 'RETIRED';
export type GridOrigin = 'lower-left';
export type RoomMapRackRotation = 0 | 90 | 180 | 270;

export interface DataCenter {
  id: string;
  name: string;
}

export interface Site {
  id: string;
  name: string;
  data_center_id: string;
}

export interface Room {
  id: string;
  name: string;
  site_id: string;
  status: RoomStatus;
  width_mm: number;
  depth_mm: number;
  grid_snap_mm: number;
  layout_revision: number;
  walkway_cells: RoomMapCell[];
}

export interface RoomMapCell {
  column: number;
  row: number;
}

export interface RoomMap {
  id: string;
  status: RoomStatus;
  width_mm: number;
  depth_mm: number;
  grid_snap_mm: number;
  grid: {
    columns: number;
    rows: number;
    origin: GridOrigin;
  };
  layout_revision: number;
  walkway_cells: RoomMapCell[];
  capacity: {
    total_cells: number;
    rack_capacity_cells: number;
    active_rack_count: number;
    free_rack_cells: number;
  };
  racks: RoomMapRack[];
}

export interface RoomMapRack {
  rack_id: string;
  name: string;
  column: number;
  row: number;
  rotation: RoomMapRackRotation;
  u_capacity: number;
  location_label: string;
}

export interface CreateSiteRequest {
  name: string;
}

export interface UpdateSiteRequest {
  name: string;
}

export interface CreateRoomRequest {
  name: string;
  width_mm: number;
  depth_mm: number;
  grid_snap_mm: number;
}

export interface UpdateRoomRequest {
  name?: string;
  width_mm?: number;
  depth_mm?: number;
  grid_snap_mm?: number;
  walkway_cells?: RoomMapCell[];
}

export type AssetTopologySingleResponse<T> = Omit<SingleResponse<T>, 'meta'> & {
  meta?: ApiContractMeta;
};
export type AssetTopologySingleResponseWithHeaders<T> =
  AssetTopologySingleResponse<T> & { headers: Headers };
export type AssetTopologyListResponse<T> = Omit<ListResponse<T>, 'meta'> & {
  meta?: ApiContractMeta;
};

export type DataCenterResponse = AssetTopologySingleResponse<DataCenter>;
export type SiteResponse = AssetTopologySingleResponse<Site>;
export type SiteListResponse = AssetTopologyListResponse<Site>;
export type RoomResponse = AssetTopologySingleResponse<Room>;
export type RoomListResponse = AssetTopologyListResponse<Room>;
export type RoomMapResponse = AssetTopologySingleResponse<RoomMap>;
