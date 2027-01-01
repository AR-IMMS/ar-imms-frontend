import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { incidentService } from '@/services/incidents/incident-service';
import type {
  BulkDismissIncidentsRequest,
  CloseIncidentRequest,
  ConfirmIncidentRequest,
  DismissIncidentRequest,
  IncidentDetail,
  OverrideIncidentSeverityRequest,
  PrepareTicketDraftRequest,
  ResolveIncidentRequest,
  SubmitIncidentFeedbackRequest,
} from '@/types/incident';

function syncIncidentDetailCache(detail: IncidentDetail) {
  queryClient.setQueryData(
    queryKeys.incidents.detail(detail.incident_id),
    detail
  );
  void queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
}

export function useConfirmIncidentMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload?: ConfirmIncidentRequest;
      idempotencyKey?: string;
    }) => incidentService.confirmIncident(incidentId, payload, idempotencyKey),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      const investigationDispatched =
        detail.status === 'INVESTIGATING' ||
        Boolean(
          detail.investigation_runs?.some(
            (run) => run.status === 'REQUESTED' || run.status === 'RUNNING'
          )
        );
      toast.success(
        investigationDispatched
          ? `Incident ${detail.incident_id} confirmed — AI SRE investigation dispatched.`
          : `Incident ${detail.incident_id} confirmed (OPEN).`
      );
    },
  });
}

export function useDismissIncidentMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload: DismissIncidentRequest;
      idempotencyKey?: string;
    }) => incidentService.dismissIncident(incidentId, payload, idempotencyKey),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      toast.success(`Incident ${detail.incident_id} dismissed.`);
    },
  });
}

export function useBulkDismissIncidentsMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: BulkDismissIncidentsRequest;
      idempotencyKey?: string;
    }) => incidentService.bulkDismissIncidents(payload, idempotencyKey),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
      if (res.skipped_count > 0) {
        toast.warning(
          `Dismissed ${res.dismissed_count} candidate(s); skipped ${res.skipped_count}.`
        );
      } else {
        toast.success(`Dismissed ${res.dismissed_count} candidate(s).`);
      }
    },
  });
}

export function useOverrideIncidentSeverityMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
    }: {
      incidentId: string;
      payload: OverrideIncidentSeverityRequest;
    }) => incidentService.overrideSeverity(incidentId, payload),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      toast.success(
        `Incident ${detail.incident_id} severity updated to ${detail.severity}.`
      );
    },
  });
}

export function useRetryIncidentInvestigationMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      idempotencyKey,
    }: {
      incidentId: string;
      idempotencyKey?: string;
    }) => incidentService.retryInvestigation(incidentId, idempotencyKey),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      toast.success(
        `AI SRE investigation retry queued for ${detail.incident_id}.`
      );
    },
  });
}

export function useSubmitIncidentFeedbackMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload: SubmitIncidentFeedbackRequest;
      idempotencyKey?: string;
    }) => incidentService.submitFeedback(incidentId, payload, idempotencyKey),
    onSuccess: (ack) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.incidents.detail(ack.incident_id),
      });
      toast.success(
        ack.verified_by_engineer
          ? 'Verified feedback submitted and queued for Qdrant incident_cases.'
          : 'Engineer feedback submitted.'
      );
    },
  });
}

export function usePrepareTicketDraftMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload: PrepareTicketDraftRequest;
      idempotencyKey?: string;
    }) =>
      incidentService.prepareTicketDraft(incidentId, payload, idempotencyKey),
    onSuccess: (draft) => {
      toast.success(
        `Reviewed Ticket Draft ${draft.draft_id} ready for Flow 04 promotion.`
      );
    },
  });
}

export function useResolveIncidentMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload: ResolveIncidentRequest;
      idempotencyKey?: string;
    }) => incidentService.resolveIncident(incidentId, payload, idempotencyKey),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      toast.success(`Incident ${detail.incident_id} marked RESOLVED.`);
    },
  });
}

export function useCloseIncidentMutation() {
  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
      idempotencyKey,
    }: {
      incidentId: string;
      payload?: CloseIncidentRequest;
      idempotencyKey?: string;
    }) => incidentService.closeIncident(incidentId, payload, idempotencyKey),
    onSuccess: (detail) => {
      syncIncidentDetailCache(detail);
      toast.success(`Incident ${detail.incident_id} closed and archived.`);
    },
  });
}
