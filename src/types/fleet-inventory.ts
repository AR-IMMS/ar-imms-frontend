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

export type FleetAgentTrustStatus = 'ACTIVE' | 'REVOKED';
export type FleetAssociationStatus = 'ACTIVE' | 'REVOKED';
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
  target_agent_id?: string;
  expires_at: string;
}

export interface FleetInvitationProgress extends Record<string, unknown> {
  invitation_id?: string;
  node_id?: string;
  target_agent_id?: string;
  status?: string;
  expires_at?: string;
  enrolled_agent_id?: string;
  updated_at?: string;
}

export interface FleetAgent {
  agent_id: string;
  node_id: string;
  enrollment_id?: string;
  trust_status?: FleetAgentTrustStatus;
  connectivity?: FleetAgentConnectivity;
  hostname?: string;
  os?: FleetAgentOs;
  env?: string;
  host_tags?: Record<string, string>;
  last_seen_at?: string;
  enrolled_at?: string;
}

export interface FleetAgentListParams extends FleetCursorParams {
  trust_status?: FleetAgentTrustStatus;
  node_id?: string;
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
  asset_association_id?: string;
  agent_id?: string;
  node_id?: string;
  association_status?: FleetAssociationStatus;
  created_at?: string;
}

export interface FleetAssetAssociationListParams extends FleetCursorParams {
  node_id?: string;
  agent_id?: string;
  association_status?: FleetAssociationStatus;
}

export interface FleetUnlinkAccepted {
  operation_id: string;
  asset_association_id: string;
  status: FleetOperationStatus;
}

export interface FleetOperationStatusResponse {
  operation_id: string;
  agent_id?: string;
  status: FleetOperationStatus;
  error?: string;
  updated_at?: string;
}
