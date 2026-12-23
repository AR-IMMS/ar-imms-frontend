import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/react-query/query-keys';
import { incidentService } from '@/services/incidents/incident-service';
import type {
  ListIncidentsParams,
  ListNormalizedAlertsParams,
} from '@/types/incident';

const DEFAULT_INCIDENT_STALE_TIME = 10_000;

export function useIncidentsQuery(
  params: ListIncidentsParams = {},
  enabled = true,
  refetchInterval?: number | false
) {
  return useQuery({
    queryKey: queryKeys.incidents.list(params),
    queryFn: () => incidentService.listIncidents(params),
    enabled,
    staleTime: DEFAULT_INCIDENT_STALE_TIME,
    refetchInterval,
  });
}

export function useIncidentDetailQuery(
  incidentId?: string | null,
  enabled = true,
  refetchInterval?: number | false
) {
  const normalizedIncidentId = incidentId?.trim() ?? '';

  return useQuery({
    queryKey: queryKeys.incidents.detail(normalizedIncidentId),
    queryFn: () => incidentService.getIncident(normalizedIncidentId),
    enabled: enabled && normalizedIncidentId.length > 0,
    staleTime: DEFAULT_INCIDENT_STALE_TIME,
    refetchInterval,
  });
}

export function useNormalizedAlertsQuery(
  params: ListNormalizedAlertsParams = {},
  enabled = true,
  refetchInterval?: number | false,
  suppressErrorToast = false
) {
  return useQuery({
    queryKey: queryKeys.monitoringAlerts.list(params),
    queryFn: () => incidentService.listNormalizedAlerts(params),
    enabled,
    staleTime: DEFAULT_INCIDENT_STALE_TIME,
    refetchInterval,
    ...(suppressErrorToast ? { meta: { suppressErrorToast: true } } : {}),
  });
}
