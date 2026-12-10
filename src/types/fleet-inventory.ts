import type {
  ApiContractMeta,
  CursorPagination,
  ListResponse,
  SingleResponse,
} from './api';

export type FleetSingleResponse<T> = Omit<SingleResponse<T>, 'meta'> & {
  meta?: ApiContractMeta;
};

export type FleetSingleResponseWithHeaders<T> = FleetSingleResponse<T> & {
  headers: Headers;
};

export type FleetCursorListResponse<T> = Omit<
  ListResponse<T>,
  'meta' | 'pagination'
> & {
  meta?: ApiContractMeta;
  pagination: CursorPagination;
};

export interface FleetCursorParams {
  cursor?: string;
  limit?: number;
}

export type FleetAgentStatus = 'ACTIVE' | 'REVOKED' | 'UNLINKED';
export type FleetAgentConnectivity = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
export type FleetAgentOs = 'linux' | 'windows';

export type FleetOperationStatus =
  | 'PENDING'
  | 'SENT'
  | 'IN_PROGRESS'
  | 'SUCCEEDED'
  | 'VERIFIED_HEALTHY'
  | 'FAILED';

export type FleetKnownCapability =
  | 'AcceptsRemoteConfig'
  | 'AcceptsRestartCommand'
  | 'ReportsAvailableComponents'
  | 'ReportsEffectiveConfig'
  | 'ReportsHealth';

export type FleetAdvertisedCapability = FleetKnownCapability | (string & {});

export interface FleetCreateInvitationRequest {
  node_id: string;
  target_agent_id?: string;
}

export interface FleetInvitationResponse {
  invitation_id: string;
  invitation_token: string;
  node_id: string;
  agent_id?: string;
  target_agent_id?: string;
  expires_at: string;
}

export interface FleetAgent {
  agent_id: string;
  node_id: string;
  enrollment_id?: string;
  status: FleetAgentStatus;
  connectivity: FleetAgentConnectivity;
  hostname?: string;
  os?: FleetAgentOs;
  env?: string;
  host_tags?: Record<string, string>;
  last_seen_at?: string;
  enrolled_at?: string;
}

export interface FleetAgentListParams extends FleetCursorParams {
  status?: FleetAgentStatus;
  connectivity?: FleetAgentConnectivity;
  os?: FleetAgentOs;
  env?: string;
  node_id?: string;
  search?: string;
}

export interface FleetUnlinkAgentRequest {
  reason?: string;
}

export interface FleetAvailableComponents {
  hash?: string;
  complete?: boolean;
  items?: string[];
}

export interface FleetAgentRuntime {
  live: boolean;
  os: FleetAgentOs;
  env?: string;
  service_name?: string;
  service_version?: string;
  host_tags?: Record<string, string>;
  advertised_capabilities: FleetAdvertisedCapability[];
  available_components: FleetAvailableComponents;
}

export interface FleetCompatibilityCheckRequest {
  revision_id?: string;
  required_components?: string[];
}

export interface FleetCompatibilityCheckResult {
  compatible: boolean;
  reason: string;
  missing: string[];
}

export interface FleetAssetAssociation {
  association_id: string;
  agent_id: string;
  asset_id: string;
  role?: string;
  created_at: string;
}

export interface FleetAssetAssociationListParams extends FleetCursorParams {
  agent_id?: string;
  asset_id?: string;
}

export interface FleetCreateAssetAssociationRequest {
  agent_id: string;
  asset_id: string;
  role?: string;
}

export interface FleetAsyncOperationAccepted {
  operation_id: string;
  agent_id?: string;
  status: FleetOperationStatus;
}

export interface FleetOperationStatusResponse {
  operation_id: string;
  agent_id?: string;
  status: FleetOperationStatus;
  error?: string;
  updated_at?: string;
}
