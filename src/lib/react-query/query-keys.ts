import type { RoomStatus } from '@/types/asset-topology';
import type { IamListUsersParams } from '@/types/iam';
import type { ListTicketsParams } from '@/types/ticket';
import type {
  AssetApiListParams,
  AssetApiModelListParams,
  AssetApiNodeLifecycleOpsParams,
  AssetApiRackListParams,
} from '@/types/assets';

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    currentUser: () => ['auth', 'current-user'] as const,
  },
  identity: {
    all: ['identity'] as const,
    roles: () => ['identity', 'roles'] as const,
    permissions: () => ['identity', 'permissions'] as const,
    users: {
      all: ['identity', 'users'] as const,
      list: (params: IamListUsersParams) =>
        ['identity', 'users', 'list', params] as const,
      technicians: () => ['identity', 'users', 'technicians'] as const,
      detailById: (userId: string) =>
        ['identity', 'users', 'detail', userId] as const,
    },
  },
  asset: {
    all: ['asset'] as const,
    models: (params: AssetApiModelListParams = {}) =>
      ['asset', 'models', params] as const,
    assets: {
      all: ['asset', 'assets'] as const,
      list: (params: AssetApiListParams = {}) =>
        ['asset', 'assets', 'list', params] as const,
      detail: (assetId: string) =>
        ['asset', 'assets', 'detail', assetId] as const,
      qr: (assetId: string) => ['asset', 'assets', 'qr', assetId] as const,
      placementHistory: (assetId: string) =>
        ['asset', 'assets', 'placement-history', assetId] as const,
    },
    racks: {
      all: ['asset', 'racks'] as const,
      list: (params: AssetApiRackListParams = {}) =>
        ['asset', 'racks', 'list', params] as const,
      detail: (rackId: string) => ['asset', 'racks', 'detail', rackId] as const,
      qr: (rackId: string) => ['asset', 'racks', 'qr', rackId] as const,
      locationHistory: (rackId: string) =>
        ['asset', 'racks', 'location-history', rackId] as const,
    },
    nodeLifecycleOperationsAll: ['asset', 'node-lifecycle-operations'] as const,
    nodeLifecycleOperations: (params: AssetApiNodeLifecycleOpsParams = {}) =>
      ['asset', 'node-lifecycle-operations', params] as const,
    qrResolutions: ['asset', 'qr', 'resolution'] as const,
    qrResolution: (value: string) =>
      ['asset', 'qr', 'resolution', value] as const,
    topologyTree: () => ['asset', 'topology'] as const,
    rackTopology: (rackId: string) =>
      ['asset', 'topology', 'rack', rackId] as const,
    nodeContext: (nodeId: string) =>
      ['asset', 'node', 'context', nodeId] as const,
    assetByCode: (code: string) => ['asset', 'detail', 'code', code] as const,
    resolveMarker: (markerCode: string) =>
      ['asset', 'marker', 'resolve', markerCode] as const,
    search: (params?: { q?: string; type?: string }) =>
      ['asset', 'search', params ?? {}] as const,
    pendingAssignmentNodes: () =>
      ['asset', 'pending-assignment-nodes'] as const,
  },
  assetTopology: {
    all: ['asset-topology'] as const,
    defaultDataCenter: () =>
      ['asset-topology', 'data-center', 'default'] as const,
    siteLists: (dataCenterId: string) =>
      ['asset-topology', 'sites', dataCenterId] as const,
    sites: (dataCenterId: string, search?: string) =>
      ['asset-topology', 'sites', dataCenterId, search ?? ''] as const,
    site: (siteId: string) => ['asset-topology', 'site', siteId] as const,
    roomLists: (siteId: string) => ['asset-topology', 'rooms', siteId] as const,
    rooms: (siteId: string, search?: string, status?: RoomStatus) =>
      [
        'asset-topology',
        'rooms',
        siteId,
        search ?? '',
        status ?? 'ACTIVE',
      ] as const,
    room: (roomId: string) => ['asset-topology', 'room', roomId] as const,
    roomMap: (roomId: string) =>
      ['asset-topology', 'room', roomId, 'map'] as const,
  },
  monitoring: {
    all: ['monitoring'] as const,
    racks: {
      all: ['monitoring', 'racks'] as const,
      overview: (rackId: string) =>
        ['monitoring', 'racks', 'overview', rackId] as const,
    },
    nodes: {
      all: ['monitoring', 'nodes'] as const,
      overview: (nodeCode: string) =>
        ['monitoring', 'nodes', 'overview', nodeCode] as const,
      metrics: (nodeCode: string, params?: Record<string, unknown>) =>
        ['monitoring', 'nodes', 'metrics', nodeCode, params ?? {}] as const,
    },
  },
  tickets: {
    all: ['tickets'] as const,
    lists: () => ['tickets', 'list'] as const,
    list: (params?: ListTicketsParams) =>
      ['tickets', 'list', params ?? {}] as const,
    myList: (params?: ListTicketsParams) =>
      ['tickets', 'list', 'me', params ?? {}] as const,
    detail: (ticketId: string) => ['tickets', 'detail', ticketId] as const,
    evidence: (ticketId: string) =>
      ['tickets', 'detail', ticketId, 'evidence'] as const,
  },
  incidents: {
    all: ['incidents'] as const,
    detail: (incidentId: string) =>
      ['incidents', 'detail', incidentId] as const,
  },
} as const;
