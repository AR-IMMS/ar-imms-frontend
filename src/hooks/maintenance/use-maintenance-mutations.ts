import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { maintenanceService } from '@/services/maintenance/maintenance-service';
import type {
  AbortMaintenanceActivityRequest,
  CancelMaintenanceActivityRequest,
  CompleteMaintenanceActivityRequest,
  CreateMaintenanceActivityRequest,
  MaintenanceActivity,
  RecordMaintenanceStepRequest,
} from '@/types/maintenance';

function syncMaintenanceCache(activity: MaintenanceActivity) {
  queryClient.setQueryData(
    queryKeys.maintenance.detail(activity.activity_id),
    activity
  );
  void queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
  if (activity.incident_id) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.incidents.all,
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.incidents.detail(activity.incident_id),
    });
  }
  if (activity.requires_asset_lock) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.asset.assets.all,
    });
  }
}

export function useCreateMaintenanceActivityMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateMaintenanceActivityRequest;
      idempotencyKey?: string;
    }) => maintenanceService.createActivity(payload, idempotencyKey),
    onSuccess: (activity) => {
      syncMaintenanceCache(activity);
      toast.success(`Maintenance Activity ${activity.activity_id} created.`);
    },
  });
}

export function useStartMaintenanceActivityMutation() {
  return useMutation({
    mutationFn: ({
      activityId,
      idempotencyKey,
    }: {
      activityId: string;
      idempotencyKey?: string;
    }) => maintenanceService.startActivity(activityId, idempotencyKey),
    onSuccess: (activity) => {
      syncMaintenanceCache(activity);
      toast.success(`Maintenance Activity ${activity.activity_id} started.`);
    },
  });
}

export function useRecordMaintenanceStepMutation() {
  return useMutation({
    mutationFn: ({
      activityId,
      stepId,
      payload,
    }: {
      activityId: string;
      stepId: string;
      payload: RecordMaintenanceStepRequest;
    }) => maintenanceService.recordStep(activityId, stepId, payload),
    onSuccess: (activity, vars) => {
      syncMaintenanceCache(activity);
      toast.success(`Step ${vars.stepId} recorded as ${vars.payload.status}.`);
    },
  });
}

export function useCompleteMaintenanceActivityMutation() {
  return useMutation({
    mutationFn: ({
      activityId,
      payload,
      idempotencyKey,
    }: {
      activityId: string;
      payload: CompleteMaintenanceActivityRequest;
      idempotencyKey?: string;
    }) =>
      maintenanceService.completeActivity(activityId, payload, idempotencyKey),
    onSuccess: (activity) => {
      syncMaintenanceCache(activity);
      toast.success(
        `Maintenance Activity ${activity.activity_id} completed (${activity.outcome ?? 'COMPLETED'}).`
      );
    },
  });
}

export function useAbortMaintenanceActivityMutation() {
  return useMutation({
    mutationFn: ({
      activityId,
      payload,
      idempotencyKey,
    }: {
      activityId: string;
      payload: AbortMaintenanceActivityRequest;
      idempotencyKey?: string;
    }) => maintenanceService.abortActivity(activityId, payload, idempotencyKey),
    onSuccess: (activity) => {
      syncMaintenanceCache(activity);
      toast.success(`Maintenance Activity ${activity.activity_id} aborted.`);
    },
  });
}

export function useCancelMaintenanceActivityMutation() {
  return useMutation({
    mutationFn: ({
      activityId,
      payload,
      idempotencyKey,
    }: {
      activityId: string;
      payload: CancelMaintenanceActivityRequest;
      idempotencyKey?: string;
    }) =>
      maintenanceService.cancelActivity(activityId, payload, idempotencyKey),
    onSuccess: (activity) => {
      syncMaintenanceCache(activity);
      toast.success(`Maintenance Activity ${activity.activity_id} cancelled.`);
    },
  });
}
