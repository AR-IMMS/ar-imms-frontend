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
export type NodeLifecycleAction =
  'RETIRE' | 'UNMAP' | 'ENTER_MAINTENANCE' | 'EXIT_MAINTENANCE';
export type NodeLifecycleOperationStage =
  | 'GATE_CLOSE_PENDING'
  | 'CORE_CHANGE_PENDING'
  | 'COMMIT_PENDING_GATE_FINALIZE'
  | 'ABORT_PENDING_GATE_RESTORE'
  | 'COMPLETE';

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

export interface AssetApiAsset {
  id: string;
  name: string;
  asset_type: AssetApiType;
  model_id: string | null;
  manufacturer_serial_number: string | null;
  lifecycle_state: AssetApiLifecycleState;
  current_placement: AssetApiCurrentPlacement | null;
}

export interface AssetApiReference {
  id: string;
  name: string;
  asset_type: AssetApiType;
  lifecycle_state: AssetApiLifecycleState;
  current_placement: AssetApiCurrentPlacement | null;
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

export interface AssetApiNodeLifecycleOperations {
  items: AssetApiNodeLifecycleOperation[];
}

export type AssetType = 'rack' | 'node' | 'marker';

export type RackLifecycleState =
  'CREATED' | 'READY' | 'ACTIVE' | 'DRAINING' | 'RETIRED';

export type RackCapacityState = 'AVAILABLE' | 'EXPANDING' | 'FULL';

export type NodeLifecycleState =
  'DISCOVERED' | 'READY' | 'ACTIVE' | 'DRAINING' | 'RETIRED';

export type NodeAssignmentState = 'UNASSIGNED' | 'ASSIGNED' | 'MOVED';

export type PendingAssignmentNodeOrigin = 'mongo' | 'redis';

export type MarkerTargetType = 'rack' | 'node';

export type MarkerLifecycleState =
  | 'DRAFT'
  | 'GENERATED'
  | 'PRINTED'
  | 'MOUNTED'
  | 'VALIDATED'
  | 'ACTIVE'
  | 'REMAPPED'
  | 'RETIRED';

export interface RackEntity {
  id: string;
  rackCode: string;
  displayName: string;
  lifecycleState: RackLifecycleState;
  capacityState: RackCapacityState;
  siteCode?: string;
  roomCode?: string;
  rowCode?: string;
  positionCode?: string;
  capacityLimit?: number;
  notes?: string;
  vendor?: string;
  metadata: Record<string, unknown>;
}

export interface NodeEntity {
  id: string;
  nodeCode: string;
  displayName: string;
  hostname?: string;
  rackId?: string;
  positionCode?: string;
  nodeType?: string;
  source: string;
  lifecycleState: NodeLifecycleState;
  assignmentState: NodeAssignmentState;
  serialNumber?: string;
  vendor?: string;
  model?: string;
  managementIp?: string;
  notes?: string;
  metadata: Record<string, unknown>;
}

export interface MarkerEntity {
  id: string;
  markerCode: string;
  displayLabel?: string;
  lifecycleState: MarkerLifecycleState;
  targetType?: MarkerTargetType;
  targetId?: string;
  bindingStatus: string;
  isActive: boolean;
  isVisibleInAr: boolean;
  imageTargetId?: string;
  worldTrackingEnabled: boolean;
  lastValidatedAt?: string;
  notes?: string;
  metadata: Record<string, unknown>;
}

export interface DiscoveredNodeHardwareEntity {
  primaryIpv4?: string;
  macAddress?: string;
  hardwareSerial?: string;
  vendor?: string;
  model?: string;
  osProduct?: string;
  logicalCpuCount?: number;
  cpuArchitecture?: string;
}

export interface DiscoveredNodeEntity {
  agentId: string;
  hostname: string;
  deviceType: string;
  source?: string;
  lifecycleState: NodeLifecycleState;
  assignmentState: NodeAssignmentState;
  hardware: DiscoveredNodeHardwareEntity;
  createdAt?: string;
  updatedAt?: string;
  registeredAt?: string;
  siteCode?: string;
  logicalRackId?: string | null;
}

export interface PendingAssignmentNodeView {
  nodeCode: string;
  displayName: string;
  hostname: string;
  nodeType: string;
  source: string;
  lifecycleState: NodeLifecycleState;
  assignmentState: NodeAssignmentState;
  origin: PendingAssignmentNodeOrigin;
  discoveredNode?: DiscoveredNodeEntity;
  siteCode?: string;
  logicalRackId?: string | null;
}

export interface AssetSummary {
  id: string;
  type: AssetType;
  code: string;
  name: string;
  lifecycleState?: string;
}

export interface RackTopologyResult {
  rack: RackEntity;
  nodes: NodeEntity[];
  markers?: MarkerEntity[];
}

export interface NodeContextResult {
  node: NodeEntity;
  rack?: RackEntity;
  markers: MarkerEntity[];
  topologyPath: { rackId?: string; rackCode?: string };
  externalContext: { workloadSource: 'monitoring-service-or-bff' };
}

export interface CreateRackRequestDto {
  rackCode: string;
  displayName: string;
  siteCode?: string;
  roomCode?: string;
  rowCode?: string;
  positionCode?: string;
  capacityLimit?: number;
  vendor?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateRackRequestDto {
  rackCode?: string;
  displayName?: string;
  capacityState?: RackCapacityState;
  siteCode?: string;
  roomCode?: string;
  rowCode?: string;
  positionCode?: string;
  capacityLimit?: number;
  vendor?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateNodeRequestDto {
  nodeCode?: string;
  rackId?: string;
  displayName?: string;
  source?: string;
  hostname?: string;
  nodeType?: string;
  serialNumber?: string;
  vendor?: string;
  model?: string;
  managementIp?: string;
  positionCode?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface AssignNodeToRackRequestDto {
  rackId: string;
  positionCode: string;
  allowDraining?: boolean;
}

export interface MarkerResolutionResult {
  marker: MarkerEntity;
  target: AssetSummary;
  rack?: RackEntity;
  node?: NodeEntity;
  topologyPath: { rackId?: string; rackCode?: string };
  externalContext: { workloadSource: 'monitoring-service-or-bff' };
}

export interface CreateMarkerRequestDto {
  markerCode: string;
  displayLabel?: string;
  targetType?: MarkerTargetType;
  targetId?: string;
  imageTargetId?: string;
  worldTrackingEnabled?: boolean;
  notes?: string;
  metadata?: Record<string, unknown>;
}

// export interface UpdateMarkerRequestDto {
//   markerCode?: string;
//   displayLabel?: string;
//   imageTargetId?: string;
//   worldTrackingEnabled?: boolean;
//   notes?: string;
//   metadata?: Record<string, unknown>;
// }

// export interface RemapMarkerTargetRequestDto {
//   targetType: MarkerTargetType;
//   targetId: string;
// }
