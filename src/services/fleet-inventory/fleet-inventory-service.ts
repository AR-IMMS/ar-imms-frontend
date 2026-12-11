import {
  fleetGetCursorList,
  fleetRequestSingle,
  fleetRequestSingleWithHeaders,
} from '@/lib/http/fleet-http';
import { FLEET_INVENTORY_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  FleetAgent,
  FleetAgentListParams,
  FleetAgentRuntime,
  FleetAssetAssociation,
  FleetAssetAssociationListParams,
  FleetCompatibilityCheckRequest,
  FleetCompatibilityCheckResult,
  FleetCreateInvitationRequest,
  FleetCursorListResponse,
  FleetInventorySummary,
  FleetInvitationProgress,
  FleetInvitationResponse,
  FleetOperationStatusResponse,
  FleetSingleResponse,
  FleetSingleResponseWithHeaders,
  FleetSynchronizeInvitationResponse,
  FleetUnlinkAccepted,
} from '@/types/fleet-inventory';

export const fleetInventoryService = {
  createInvitation: (
    payload: FleetCreateInvitationRequest,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetInvitationResponse>> =>
    fleetRequestSingle<FleetInvitationResponse>(
      FLEET_INVENTORY_ENDPOINTS.INVITATIONS,
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  getInvitation: (
    invitationId: string
  ): Promise<FleetSingleResponse<FleetInvitationProgress>> =>
    fleetRequestSingle<FleetInvitationProgress>(
      FLEET_INVENTORY_ENDPOINTS.INVITATION_BY_ID(invitationId),
      { method: 'GET', cache: 'no-store' }
    ),

  synchronizeInvitation: (
    invitationId: string
  ): Promise<FleetSingleResponse<FleetSynchronizeInvitationResponse>> =>
    fleetRequestSingle<FleetSynchronizeInvitationResponse>(
      FLEET_INVENTORY_ENDPOINTS.SYNCHRONIZE_INVITATION(invitationId),
      { method: 'POST' }
    ),

  getAgentsSummary: (): Promise<FleetSingleResponse<FleetInventorySummary>> =>
    fleetRequestSingle<FleetInventorySummary>(
      FLEET_INVENTORY_ENDPOINTS.AGENTS_SUMMARY,
      { method: 'GET', cache: 'no-store' }
    ),

  listAgents: (
    params: FleetAgentListParams = {}
  ): Promise<FleetCursorListResponse<FleetAgent>> =>
    fleetGetCursorList<FleetAgent>(
      `${FLEET_INVENTORY_ENDPOINTS.AGENTS}${buildQueryString(params)}`
    ),

  getAgent: (agentId: string): Promise<FleetSingleResponse<FleetAgent>> =>
    fleetRequestSingle<FleetAgent>(
      FLEET_INVENTORY_ENDPOINTS.AGENT_BY_ID(agentId),
      { method: 'GET' }
    ),

  getAgentRuntime: (
    agentId: string
  ): Promise<FleetSingleResponse<FleetAgentRuntime>> =>
    fleetRequestSingle<FleetAgentRuntime>(
      FLEET_INVENTORY_ENDPOINTS.AGENT_RUNTIME(agentId),
      { method: 'GET', cache: 'no-store' }
    ),

  checkAgentCompatibility: (
    agentId: string,
    payload: FleetCompatibilityCheckRequest
  ): Promise<FleetSingleResponse<FleetCompatibilityCheckResult>> =>
    fleetRequestSingle<FleetCompatibilityCheckResult>(
      FLEET_INVENTORY_ENDPOINTS.AGENT_COMPATIBILITY_CHECK(agentId),
      {
        method: 'POST',
        json: payload,
      }
    ),

  listAssetAssociations: (
    params: FleetAssetAssociationListParams = {}
  ): Promise<FleetCursorListResponse<FleetAssetAssociation>> =>
    fleetGetCursorList<FleetAssetAssociation>(
      `${FLEET_INVENTORY_ENDPOINTS.ASSET_ASSOCIATIONS}${buildQueryString(params)}`
    ),

  getAssetAssociation: (
    associationId: string
  ): Promise<FleetSingleResponse<FleetAssetAssociation>> =>
    fleetRequestSingle<FleetAssetAssociation>(
      FLEET_INVENTORY_ENDPOINTS.ASSET_ASSOCIATION_BY_ID(associationId),
      { method: 'GET' }
    ),

  unlinkAssetAssociation: (
    associationId: string
  ): Promise<FleetSingleResponseWithHeaders<FleetUnlinkAccepted>> =>
    fleetRequestSingleWithHeaders<FleetUnlinkAccepted>(
      FLEET_INVENTORY_ENDPOINTS.UNLINK_ASSET_ASSOCIATION(associationId),
      { method: 'POST' }
    ),

  getOperationStatus: (
    operationId: string
  ): Promise<FleetSingleResponse<FleetOperationStatusResponse>> =>
    fleetRequestSingle<FleetOperationStatusResponse>(
      FLEET_INVENTORY_ENDPOINTS.OPERATION_BY_ID(operationId),
      { method: 'GET', cache: 'no-store' }
    ),
};
