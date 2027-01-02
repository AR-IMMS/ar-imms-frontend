import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import {
  FLEET_DEFAULT_STALE_TIME_MS,
  FLEET_OPERATION_POLL_INTERVAL_MS,
} from '@/features/web-dashboard/fleet-management/lib/fleet-constants';
import { isTerminalFleetOperationStatus } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type {
  FleetAgent,
  FleetAgentListParams,
  FleetAgentRuntime,
  FleetAssetAssociationListParams,
  FleetInvitationListParams,
  FleetSingleResponse,
} from '@/types/fleet-inventory';

export type FleetQueryRefetchInterval<TData> =
  | number
  | false
  | ((_query: {
      state: {
        data: TData | undefined;
        status: string;
      };
    }) => number | false);

export function useFleetAgentsSummaryQuery(
  enabled = true,
  options?: { refetchInterval?: number | false }
) {
  return useQuery({
    queryKey: queryKeys.fleetInventory.agents.summary,
    queryFn: () => fleetInventoryService.getAgentsSummary(),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    refetchInterval: options?.refetchInterval,
  });
}

export function useFleetAgentListQuery(
  params: FleetAgentListParams = {},
  enabled = true,
  options?: { refetchInterval?: number | false }
) {
  return useQuery({
    queryKey: queryKeys.fleetInventory.agents.list(params),
    queryFn: () => fleetInventoryService.listAgents(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
    refetchInterval: options?.refetchInterval,
  });
}

export function useInfiniteFleetAgentListQuery(
  params: Omit<FleetAgentListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetInventory.agents.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetInventoryService.listAgents({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetAgentQuery(
  agentId: string,
  enabled = true,
  options?: {
    refetchInterval?: FleetQueryRefetchInterval<
      FleetSingleResponse<FleetAgent>
    >;
  }
) {
  const normalizedAgentId = agentId.trim();
  const refetchInterval = options?.refetchInterval;

  return useQuery({
    queryKey: queryKeys.fleetInventory.agents.detail(normalizedAgentId),
    queryFn: () => fleetInventoryService.getAgent(normalizedAgentId),
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    refetchInterval:
      typeof refetchInterval === 'function'
        ? (query) => refetchInterval(query)
        : refetchInterval,
  });
}

export function useFleetAgentRuntimeQuery(
  agentId: string,
  enabled = true,
  options?: {
    refetchInterval?: FleetQueryRefetchInterval<
      FleetSingleResponse<FleetAgentRuntime>
    >;
  }
) {
  const normalizedAgentId = agentId.trim();
  const refetchInterval = options?.refetchInterval;

  return useQuery({
    queryKey: queryKeys.fleetInventory.agents.runtime(normalizedAgentId),
    queryFn: () => fleetInventoryService.getAgentRuntime(normalizedAgentId),
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    refetchInterval:
      typeof refetchInterval === 'function'
        ? (query) => refetchInterval(query)
        : refetchInterval,
  });
}

export function useFleetAssetAssociationListQuery(
  params: FleetAssetAssociationListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetInventory.assetAssociations.list(params),
    queryFn: () => fleetInventoryService.listAssetAssociations(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetAssetAssociationListQuery(
  params: Omit<FleetAssetAssociationListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetInventory.assetAssociations.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetInventoryService.listAssetAssociations({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetAssetAssociationQuery(
  associationId: string,
  enabled = true
) {
  const normalizedAssociationId = associationId.trim();

  return useQuery({
    queryKey: queryKeys.fleetInventory.assetAssociations.detail(
      normalizedAssociationId
    ),
    queryFn: () =>
      fleetInventoryService.getAssetAssociation(normalizedAssociationId),
    enabled: Boolean(enabled && normalizedAssociationId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetInvitationListQuery(
  params: FleetInvitationListParams = {},
  enabled = true,
  options?: { refetchInterval?: number | false }
) {
  return useQuery({
    queryKey: queryKeys.fleetInventory.invitations.list(params),
    queryFn: () => fleetInventoryService.listInvitations(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
    refetchInterval: options?.refetchInterval,
  });
}

export function useFleetOperationStatusQuery(
  operationId: string,
  enabled = true,
  options?: { pollIntervalMs?: number | false }
) {
  const normalizedOperationId = operationId.trim();
  const pollIntervalMs = options?.pollIntervalMs;

  return useQuery({
    queryKey: queryKeys.fleetInventory.operations.detail(normalizedOperationId),
    queryFn: () =>
      fleetInventoryService.getOperationStatus(normalizedOperationId),
    enabled: Boolean(enabled && normalizedOperationId),
    staleTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.data.status;
      if (isTerminalFleetOperationStatus(status)) {
        return false;
      }
      if (pollIntervalMs === false) {
        return false;
      }
      return pollIntervalMs ?? FLEET_OPERATION_POLL_INTERVAL_MS;
    },
  });
}
