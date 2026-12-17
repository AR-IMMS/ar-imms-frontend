import type {
  ApiContractMeta,
  CursorPagination,
  ListResponse,
  SingleResponse,
} from './api';
import type { FleetComponentRef } from './fleet-config';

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

export type FleetAgentTrustStatus = 'ACTIVE' | 'REVOKED' | 'UNKNOWN';
export type FleetAgentTrustFilter = 'ACTIVE' | 'REVOKED';
export type FleetAssociationStatus = 'ACTIVE' | 'REVOKED';
export type FleetAgentConnectivity = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
export type FleetAgentOs = 'linux' | 'windows';

export type FleetUnlinkOperationStatus =
  'ACCEPTED' | 'RUNNING' | 'COMPLETED' | 'REJECTED' | 'REQUIRES_ATTENTION';

export type FleetRestartOperationStatus =
  'PENDING' | 'VERIFIED_HEALTHY' | 'FAILED';

export type FleetOperationStatus =
  | FleetUnlinkOperationStatus
  | FleetRestartOperationStatus
  | 'SENT'
  | 'IN_PROGRESS'
  | 'SUCCEEDED';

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
  operation_id: string;
  invitation_id?: string;
  node_id?: string;
  status: string;
  expires_at?: string;
  invitation_token?: string;
  agent_id?: string;
  target_agent_id?: string;
}

export type FleetInvitationProgressStatus =
  | 'REQUEST_PENDING'
  | 'INVITATION_ISSUED'
  | 'SYNC_PENDING'
  | 'BOUND'
  | 'REVOKED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'UNKNOWN'
  | (string & {});

export interface FleetInvitationProgress {
  invitation_id: string;
  operation_id: string;
  node_id: string;
  status: FleetInvitationProgressStatus;
  agent_id: string | null;
  asset_association_id: string | null;
  expires_at: string | null;
}

export interface FleetSynchronizeInvitationResponse {
  operation_id: string;
  invitation_id: string;
  node_id: string;
  status: string;
  agent_id?: string;
  asset_association_id?: string;
}

export interface FleetInventorySummary {
  generated_at: string;
  total_agents: number;
  active_nodes: number;
  online_active_agents: number;
  offline_active_agents: number;
  unknown_connectivity_active_agents: number;
  active_online_rate: number;
  stale_agents_24h: number;
  recently_enrolled_24h: number;
  by_status: {
    ACTIVE: number;
    REVOKED: number;
    UNKNOWN: number;
  };
  by_config_state: {
    EFFECTIVE: number;
    IN_PROGRESS: number;
    FAILED: number;
    DRIFT_OR_CONFLICT: number;
    UNASSIGNED: number;
  };
}

export interface FleetAgentNodeRef {
  id: string;
  name: string | null;
}

export interface FleetAgentAssociationRef {
  asset_association_id: string;
  association_status: FleetAssociationStatus;
}

export interface FleetAgent {
  agent_id: string;
  trust_status: FleetAgentTrustStatus;
  node: FleetAgentNodeRef | null;
  asset_association: FleetAgentAssociationRef | null;
}

export interface FleetAgentListParams extends FleetCursorParams {
  trust_status?: FleetAgentTrustFilter;
  node_id?: string;
}

export interface FleetAvailableComponents {
  hash?: string;
  complete: boolean;
  items: FleetComponentRef[];
  reported_at?: string;
}

export interface FleetAgentRuntime {
  agent_id: string;
  live: boolean;
  os?: FleetAgentOs | (string & {});
  env?: string;
  service_name?: string;
  service_version?: string;
  host_tags?: Record<string, string>;
  configured_env_keys?: string[];
  advertised_capabilities: FleetAdvertisedCapability[];
  available_components: FleetAvailableComponents;
}

export interface FleetCompatibilityCheckRequest {
  revision_id?: string;
  required_components?: FleetComponentRef[];
}

export interface FleetCompatibilityCheckResult {
  compatible: boolean;
  reason: string;
  missing: FleetComponentRef[];
  missing_env_vars?: string[];
}

export interface FleetAssetAssociation {
  asset_association_id: string;
  invitation_id?: string;
  agent_id: string;
  node_id: string;
  association_status: FleetAssociationStatus;
  created_at: string;
  revoked_at?: string | null;
  revocation_operation_id?: string | null;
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

export interface FleetOperationTargetRef {
  type: 'ASSET_ASSOCIATION' | 'AGENT';
  id: string;
}

export interface FleetBinaryUpgradeDetails {
  package_name: string;
  previous_version?: string;
  target_version: string;
  new_version?: string;
  package_status?: string;
  rolled_back?: boolean;
}

export interface FleetOperationStatusResponse {
  operation_id: string;
  type?: 'AGENT_UNLINK' | 'COLLECTOR_RESTART' | 'BINARY_UPGRADE';
  agent_id?: string;
  target?: FleetOperationTargetRef;
  status: FleetOperationStatus;
  previous_start_time?: number;
  new_start_time?: number;
  requested_at?: string;
  completed_at?: string | null;
  error?: Record<string, unknown> | string | null;
  upgrade?: FleetBinaryUpgradeDetails;
}
