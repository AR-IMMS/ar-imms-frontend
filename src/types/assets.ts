import type {
  ApiContractMeta,
  CursorPagination,
  ListResponse,
  SingleResponse,
} from './api';

export type AssetApiType = 'NODE';
export type AssetApiLifecycleState = 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
export type AssetQrTargetType = 'asset' | 'rack';
export type LabelFormat = 'pdf' | 'svg';
export type RackRotation = 0 | 90 | 180 | 270;
export type AssetApiRackStatus = 'ACTIVE' | 'RETIRED';
export type NodeLifecycleAction =
  'RETIRE' | 'UNRETIRE' | 'UNMAP' | 'ENTER_MAINTENANCE' | 'EXIT_MAINTENANCE';
export type NodeLifecycleOperationStage =
  | 'GATE_CLOSE_PENDING'
  | 'CORE_CHANGE_PENDING'
  | 'COMMIT_PENDING_GATE_FINALIZE'
  | 'ABORT_PENDING_GATE_RESTORE'
  | 'COMPLETE';
export type ActiveNodeLifecycleOperationStage = Exclude<
  NodeLifecycleOperationStage,
  'COMPLETE'
>;

export type AssetApiSingleResponse<T> = Omit<SingleResponse<T>, 'meta'> & {
  meta?: ApiContractMeta;
};
export type AssetApiSingleResponseWithHeaders<T> = AssetApiSingleResponse<T> & {
  headers: Headers;
};
export type AssetApiListResponse<T> = Omit<ListResponse<T>, 'meta'> & {
  meta?: ApiContractMeta;
};
export type AssetApiCursorListResponse<T> = AssetApiListResponse<T> & {
  pagination: CursorPagination;
};

export interface AssetApiModel {
  id: string;
  asset_type: AssetApiType;
  name: string;
}

export interface AssetApiModelListParams {
  asset_type?: AssetApiType;
}

export interface AssetApiHardware {
  serial_number: string | null;
  cpu_arch: string | null;
  primary_ip: string | null;
  ip_addresses: string[];
  os: string | null;
  os_version: string | null;
  vendor: string | null;
  hostname: string | null;
  observed_at: string;
}

export interface AssetApiAsset {
  id: string;
  name: string;
  asset_type: AssetApiType;
  model_id: string | null;
  manufacturer_serial_number: string | null;
  lifecycle_state: AssetApiLifecycleState;
  agent_id?: string | null;
  current_placement: AssetApiCurrentPlacement | null;
  hardware?: AssetApiHardware | null;
}

export interface AssetApiReference {
  id: string;
  name: string;
  asset_type: AssetApiType;
  lifecycle_state: AssetApiLifecycleState;
  agent_id?: string | null;
  current_placement: AssetApiCurrentPlacement | null;
  hardware?: AssetApiHardware | null;
}

export interface AssetApiCurrentPlacement {
  rack_id: string;
  u_position: number;
}

export interface AssetApiRegisterRequest {
  name: string;
  asset_type: AssetApiType;
  model_id?: string;
  manufacturer_serial_number?: string;
}

export interface AssetApiUpdateRequest {
  name?: string;
  model_id?: string | null;
  manufacturer_serial_number?: string | null;
}

export interface AssetApiListParams {
  cursor?: string;
  page_size?: number;
  asset_type?: AssetApiType;
  lifecycle_state?: AssetApiLifecycleState;
  rack_id?: string;
  is_placed?: boolean;
  agent_id?: string;
  has_agent?: boolean;
  search?: string;
}

export interface AssetApiPlacementRequest {
  rack_id: string;
  u_position: number;
}

export interface AssetApiPlacement extends AssetApiPlacementRequest {
  asset_id: string;
}

export interface AssetApiPlacementHistoryEntry extends AssetApiPlacement {
  valid_from: string;
  valid_to: string | null;
}

export interface AssetApiRackLocation {
  room_id: string;
  column: number;
  row: number;
  rotation: RackRotation;
}

export interface AssetApiRack {
  id: string;
  name: string;
  u_capacity: number;
  status: AssetApiRackStatus;
  location_label: string | null;
  current_location: AssetApiRackLocation | null;
}

export interface AssetApiRackLayoutMutation extends AssetApiRack {
  layout_revisions: Array<{
    room_id: string;
    revision: number;
  }>;
}

export interface AssetApiRackListParams {
  search?: string;
  status?: AssetApiRackStatus;
}

export interface AssetApiCreateRackRequest {
  name: string;
  column: number;
  row: number;
  rotation: RackRotation;
  u_capacity: number;
}

export interface AssetApiUpdateRackRequest {
  name?: string;
  u_capacity?: number;
}

export interface AssetApiMoveRackRequest {
  room_id: string;
  column: number;
  row: number;
  rotation: RackRotation;
}

export interface AssetApiRackLocationHistoryEntry extends AssetApiRackLocation {
  valid_from: string;
  valid_to: string | null;
}

export interface AssetApiRackLocationHistory {
  rack_id: string;
  locations: AssetApiRackLocationHistoryEntry[];
}

export interface AssetApiQrMapping {
  target_type: AssetQrTargetType;
  target_id: string;
  qr_value: string;
  active: boolean;
}

export interface AssetApiQrDeactivation {
  target_type: AssetQrTargetType;
  target_id: string;
  active: false;
}

export interface AssetApiQrResolution {
  target_type: AssetQrTargetType;
  target_id: string;
  target: AssetApiReference | AssetApiRack;
}

export interface AssetApiLabelExportRequest {
  rack_ids?: string[];
  asset_ids?: string[];
}

export interface AssetApiNodeLifecycleOperation {
  operation_id: string;
  node_id: string;
  action: NodeLifecycleAction;
  stage: NodeLifecycleOperationStage;
  error_code?: string;
  created_at: string;
  updated_at: string;
}

export interface AssetApiNodeLifecycleOpsParams {
  limit?: number;
  cursor?: string;
  node_id?: string;
  stage?: ActiveNodeLifecycleOperationStage;
}

export interface AssetApiNodeLifecycleOperations {
  items: AssetApiNodeLifecycleOperation[];
}

export * from './assets-legacy';
