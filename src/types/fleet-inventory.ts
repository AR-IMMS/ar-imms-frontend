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
export type FleetAgentConnectivityFilter = 'ONLINE' | 'OFFLINE';
export type FleetAgentConfigState =
  'UNASSIGNED' | 'PENDING' | 'CONVERGED' | 'ERROR';
export type FleetAgentManagedBy = 'MANUAL' | 'POLICY';
export type FleetAgentOs = 'linux' | 'windows';

export type FleetRestartOperationStatus =
  'PENDING' | 'VERIFIED_HEALTHY' | 'FAILED';

export type FleetOperationStatus = FleetRestartOperationStatus;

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

export type FleetInvitationStatus =
  'PENDING' | 'REDEEMED' | 'CANCELLED' | 'EXPIRED' | 'UNKNOWN' | (string & {});

export type FleetInvitationStatusFilter =
  'PENDING' | 'REDEEMED' | 'CANCELLED' | 'EXPIRED';

export interface FleetInvitationResponse {
  invitation_id: string;
  node_id?: string;
  status: FleetInvitationStatus;
  expires_at?: string;
  invitation_token?: string;
  agent_id?: string;
  target_agent_id?: string;
}

export interface FleetInvitationSummaryItem {
  invitation_id: string;
  status: FleetInvitationStatus;
  expires_at: string;
  created_by: string;
  created_at?: string;
  node: FleetAgentNodeRef;
  target_agent_id?: string;
  agent_id?: string;
  enrollment_id?: string;
}

export interface FleetInvitationListParams extends FleetCursorParams {
  node_id?: string;
  status?: FleetInvitationStatusFilter;
}

export interface FleetInventorySummary {
  generated_at: string;
  lifecycle: {
    total_agents: number;
    active_nodes: number;
    recently_enrolled_24h: number;
    pending_invitations?: number;
    by_trust_status: {
      ACTIVE: number;
      REVOKED: number;
      UNKNOWN?: number;
    };
  };
  connectivity: {
    by_status: {
      ONLINE: number;
      OFFLINE: number;
      UNKNOWN?: number;
    };
    online_rate: number;
    stale_24h: number;
  };
  configuration: {
    by_state: {
      CONVERGED: number;
      PENDING: number;
      ERROR: number;
      UNASSIGNED: number;
    };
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

export interface FleetAgentPolicyRef {
  id: string;
  name: string;
}

export interface FleetAgent {
  agent_id: string;
  trust_status: FleetAgentTrustStatus;
  node: FleetAgentNodeRef | null;
  asset_association: FleetAgentAssociationRef | null;
  hostname?: string | null;
  primary_ip?: string | null;
  os?: FleetAgentOs | (string & {}) | null;
  os_version?: string | null;
  env?: string | null;
  collector_version?: string | null;
  started_at?: string | null;
  connectivity?: FleetAgentConnectivityFilter | null;
  last_seen_at?: string | null;
  config_state?: FleetAgentConfigState | null;
  managed_by?: FleetAgentManagedBy | null;
  policy?: FleetAgentPolicyRef | null;
}

export interface FleetAgentListParams extends FleetCursorParams {
  trust_status?: FleetAgentTrustFilter;
  node_id?: string;
  search?: string;
  connectivity?: FleetAgentConnectivityFilter;
  config_state?: FleetAgentConfigState;
  managed_by?: FleetAgentManagedBy;
  os?: FleetAgentOs | string;
  env?: string;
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

export type FleetOperationType = 'COLLECTOR_RESTART' | 'BINARY_UPGRADE';

export type FleetPackageStatus =
  | 'PENDING'
  | 'DOWNLOADING'
  | 'INSTALLING'
  | 'INSTALLED'
  | 'INSTALL_FAILED'
  | (string & {});

export interface FleetOperationUpgradeStatus {
  package_name: string;
  previous_version?: string;
  target_version: string;
  new_version?: string;
  package_status?: FleetPackageStatus;
  rolled_back: boolean;
}

export interface FleetOperationTargetRef {
  type: 'AGENT';
  id: string;
}

export interface FleetOperationStatusResponse {
  operation_id: string;
  type?: FleetOperationType | (string & {});
  agent_id?: string;
  target?: FleetOperationTargetRef;
  status: FleetOperationStatus;
  previous_start_time?: string | number | null;
  new_start_time?: string | number | null;
  requested_at?: string;
  completed_at?: string | null;
  error?: Record<string, unknown> | string | null;
  upgrade?: FleetOperationUpgradeStatus;
}
