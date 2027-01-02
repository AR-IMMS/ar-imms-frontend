import {
  fleetGetCursorList,
  fleetRequestSingle,
  fleetRequestSingleWithHeaders,
  fleetRequestText,
} from '@/lib/http/fleet-http';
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
  FleetAuditExportFormat,
  FleetAuditHashChainVerificationResult,
  FleetAuditListParams,
  FleetCaptureSnapshotRequest,
  FleetDiagnosticsParams,
  FleetPreviewProcessorRequest,
  FleetPreviewProcessorResult,
  FleetRestartAccepted,
  FleetRestartAgentRequest,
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
    payload: FleetRestartAgentRequest = {}
  ): Promise<FleetSingleResponseWithHeaders<FleetRestartAccepted>> =>
    fleetRequestSingleWithHeaders<FleetRestartAccepted>(
      FLEET_CONFIG_ENDPOINTS.AGENT_RESTART(agentId),
      {
        method: 'POST',
        json: payload,
        requireIdempotencyKey: true,
        idempotencyKey,
      }
    ),

  listAuditEvents: (
    params: FleetAuditListParams = {}
  ): Promise<FleetCursorListResponse<FleetAuditEvent>> =>
    fleetGetCursorList<FleetAuditEvent>(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}${buildQueryString(params)}`
    ),

  verifyAuditHashChain: (
    params: Omit<
      FleetAuditListParams,
      'cursor' | 'export' | 'verify_hash_chain'
    > = {}
  ): Promise<FleetSingleResponse<FleetAuditHashChainVerificationResult>> =>
    fleetRequestSingle<FleetAuditHashChainVerificationResult>(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}${buildQueryString({
        ...params,
        verify_hash_chain: 'true',
      })}`,
      { method: 'GET', cache: 'no-store' }
    ),

  exportAuditEvents: (
    format: FleetAuditExportFormat,
    params: Omit<FleetAuditListParams, 'export' | 'verify_hash_chain'> = {}
  ): Promise<string> =>
    fleetRequestText(
      `${FLEET_CONFIG_ENDPOINTS.AUDIT_EVENTS}${buildQueryString({
        ...params,
        export: format,
      })}`,
      { cache: 'no-store' }
    ),

  listAgentAuditEvents: (
    agentId: string,
    params: FleetAgentAuditListParams = {}
  ): Promise<FleetCursorListResponse<FleetAuditEvent>> =>
    fleetGetCursorList<FleetAuditEvent>(
      `${FLEET_CONFIG_ENDPOINTS.AGENT_AUDIT_EVENTS(agentId)}${buildQueryString(params)}`
    ),
};
