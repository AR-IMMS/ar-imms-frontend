import {
  fleetGetCursorList,
  fleetRequestSingle,
  fleetRequestSingleWithHeaders,
} from '@/lib/http/fleet-http';
import { requestRawResponse } from '@/lib/http/http-wrapper';
import { FLEET_CONFIG_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  FleetCursorListResponse,
  FleetSingleResponse,
  FleetSingleResponseWithHeaders,
} from '@/types/fleet-inventory';
import type {
  FleetAgentAuditListParams,
  FleetAgentDiagnostics,
  FleetAuditEvent,
  FleetAuditHashChainVerification,
  FleetAuditListParams,
  FleetCaptureSnapshotRequest,
  FleetDiagnosticsParams,
  FleetPreviewProcessorRequest,
  FleetPreviewProcessorResult,
  FleetRestartAccepted,
  FleetRestartRequest,
  FleetSnapshotResult,
} from '@/types/fleet-rollout';

export const fleetOpsService = {
  getAgentDiagnostics: (
    agentId: string,
    params: FleetDiagnosticsParams = {}
  ): Promise<FleetSingleResponse<FleetAgentDiagnostics>> =>
    fleetRequestSingle<FleetAgentDiagnostics>(
      `${FLEET_CONFIG_ENDPOINTS.AGENT_DIAGNOSTICS(agentId)}${buildQueryString(params)}`,
      { method: 'GET', cache: 'no-store' }
    ),

  captureAgentSnapshot: (
    agentId: string,
    payload: FleetCaptureSnapshotRequest
  ): Promise<FleetSingleResponse<FleetSnapshotResult>> =>
    fleetRequestSingle<FleetSnapshotResult>(
      FLEET_CONFIG_ENDPOINTS.AGENT_SNAPSHOTS(agentId),
      {
        method: 'POST',
        json: payload,
      }
    ),

  previewProcessor: (
    payload: FleetPreviewProcessorRequest
  ): Promise<FleetSingleResponse<FleetPreviewProcessorResult>> =>
    fleetRequestSingle<FleetPreviewProcessorResult>(
      FLEET_CONFIG_ENDPOINTS.PREVIEW,
      {
        method: 'POST',
        json: payload,
      }
    ),

  restartAgent: (
    agentId: string,
    idempotencyKey?: string,
    payload?: FleetRestartRequest
  ): Promise<FleetSingleResponseWithHeaders<FleetRestartAccepted>> =>
    fleetRequestSingleWithHeaders<FleetRestartAccepted>(
      FLEET_CONFIG_ENDPOINTS.AGENT_RESTART(agentId),
      {
        method: 'POST',
        requireIdempotencyKey: true,
        idempotencyKey,
        ...(payload ? { json: payload } : {}),
      }
    ),

  listAuditEvents: (
    params: FleetAuditListParams = {}
  ): Promise<FleetCursorListResponse<FleetAuditEvent>> =>
    fleetGetCursorList<FleetAuditEvent>(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}${buildQueryString(params)}`
    ),

  listAgentAuditEvents: (
    agentId: string,
    params: FleetAgentAuditListParams = {}
  ): Promise<FleetCursorListResponse<FleetAuditEvent>> =>
    fleetGetCursorList<FleetAuditEvent>(
      `${FLEET_CONFIG_ENDPOINTS.AGENT_AUDIT_EVENTS(agentId)}${buildQueryString(params)}`
    ),

  verifyAuditHashChain: (): Promise<
    FleetSingleResponse<FleetAuditHashChainVerification>
  > =>
    fleetRequestSingle<FleetAuditHashChainVerification>(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}?verify_hash_chain=true`,
      { method: 'GET', cache: 'no-store' }
    ),

  exportAuditEvents: async (
    format: 'ndjson' | 'cef',
    params: FleetAuditListParams = {}
  ): Promise<string> => {
    const response = await requestRawResponse(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}${buildQueryString({ ...params, export: format })}`,
      { service: 'fleet', method: 'GET', cache: 'no-store' }
    );
    return response.text();
  },
};
