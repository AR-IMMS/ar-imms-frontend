import {
  fleetDeleteNoContent,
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
  FleetAsyncOperationAccepted,
  FleetCompatibilityCheckRequest,
  FleetCompatibilityCheckResult,
  FleetCreateAssetAssociationRequest,
  FleetCreateInvitationRequest,
  FleetCursorListResponse,
  FleetInvitationResponse,
  FleetOperationStatusResponse,
  FleetSingleResponse,
  FleetSingleResponseWithHeaders,
  FleetUnlinkAgentRequest,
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

  unlinkAgent: (
    agentId: string,
    payload: FleetUnlinkAgentRequest = {},
    idempotencyKey?: string
  ): Promise<FleetSingleResponseWithHeaders<FleetAsyncOperationAccepted>> =>
    fleetRequestSingleWithHeaders<FleetAsyncOperationAccepted>(
      FLEET_INVENTORY_ENDPOINTS.UNLINK_AGENT(agentId),
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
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

  createAssetAssociation: (
    payload: FleetCreateAssetAssociationRequest,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetAssetAssociation>> =>
    fleetRequestSingle<FleetAssetAssociation>(
      FLEET_INVENTORY_ENDPOINTS.ASSET_ASSOCIATIONS,
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  deleteAssetAssociation: (associationId: string): Promise<void> =>
    fleetDeleteNoContent(
      FLEET_INVENTORY_ENDPOINTS.ASSET_ASSOCIATION_BY_ID(associationId)
    ),

  getOperationStatus: (
    operationId: string
  ): Promise<FleetSingleResponse<FleetOperationStatusResponse>> =>
    fleetRequestSingle<FleetOperationStatusResponse>(
      FLEET_INVENTORY_ENDPOINTS.OPERATION_BY_ID(operationId),
      { method: 'GET', cache: 'no-store' }
    ),
};
