import {
  fleetDeleteNoContent,
  fleetGetCursorList,
  fleetRequestSingle,
} from '@/lib/http/fleet-http';
import { FLEET_CONFIG_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCursorListResponse,
  FleetSingleResponse,
} from '@/types/fleet-inventory';
import type {
  FleetAssignRevisionRequest,
  FleetAssignment,
  FleetCreateDeploymentRequest,
  FleetCreatePolicyRequest,
  FleetDeploymentDetail,
  FleetDeploymentListParams,
  FleetDeploymentSummary,
  FleetDeploymentTarget,
  FleetDeploymentTargetListParams,
  FleetDeploymentTargetRollbackResponse,
  FleetPolicyDetail,
  FleetPolicyListParams,
  FleetPolicySummaryItem,
  FleetPolicyUpdateResponse,
  FleetRollbackAssignmentRequest,
  FleetUpdatePolicyRequest,
} from '@/types/fleet-rollout';

export const fleetRolloutService = {
  getAgentAssignment: async (
    agentId: string
  ): Promise<FleetSingleResponse<FleetAssignment> | null> => {
    try {
      return await fleetRequestSingle<FleetAssignment>(
        FLEET_CONFIG_ENDPOINTS.AGENT_ASSIGNMENT(agentId),
        { method: 'GET', cache: 'no-store' }
      );
    } catch (error) {
      if (isApiError(error) && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  assignAgentRevision: (
    agentId: string,
    payload: FleetAssignRevisionRequest,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetAssignment>> =>
    fleetRequestSingle<FleetAssignment>(
      FLEET_CONFIG_ENDPOINTS.AGENT_ASSIGNMENT(agentId),
      {
        method: 'PUT',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  rollbackAgentAssignment: (
    agentId: string,
    payload: FleetRollbackAssignmentRequest = {},
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetAssignment>> =>
    fleetRequestSingle<FleetAssignment>(
      FLEET_CONFIG_ENDPOINTS.AGENT_ASSIGNMENT_ROLLBACK(agentId),
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  releaseManualLock: (
    agentId: string
  ): Promise<FleetSingleResponse<FleetAssignment>> =>
    fleetRequestSingle<FleetAssignment>(
      FLEET_CONFIG_ENDPOINTS.AGENT_ASSIGNMENT_MANUAL_LOCK(agentId),
      { method: 'DELETE' }
    ),

  createDeployment: (
    payload: FleetCreateDeploymentRequest,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetDeploymentSummary>> =>
    fleetRequestSingle<FleetDeploymentSummary>(
      FLEET_CONFIG_ENDPOINTS.DEPLOYMENTS,
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  listDeployments: (
    params: FleetDeploymentListParams = {}
  ): Promise<FleetCursorListResponse<FleetDeploymentSummary>> =>
    fleetGetCursorList<FleetDeploymentSummary>(
      `${FLEET_CONFIG_ENDPOINTS.DEPLOYMENTS}${buildQueryString(params)}`
    ),

  getDeployment: (
    deploymentId: string
  ): Promise<FleetSingleResponse<FleetDeploymentDetail>> =>
    fleetRequestSingle<FleetDeploymentDetail>(
      FLEET_CONFIG_ENDPOINTS.DEPLOYMENT_BY_ID(deploymentId),
      { method: 'GET', cache: 'no-store' }
    ),

  listDeploymentTargets: (
    deploymentId: string,
    params: FleetDeploymentTargetListParams = {}
  ): Promise<FleetCursorListResponse<FleetDeploymentTarget>> =>
    fleetGetCursorList<FleetDeploymentTarget>(
      `${FLEET_CONFIG_ENDPOINTS.DEPLOYMENT_TARGETS(deploymentId)}${buildQueryString(params)}`,
      { cache: 'no-store' }
    ),

  resumeDeployment: (
    deploymentId: string,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetDeploymentDetail>> =>
    fleetRequestSingle<FleetDeploymentDetail>(
      FLEET_CONFIG_ENDPOINTS.DEPLOYMENT_RESUME(deploymentId),
      {
        method: 'POST',
        json: {},
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  cancelDeployment: (
    deploymentId: string,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetDeploymentDetail>> =>
    fleetRequestSingle<FleetDeploymentDetail>(
      FLEET_CONFIG_ENDPOINTS.DEPLOYMENT_CANCEL(deploymentId),
      {
        method: 'POST',
        json: {},
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  rollbackDeploymentTarget: (
    deploymentId: string,
    agentId: string,
    idempotencyKey?: string
  ): Promise<FleetSingleResponse<FleetDeploymentTargetRollbackResponse>> =>
    fleetRequestSingle<FleetDeploymentTargetRollbackResponse>(
      FLEET_CONFIG_ENDPOINTS.DEPLOYMENT_TARGET_ROLLBACK(deploymentId, agentId),
      {
        method: 'POST',
        json: {},
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  createPolicy: (
    payload: FleetCreatePolicyRequest
  ): Promise<FleetSingleResponse<FleetPolicyDetail>> =>
    fleetRequestSingle<FleetPolicyDetail>(FLEET_CONFIG_ENDPOINTS.POLICIES, {
      method: 'POST',
      json: payload,
    }),

  listPolicies: (
    params: FleetPolicyListParams = {}
  ): Promise<FleetCursorListResponse<FleetPolicySummaryItem>> =>
    fleetGetCursorList<FleetPolicySummaryItem>(
      `${FLEET_CONFIG_ENDPOINTS.POLICIES}${buildQueryString(params)}`
    ),

  getPolicy: (
    policyId: string
  ): Promise<FleetSingleResponse<FleetPolicyDetail>> =>
    fleetRequestSingle<FleetPolicyDetail>(
      FLEET_CONFIG_ENDPOINTS.POLICY_BY_ID(policyId),
      { method: 'GET' }
    ),

  updatePolicy: (
    policyId: string,
    payload: FleetUpdatePolicyRequest
  ): Promise<FleetSingleResponse<FleetPolicyUpdateResponse>> =>
    fleetRequestSingle<FleetPolicyUpdateResponse>(
      FLEET_CONFIG_ENDPOINTS.POLICY_BY_ID(policyId),
      {
        method: 'PATCH',
        json: payload,
      }
    ),

  deletePolicy: (policyId: string): Promise<void> =>
    fleetDeleteNoContent(FLEET_CONFIG_ENDPOINTS.POLICY_BY_ID(policyId)),
};
