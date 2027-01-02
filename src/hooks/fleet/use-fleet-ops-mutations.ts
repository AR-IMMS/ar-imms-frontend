import { useMutation } from '@tanstack/react-query';
import { isFleetConflictError } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetCaptureSnapshotRequest,
  FleetPreviewProcessorRequest,
  FleetRestartAgentRequest,
} from '@/types/fleet-rollout';

export function useCaptureFleetSnapshotMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      payload,
    }: {
      agentId: string;
      payload: FleetCaptureSnapshotRequest;
    }) => fleetConfigService.captureAgentSnapshot(agentId, payload),
  });
}

export function usePreviewFleetProcessorMutation() {
  return useMutation({
    mutationFn: (payload: FleetPreviewProcessorRequest) =>
      fleetConfigService.previewProcessor(payload),
  });
}

export function useRestartFleetAgentMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      idempotencyKey,
      payload,
    }: {
      agentId: string;
      idempotencyKey?: string;
      payload?: FleetRestartAgentRequest;
    }) => fleetConfigService.restartAgent(agentId, idempotencyKey, payload),
    onSuccess: (_, { agentId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.runtime(agentId),
      });
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === queryKeys.fleetConfig.all[0] &&
          query.queryKey[1] === 'diagnostics' &&
          query.queryKey[2] === agentId,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
    onError: (error, { agentId }) => {
      if (isFleetConflictError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.fleetInventory.agents.runtime(agentId),
        });
      }
    },
  });
}
