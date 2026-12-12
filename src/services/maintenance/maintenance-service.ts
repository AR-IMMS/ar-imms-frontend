import { httpGetList, httpRequestSingle } from '@/lib/http/http-methods';
import { MAINTENANCE_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import {
  extractCursorPage,
  type CursorPageResult,
} from '@/services/incidents/incident-service';
import type {
  AbortMaintenanceActivityRequest,
  CancelMaintenanceActivityRequest,
  CompleteMaintenanceActivityRequest,
  CreateMaintenanceActivityRequest,
  ListMaintenanceActivitiesParams,
  MaintenanceActivity,
  RecordMaintenanceStepRequest,
} from '@/types/maintenance';

const MAINTENANCE_SERVICE_NAME = 'incident' as const;

export const maintenanceService = {
  listActivities: async (
    params: ListMaintenanceActivitiesParams = {}
  ): Promise<CursorPageResult<MaintenanceActivity>> => {
    const qs = buildQueryString(params);
    const res = await httpGetList<MaintenanceActivity>(
      `${MAINTENANCE_ENDPOINTS.ACTIVITIES}${qs}`,
      { service: MAINTENANCE_SERVICE_NAME }
    );
    return extractCursorPage(res.data, res.meta, res.pagination);
  },

  getActivity: (activityId: string): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.ACTIVITY_BY_ID(activityId),
      { service: MAINTENANCE_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => data),

  createActivity: (
    payload: CreateMaintenanceActivityRequest,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(MAINTENANCE_ENDPOINTS.ACTIVITIES, {
      service: MAINTENANCE_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  startActivity: (
    activityId: string,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.START(activityId),
      {
        service: MAINTENANCE_SERVICE_NAME,
        method: 'POST',
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  recordStep: (
    activityId: string,
    stepId: string,
    payload: RecordMaintenanceStepRequest,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.STEP(activityId, stepId),
      {
        service: MAINTENANCE_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  completeActivity: (
    activityId: string,
    payload: CompleteMaintenanceActivityRequest,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.COMPLETE(activityId),
      {
        service: MAINTENANCE_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  abortActivity: (
    activityId: string,
    payload: AbortMaintenanceActivityRequest,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.ABORT(activityId),
      {
        service: MAINTENANCE_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  cancelActivity: (
    activityId: string,
    payload: CancelMaintenanceActivityRequest,
    idempotencyKey?: string
  ): Promise<MaintenanceActivity> =>
    httpRequestSingle<MaintenanceActivity>(
      MAINTENANCE_ENDPOINTS.CANCEL(activityId),
      {
        service: MAINTENANCE_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),
};
