import type {
  ListIncidentsParams,
  ListNormalizedAlertsParams,
} from '@/types/incident';
import type { ListMaintenanceActivitiesParams } from '@/types/maintenance';
import type { AssetGraphSnapshotParams } from '@/types/asset-graph';
import type { RoomStatus } from '@/types/asset-topology';
import type { IamListUsersParams } from '@/types/iam';
import type { ListTicketsParams } from '@/types/ticket';
import type {
  AssetApiListParams,
  AssetApiModelListParams,
  AssetApiRackListParams,
} from '@/types/assets';
import type {
  FleetAgentAuditListParams,
  FleetAuditListParams,
  FleetCatalogListParams,
  FleetConfigurationListParams,
  FleetDeploymentListParams,
  FleetDeploymentTargetListParams,
  FleetDiagnosticsParams,
  FleetPolicyListParams,
  FleetRevisionListParams,
  FleetTemplateListParams,
} from '@/types/fleet-config';
import type {
  FleetAgentListParams,
  FleetAssetAssociationListParams,
  FleetInvitationListParams,
} from '@/types/fleet-inventory';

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
  tickets: {
    all: ['tickets'] as const,
    list: (actor?: string, params?: ListTicketsParams) =>
      ['tickets', 'list', actor, params] as const,
    detail: (actor?: string, id?: number) =>
      ['tickets', 'detail', actor, id] as const,
    articles: (actor?: string, id?: number) =>
      ['tickets', 'articles', actor, id] as const,
    links: (actor?: string, id?: number) =>
      ['tickets', 'links', actor, id] as const,
    owner: (actor?: string, id?: number, version?: string) =>
      ['tickets', 'owner', actor, id, version] as const,
    assets: (actor?: string) => ['tickets', 'assets', actor] as const,
  },
  incidents: {
    all: ['incidents'] as const,
    list: (params: ListIncidentsParams = {}) =>
      ['incidents', 'list', params] as const,
    detail: (incidentId: string) =>
      ['incidents', 'detail', incidentId] as const,
  },
  monitoringAlerts: {
    all: ['monitoring-alerts'] as const,
    list: (params: ListNormalizedAlertsParams = {}) =>
      ['monitoring-alerts', 'list', params] as const,
  },
  aiChat: {
    all: ['ai-chat'] as const,
    sessions: () => ['ai-chat', 'sessions'] as const,
    run: (runId: string) => ['ai-chat', 'run', runId] as const,
  },
  scheduling: {
    all: ['scheduling'] as const,
    activeWindows: () => ['scheduling', 'windows', 'active'] as const,
    pendingProposals: () => ['scheduling', 'proposals', 'pending'] as const,
    proposal: (proposalId: string) =>
      ['scheduling', 'proposal', proposalId] as const,
  },
  maintenance: {
    all: ['maintenance'] as const,
    list: (params: ListMaintenanceActivitiesParams = {}) =>
      ['maintenance', 'list', params] as const,
    detail: (activityId: string) =>
      ['maintenance', 'detail', activityId] as const,
  },
  assetGraph: {
    all: ['asset-graph'] as const,
    snapshot: (params: AssetGraphSnapshotParams = {}) =>
      ['asset-graph', 'snapshot', params] as const,
    blastRadius: (assetRef: string, depth = 2) =>
      ['asset-graph', 'blast-radius', assetRef, depth] as const,
  },
  fleetInventory: {
    all: ['fleet-inventory'] as const,
    agents: {
      all: ['fleet-inventory', 'agents'] as const,
      summary: ['fleet-inventory', 'agents', 'summary'] as const,
      list: (params: FleetAgentListParams = {}) =>
        ['fleet-inventory', 'agents', 'list', params] as const,
      detail: (agentId: string) =>
        ['fleet-inventory', 'agents', 'detail', agentId] as const,
      runtime: (agentId: string) =>
        ['fleet-inventory', 'agents', 'runtime', agentId] as const,
    },
    assetAssociations: {
      all: ['fleet-inventory', 'asset-associations'] as const,
      list: (params: FleetAssetAssociationListParams = {}) =>
        ['fleet-inventory', 'asset-associations', 'list', params] as const,
      detail: (associationId: string) =>
        [
          'fleet-inventory',
          'asset-associations',
          'detail',
          associationId,
        ] as const,
    },
    operations: {
      all: ['fleet-inventory', 'operations'] as const,
      detail: (operationId: string) =>
        ['fleet-inventory', 'operations', 'detail', operationId] as const,
    },
    invitations: {
      all: ['fleet-inventory', 'invitations'] as const,
      list: (params: FleetInvitationListParams = {}) =>
        ['fleet-inventory', 'invitations', 'list', params] as const,
    },
  },
  fleetConfig: {
    all: ['fleet-config'] as const,
    catalog: {
      components: (params: FleetCatalogListParams = {}) =>
        ['fleet-config', 'catalog', 'components', params] as const,
    },
    templates: {
      all: ['fleet-config', 'templates'] as const,
      list: (params: FleetTemplateListParams = {}) =>
        ['fleet-config', 'templates', 'list', params] as const,
    },
    configurations: {
      all: ['fleet-config', 'configurations'] as const,
      list: (params: FleetConfigurationListParams = {}) =>
        ['fleet-config', 'configurations', 'list', params] as const,
      detail: (configId: string) =>
        ['fleet-config', 'configurations', 'detail', configId] as const,
      revisions: (configId: string, params: FleetRevisionListParams = {}) =>
        [
          'fleet-config',
          'configurations',
          'detail',
          configId,
          'revisions',
          params,
        ] as const,
    },
    revisions: {
      all: ['fleet-config', 'revisions'] as const,
      list: (params: FleetRevisionListParams = {}) =>
        ['fleet-config', 'revisions', 'list', params] as const,
      detail: (revisionId: string) =>
        ['fleet-config', 'revisions', 'detail', revisionId] as const,
    },
    assignments: {
      all: ['fleet-config', 'assignments'] as const,
      byAgent: (agentId: string) =>
        ['fleet-config', 'assignments', 'agent', agentId] as const,
    },
    deployments: {
      all: ['fleet-config', 'deployments'] as const,
      list: (params: FleetDeploymentListParams = {}) =>
        ['fleet-config', 'deployments', 'list', params] as const,
      detail: (deploymentId: string) =>
        ['fleet-config', 'deployments', 'detail', deploymentId] as const,
      targets: (
        deploymentId: string,
        params: FleetDeploymentTargetListParams = {}
      ) =>
        [
          'fleet-config',
          'deployments',
          'detail',
          deploymentId,
          'targets',
          params,
        ] as const,
    },
    policies: {
      all: ['fleet-config', 'policies'] as const,
      list: (params: FleetPolicyListParams = {}) =>
        ['fleet-config', 'policies', 'list', params] as const,
      detail: (policyId: string) =>
        ['fleet-config', 'policies', 'detail', policyId] as const,
    },
    diagnostics: {
      byAgent: (agentId: string, params: FleetDiagnosticsParams = {}) =>
        ['fleet-config', 'diagnostics', agentId, params] as const,
    },
    audit: {
      all: ['fleet-config', 'audit'] as const,
      list: (params: FleetAuditListParams = {}) =>
        ['fleet-config', 'audit', 'list', params] as const,
      byAgent: (agentId: string, params: FleetAgentAuditListParams = {}) =>
        ['fleet-config', 'audit', 'agent', agentId, params] as const,
    },
  },
} as const;
