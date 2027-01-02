import {
  httpGetList,
  httpGetSingle,
  httpRequestSingle,
} from '@/lib/http/http-methods';
import { SCHEDULING_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import {
  extractCursorPage,
  type CursorPageResult,
} from '@/services/incidents/incident-service';
import type {
  MaintenanceWindowSummary,
  RequestScheduleProposalRequest,
  ScheduleProposalSummary,
} from '@/types/scheduling';

const SCHEDULING_SERVICE_NAME = 'incident' as const;

export const schedulingService = {
  listActiveWindows: async (
    pageSize = 20
  ): Promise<CursorPageResult<MaintenanceWindowSummary>> => {
    const res = await httpGetList<MaintenanceWindowSummary>(
      `${SCHEDULING_ENDPOINTS.WINDOWS}?status=ACTIVE&page_size=${pageSize}`,
      { service: SCHEDULING_SERVICE_NAME }
    );
    return extractCursorPage(res.data, res.meta, res.pagination);
  },

  listPendingProposals: async (
    pageSize = 20
  ): Promise<CursorPageResult<ScheduleProposalSummary>> => {
    const res = await httpGetList<ScheduleProposalSummary>(
      `${SCHEDULING_ENDPOINTS.PROPOSALS}?status=PROPOSED&page_size=${pageSize}`,
      { service: SCHEDULING_SERVICE_NAME }
    );
    return extractCursorPage(res.data, res.meta, res.pagination);
  },

  requestProposal: (
    payload: RequestScheduleProposalRequest,
    idempotencyKey?: string
  ): Promise<ScheduleProposalSummary> =>
    httpRequestSingle<ScheduleProposalSummary>(
      SCHEDULING_ENDPOINTS.REQUEST_PROPOSAL,
      {
        service: SCHEDULING_SERVICE_NAME,
        method: 'POST',
        json: payload,
        idempotencyKey,
        retry: { limit: 0 },
      }
    ).then(({ data }) => data),

  getProposal: (proposalId: string): Promise<ScheduleProposalSummary> =>
    httpGetSingle<ScheduleProposalSummary>(
      SCHEDULING_ENDPOINTS.PROPOSAL_BY_ID(proposalId),
      { service: SCHEDULING_SERVICE_NAME }
    ).then(({ data }) => data),
};
