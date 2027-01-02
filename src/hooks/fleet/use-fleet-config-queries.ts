import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import {
  FLEET_CATALOG_STALE_TIME_MS,
  FLEET_DEFAULT_STALE_TIME_MS,
} from '@/features/web-dashboard/fleet-management/lib/fleet-constants';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetAgentAuditListParams,
  FleetAuditListParams,
  FleetCatalogListParams,
  FleetConfigurationListParams,
  FleetDiagnosticsParams,
  FleetRevisionListParams,
  FleetTemplateListParams,
} from '@/types/fleet-config';
import type { FleetCursorParams } from '@/types/fleet-inventory';

export * from './use-fleet-rollout-queries';

export function useFleetCatalogComponentsQuery(
  params: FleetCatalogListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.catalog.components(params),
    queryFn: () => fleetConfigService.listCatalogComponents(params),
    enabled,
    staleTime: FLEET_CATALOG_STALE_TIME_MS,
  });
}

export function useFleetTemplateListQuery(
  params: FleetTemplateListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.templates.list(params),
    queryFn: () => fleetConfigService.listTemplates(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetTemplateListQuery(
  params: Omit<FleetTemplateListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.templates.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listTemplates({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetConfigurationListQuery(
  params: FleetConfigurationListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.configurations.list(params),
    queryFn: () => fleetConfigService.listConfigurations(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useFleetConfigurationQuery(configId: string, enabled = true) {
  const normalizedConfigId = configId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.configurations.detail(normalizedConfigId),
    queryFn: () => fleetConfigService.getConfiguration(normalizedConfigId),
    enabled: Boolean(enabled && normalizedConfigId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetConfigurationRevisionsQuery(
  configId: string,
  params: FleetCursorParams = {},
  enabled = true
) {
  const normalizedConfigId = configId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.configurations.revisions(
      normalizedConfigId,
      params
    ),
    queryFn: () =>
      fleetConfigService.listConfigurationRevisions(normalizedConfigId, params),
    enabled: Boolean(enabled && normalizedConfigId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useFleetRevisionListQuery(
  params: FleetRevisionListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.revisions.list(params),
    queryFn: () => fleetConfigService.listRevisions(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetRevisionListQuery(
  params: Omit<FleetRevisionListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.revisions.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listRevisions({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetRevisionQuery(revisionId: string, enabled = true) {
  const normalizedRevisionId = revisionId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.revisions.detail(normalizedRevisionId),
    queryFn: () => fleetConfigService.getRevision(normalizedRevisionId),
    enabled: Boolean(enabled && normalizedRevisionId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetAgentDiagnosticsQuery(
  agentId: string,
  params: FleetDiagnosticsParams = {},
  enabled = true
) {
  const normalizedAgentId = agentId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.diagnostics.byAgent(
      normalizedAgentId,
      params
    ),
    queryFn: () =>
      fleetConfigService.getAgentDiagnostics(normalizedAgentId, params),
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    meta: { suppressErrorToast: true },
  });
}

export function useFleetAuditListQuery(
  params: FleetAuditListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.audit.list(params),
    queryFn: () => fleetConfigService.listAuditEvents(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetAuditListQuery(
  params: Omit<FleetAuditListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.audit.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listAuditEvents({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetAgentAuditListQuery(
  agentId: string,
  params: FleetAgentAuditListParams = {},
  enabled = true
) {
  const normalizedAgentId = agentId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.audit.byAgent(normalizedAgentId, params),
    queryFn: () =>
      fleetConfigService.listAgentAuditEvents(normalizedAgentId, params),
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetAgentAuditListQuery(
  agentId: string,
  params: Omit<FleetAgentAuditListParams, 'cursor'> = {},
  enabled = true
) {
  const normalizedAgentId = agentId.trim();

  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.audit.byAgent(normalizedAgentId, params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listAgentAuditEvents(normalizedAgentId, {
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}
