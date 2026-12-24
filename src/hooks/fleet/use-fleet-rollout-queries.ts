import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import {
  FLEET_ASSIGNMENT_POLL_INTERVAL_MS,
  FLEET_DEFAULT_STALE_TIME_MS,
  FLEET_DEPLOYMENT_POLL_INTERVAL_MS,
} from '@/features/web-dashboard/fleet-management/lib/fleet-constants';
import { isDeploymentInProgress } from '@/features/web-dashboard/fleet-management/lib/fleet-deployment-utils';
import { isFleetAssignmentInProgress } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetDeploymentListParams,
  FleetDeploymentTargetListParams,
  FleetPolicyListParams,
} from '@/types/fleet-rollout';

export function useFleetAgentAssignmentQuery(
  agentId: string,
  enabled = true,
  options?: {
    pollWhileInProgress?: boolean;
    pollIntervalMs?: number;
  }
) {
  const normalizedAgentId = agentId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.assignments.byAgent(normalizedAgentId),
    queryFn: () => fleetConfigService.getAgentAssignment(normalizedAgentId),
    enabled: Boolean(enabled && normalizedAgentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    meta: { suppressErrorToast: true },
    refetchInterval: (query) => {
      if (!options?.pollWhileInProgress) {
        return false;
      }
      const state = query.state.data?.data.state;
      return isFleetAssignmentInProgress(state)
        ? (options.pollIntervalMs ?? FLEET_ASSIGNMENT_POLL_INTERVAL_MS)
        : false;
    },
  });
}

export function useFleetDeploymentListQuery(
  params: FleetDeploymentListParams = {},
  enabled = true,
  options?: {
    pollWhileAnyInProgress?: boolean;
    pollIntervalMs?: number;
  }
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.deployments.list(params),
    queryFn: () => fleetConfigService.listDeployments(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
    refetchInterval: (query) => {
      if (!options?.pollWhileAnyInProgress) {
        return false;
      }
      const hasInProgress = query.state.data?.data.some((deployment) =>
        isDeploymentInProgress(deployment.status)
      );
      return hasInProgress
        ? (options.pollIntervalMs ?? FLEET_DEPLOYMENT_POLL_INTERVAL_MS)
        : false;
    },
  });
}

export function useInfiniteFleetDeploymentListQuery(
  params: Omit<FleetDeploymentListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.deployments.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listDeployments({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetDeploymentQuery(
  deploymentId: string,
  enabled = true,
  options?: {
    refetchInterval?: number | false;
    pollWhileInProgress?: boolean;
    pollIntervalMs?: number;
  }
) {
  const normalizedDeploymentId = deploymentId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.deployments.detail(normalizedDeploymentId),
    queryFn: () => fleetConfigService.getDeployment(normalizedDeploymentId),
    enabled: Boolean(enabled && normalizedDeploymentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    refetchInterval: (query) => {
      if (options?.pollWhileInProgress) {
        return isDeploymentInProgress(query.state.data?.data.status)
          ? (options.pollIntervalMs ?? FLEET_DEPLOYMENT_POLL_INTERVAL_MS)
          : false;
      }
      return options?.refetchInterval ?? false;
    },
  });
}

export function useFleetDeploymentTargetsQuery(
  deploymentId: string,
  params: FleetDeploymentTargetListParams = {},
  enabled = true,
  options?: {
    pollWhileInProgress?: boolean;
    deploymentStatus?: string | null;
    pollIntervalMs?: number;
  }
) {
  const normalizedDeploymentId = deploymentId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.deployments.targets(
      normalizedDeploymentId,
      params
    ),
    queryFn: () =>
      fleetConfigService.listDeploymentTargets(normalizedDeploymentId, params),
    enabled: Boolean(enabled && normalizedDeploymentId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
    refetchInterval: () => {
      if (
        options?.pollWhileInProgress &&
        isDeploymentInProgress(options.deploymentStatus)
      ) {
        return options.pollIntervalMs ?? FLEET_DEPLOYMENT_POLL_INTERVAL_MS;
      }
      return false;
    },
  });
}

export function useFleetPolicyListQuery(
  params: FleetPolicyListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.fleetConfig.policies.list(params),
    queryFn: () => fleetConfigService.listPolicies(params),
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteFleetPolicyListQuery(
  params: Omit<FleetPolicyListParams, 'cursor'> = {},
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.fleetConfig.policies.list(params),
      'infinite',
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      fleetConfigService.listPolicies({
        ...params,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.next_cursor ?? undefined,
    enabled,
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}

export function useFleetPolicyQuery(policyId: string, enabled = true) {
  const normalizedPolicyId = policyId.trim();

  return useQuery({
    queryKey: queryKeys.fleetConfig.policies.detail(normalizedPolicyId),
    queryFn: () => fleetConfigService.getPolicy(normalizedPolicyId),
    enabled: Boolean(enabled && normalizedPolicyId),
    staleTime: FLEET_DEFAULT_STALE_TIME_MS,
  });
}
