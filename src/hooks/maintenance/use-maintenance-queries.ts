import { useQueries, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/react-query/query-keys';
import { maintenanceService } from '@/services/maintenance/maintenance-service';
import type { ListMaintenanceActivitiesParams } from '@/types/maintenance';

const DEFAULT_MAINTENANCE_STALE_TIME = 10_000;

export function useMaintenanceActivitiesQuery(
  params: ListMaintenanceActivitiesParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.maintenance.list(params),
    queryFn: () => maintenanceService.listActivities(params),
    enabled,
    staleTime: DEFAULT_MAINTENANCE_STALE_TIME,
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
    })),
  });
}
