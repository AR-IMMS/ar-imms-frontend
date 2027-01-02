import { httpGetList, httpRequestSingle } from '@/lib/http/http-methods';
import {
  INCIDENT_ENDPOINTS,
  MONITORING_ALERT_ENDPOINTS,
} from '@/lib/react-query/api-endpoint';
import buildQueryString from '@/lib/utils/buildQueryString';
import type { MetaResponse, Pagination } from '@/types/api';
import type {
  BulkDismissIncidentsRequest,
  BulkDismissIncidentsResponse,
  CloseIncidentRequest,
  ConfirmIncidentRequest,
  DismissIncidentRequest,
  IncidentDetail,
  IncidentFeedbackAck,
  IncidentSummary,
  IncidentTicketDraft,
  ListIncidentsParams,
  ListNormalizedAlertsParams,
  NormalizedAlert,
  OverrideIncidentSeverityRequest,
  PrepareTicketDraftRequest,
  ResolveIncidentRequest,
  SubmitIncidentFeedbackRequest,
} from '@/types/incident';

const INCIDENT_SERVICE_NAME = 'incident' as const;
const MONITORING_SERVICE_NAME = 'monitoring' as const;

export interface CursorPageResult<T> {
  data: T[];
  meta?: MetaResponse;
  nextCursor: string | null;
}

export function extractCursorPage<T>(
  data: T[],
  meta?: MetaResponse,
  pagination?: Pagination
): CursorPageResult<T> {
  const nextCursor =
    pagination?.type === 'cursor' ? pagination.next_cursor : null;
  return {
    data,
    ...(meta ? { meta } : {}),
    nextCursor,
  };
}

export const incidentService = {
  listIncidents: async (
    params: ListIncidentsParams = {}
  ): Promise<CursorPageResult<IncidentSummary>> => {
    const qs = buildQueryString(params);
    const res = await httpGetList<IncidentSummary>(
      `${INCIDENT_ENDPOINTS.INCIDENTS}${qs}`,
      { service: INCIDENT_SERVICE_NAME }
    );
    return extractCursorPage(res.data, res.meta, res.pagination);
  },

  getIncident: (incidentId: string): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(
      INCIDENT_ENDPOINTS.INCIDENT_BY_ID(incidentId),
      { service: INCIDENT_SERVICE_NAME, method: 'GET' }
    ).then(({ data }) => data),

  confirmIncident: (
    incidentId: string,
    payload: ConfirmIncidentRequest = {},
    idempotencyKey?: string
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(INCIDENT_ENDPOINTS.CONFIRM(incidentId), {
      service: INCIDENT_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  dismissIncident: (
    incidentId: string,
    payload: DismissIncidentRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(INCIDENT_ENDPOINTS.DISMISS(incidentId), {
      service: INCIDENT_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  bulkDismissIncidents: (
    payload: BulkDismissIncidentsRequest,
    idempotencyKey?: string
  ): Promise<BulkDismissIncidentsResponse> =>
    httpRequestSingle<BulkDismissIncidentsResponse>(
      INCIDENT_ENDPOINTS.BULK_DISMISS,
      {
        service: INCIDENT_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  overrideSeverity: (
    incidentId: string,
    payload: OverrideIncidentSeverityRequest
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(INCIDENT_ENDPOINTS.SEVERITY(incidentId), {
      service: INCIDENT_SERVICE_NAME,
      method: 'PATCH',
      json: payload,
    }).then(({ data }) => data),

  retryInvestigation: (
    incidentId: string,
    idempotencyKey?: string
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(
      INCIDENT_ENDPOINTS.INVESTIGATE(incidentId),
      {
        service: INCIDENT_SERVICE_NAME,
        method: 'POST',
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  submitFeedback: (
    incidentId: string,
    payload: SubmitIncidentFeedbackRequest,
    idempotencyKey?: string
  ): Promise<IncidentFeedbackAck> =>
    httpRequestSingle<IncidentFeedbackAck>(
      INCIDENT_ENDPOINTS.FEEDBACK(incidentId),
      {
        service: INCIDENT_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  prepareTicketDraft: (
    incidentId: string,
    payload: PrepareTicketDraftRequest,
    idempotencyKey?: string
  ): Promise<IncidentTicketDraft> =>
    httpRequestSingle<IncidentTicketDraft>(
      INCIDENT_ENDPOINTS.TICKET_DRAFT(incidentId),
      {
        service: INCIDENT_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  resolveIncident: (
    incidentId: string,
    payload: ResolveIncidentRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(INCIDENT_ENDPOINTS.RESOLVE(incidentId), {
      service: INCIDENT_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  closeIncident: (
    incidentId: string,
    payload: CloseIncidentRequest = {},
    idempotencyKey?: string
  ): Promise<IncidentDetail> =>
    httpRequestSingle<IncidentDetail>(INCIDENT_ENDPOINTS.CLOSE(incidentId), {
      service: INCIDENT_SERVICE_NAME,
      method: 'POST',
      json: payload,
      idempotencyKey,
      retry: { limit: 0 },
    }).then(({ data }) => data),

  listNormalizedAlerts: async (
    params: ListNormalizedAlertsParams = {}
  ): Promise<CursorPageResult<NormalizedAlert>> => {
    const qs = buildQueryString(params);
    const res = await httpGetList<NormalizedAlert>(
      `${MONITORING_ALERT_ENDPOINTS.ALERTS}${qs}`,
      { service: MONITORING_SERVICE_NAME }
    );
    return extractCursorPage(res.data, res.meta, res.pagination);
  },
};
