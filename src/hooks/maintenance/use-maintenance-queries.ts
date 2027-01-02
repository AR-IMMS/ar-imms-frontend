import { useQueries, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { maintenanceService } from '@/services/maintenance/maintenance-service';
import type { ListMaintenanceActivitiesParams } from '@/types/maintenance';

const DEFAULT_MAINTENANCE_STALE_TIME = 10_000;

/** Returns true when core-backend has not implemented /api/v1/maintenance-activities* yet (404/501). */
export function isMaintenanceApiUnavailable(error: unknown): boolean {
  return isApiError(error) && (error.status === 404 || error.status === 501);
}

export function useMaintenanceActivitiesQuery(
  params: ListMaintenanceActivitiesParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.maintenance.list(params),
    queryFn: () => maintenanceService.listActivities(params),
    enabled,
    staleTime: DEFAULT_MAINTENANCE_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

export function useMaintenanceActivityDetailQuery(
  activityId?: string | null,
  enabled = true
) {
  const normalizedId = activityId?.trim() ?? '';

  return useQuery({
    queryKey: queryKeys.maintenance.detail(normalizedId),
    queryFn: () => maintenanceService.getActivity(normalizedId),
    enabled: enabled && normalizedId.length > 0,
    staleTime: DEFAULT_MAINTENANCE_STALE_TIME,
    meta: { suppressErrorToast: true },
  });
}

export function useMaintenanceActivitiesByIds(
  activityIds: readonly string[],
  enabled = true
) {
  const uniqueIds = Array.from(
    new Set(activityIds.map((id) => id.trim()).filter(Boolean))
  );

  return useQueries({
    queries: uniqueIds.map((activityId) => ({
      queryKey: queryKeys.maintenance.detail(activityId),
      queryFn: () => maintenanceService.getActivity(activityId),
      enabled,
      staleTime: DEFAULT_MAINTENANCE_STALE_TIME,
      meta: { suppressErrorToast: true },
    })),
  });
}
