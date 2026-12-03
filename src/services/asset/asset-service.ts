import {
  httpGetList,
  httpGetSingle,
  httpPatchSingle,
  httpPostSingle,
} from '@/lib/http/http-methods';
import { ASSET_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type {
  RackTopologyResult,
  AssetSummary,
  RackEntity,
  NodeEntity,
  PendingAssignmentNodeView,
  CreateRackRequestDto,
  UpdateRackRequestDto,
  AssignNodeToRackRequestDto,
  NodeContextResult,
  UpdateNodeRequestDto,
  CreateMarkerRequestDto,
  MarkerEntity,
  MarkerResolutionResult,
} from '@/types/assets';

const ASSET_SERVICE_NAME = 'asset';

export const assetService = {
  // --- Queries ---
  getTopologyTree: (): Promise<RackTopologyResult[]> =>
    httpGetList<RackTopologyResult>(ASSET_ENDPOINTS.TOPOLOGY_TREE, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  getRackTopology: (rackId: string): Promise<RackTopologyResult> =>
    httpGetSingle<RackTopologyResult>(ASSET_ENDPOINTS.RACK_TOPOLOGY(rackId), {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  getNodeContext: (nodeId: string): Promise<NodeContextResult> =>
    httpGetSingle<NodeContextResult>(ASSET_ENDPOINTS.NODE_CONTEXT(nodeId), {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  getAssetByCode: (code: string): Promise<AssetSummary> =>
    httpGetSingle<AssetSummary>(ASSET_ENDPOINTS.ASSET_BY_CODE(code), {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  getPendingAssignmentNodes: (): Promise<PendingAssignmentNodeView[]> =>
    httpGetList<PendingAssignmentNodeView>(
      ASSET_ENDPOINTS.PENDING_ASSIGNMENT_NODES,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  searchAssets: (params?: {
    q?: string;
    type?: string;
  }): Promise<AssetSummary[]> => {
    const queryString = params ? buildQueryString(params) : '';
    return httpGetList<AssetSummary>(
      `${ASSET_ENDPOINTS.SEARCH_ASSETS}${queryString}`,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data);
  },

  // --- Admin Topology - Racks ---
  createRack: (payload: CreateRackRequestDto): Promise<RackEntity> =>
    httpPostSingle<RackEntity>(ASSET_ENDPOINTS.ADMIN_RACKS, payload, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  updateRack: (
    rackId: string,
    payload: UpdateRackRequestDto
  ): Promise<RackEntity> =>
    httpPatchSingle<RackEntity>(
      ASSET_ENDPOINTS.ADMIN_RACK_BY_ID(rackId),
      payload,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  activateRack: (rackId: string): Promise<RackEntity> =>
    httpPostSingle<RackEntity>(
      ASSET_ENDPOINTS.ACTIVATE_RACK(rackId),
      undefined,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  retireRack: (rackId: string): Promise<RackEntity> =>
    httpPostSingle<RackEntity>(ASSET_ENDPOINTS.RETIRE_RACK(rackId), undefined, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  // --- Admin Topology - Nodes ---

  updateNode: (
    nodeId: string,
    payload: UpdateNodeRequestDto
  ): Promise<NodeEntity> =>
    httpPatchSingle<NodeEntity>(
      ASSET_ENDPOINTS.ADMIN_NODE_BY_ID(nodeId),
      payload,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  assignNode: (
    nodeId: string,
    payload: AssignNodeToRackRequestDto
  ): Promise<NodeEntity> =>
    httpPostSingle<NodeEntity>(ASSET_ENDPOINTS.ASSIGN_RACK(nodeId), payload, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  activateNode: (nodeId: string): Promise<NodeEntity> =>
    httpPostSingle<NodeEntity>(
      ASSET_ENDPOINTS.ACTIVATE_NODE(nodeId),
      undefined,
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  retireNode: (nodeId: string): Promise<NodeEntity> =>
    httpPostSingle<NodeEntity>(ASSET_ENDPOINTS.RETIRE_NODE(nodeId), undefined, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),

  // --- Admin Markers ---
  resolveMarker: (markerCode: string): Promise<MarkerResolutionResult> =>
    httpGetSingle<MarkerResolutionResult>(
      ASSET_ENDPOINTS.RESOLVE_MARKER(markerCode),
      { service: ASSET_SERVICE_NAME }
    ).then(({ data }) => data),

  createMarker: (payload: CreateMarkerRequestDto): Promise<MarkerEntity> =>
    httpPostSingle<MarkerEntity>(ASSET_ENDPOINTS.ADMIN_MARKERS, payload, {
      service: ASSET_SERVICE_NAME,
    }).then(({ data }) => data),
};
