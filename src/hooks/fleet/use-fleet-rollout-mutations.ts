import { useMutation } from '@tanstack/react-query';
import { isFleetConflictError } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetAssignRevisionRequest,
  FleetCreateDeploymentRequest,
  FleetCreatePolicyRequest,
  FleetRollbackAssignmentRequest,
  FleetUpdatePolicyRequest,
} from '@/types/fleet-rollout';

function invalidateAgentAssignmentState(agentId: string) {
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetConfig.assignments.byAgent(agentId),
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetInventory.agents.detail(agentId),
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetInventory.agents.summary,
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.fleetConfig.audit.all,
  });
}

export function useAssignFleetRevisionMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      payload,
      idempotencyKey,
    }: {
      agentId: string;
      payload: FleetAssignRevisionRequest;
      idempotencyKey?: string;
    }) =>
      fleetConfigService.assignAgentRevision(agentId, payload, idempotencyKey),
    onSuccess: (_, { agentId }) => invalidateAgentAssignmentState(agentId),
    onError: (error, { agentId }) => {
      if (isFleetConflictError(error)) {
        invalidateAgentAssignmentState(agentId);
      }
    },
  });
}

export function useRollbackFleetAssignmentMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      payload,
      idempotencyKey,
    }: {
      agentId: string;
      payload?: FleetRollbackAssignmentRequest;
      idempotencyKey?: string;
    }) =>
      fleetConfigService.rollbackAgentAssignment(
        agentId,
        payload,
        idempotencyKey
      ),
    onSuccess: (_, { agentId }) => invalidateAgentAssignmentState(agentId),
    onError: (error, { agentId }) => {
      if (isFleetConflictError(error)) {
        invalidateAgentAssignmentState(agentId);
      }
    },
  });
}

export function useReleaseFleetManualLockMutation() {
  return useMutation({
    mutationFn: (agentId: string) =>
      fleetConfigService.releaseManualLock(agentId),
    onSuccess: (_, agentId) => {
      invalidateAgentAssignmentState(agentId);
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.policies.all,
      });
    },
  });
}

export function useCreateFleetDeploymentMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: FleetCreateDeploymentRequest;
      idempotencyKey?: string;
    }) => fleetConfigService.createDeployment(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.assignments.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useResumeFleetDeploymentMutation() {
  return useMutation({
    mutationFn: ({
      deploymentId,
      idempotencyKey,
    }: {
      deploymentId: string;
      idempotencyKey?: string;
    }) => fleetConfigService.resumeDeployment(deploymentId, idempotencyKey),
    onSuccess: (_, { deploymentId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.detail(deploymentId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useCancelFleetDeploymentMutation() {
  return useMutation({
    mutationFn: ({
      deploymentId,
      idempotencyKey,
    }: {
      deploymentId: string;
      idempotencyKey?: string;
    }) => fleetConfigService.cancelDeployment(deploymentId, idempotencyKey),
    onSuccess: (_, { deploymentId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.detail(deploymentId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useRollbackFleetDeploymentTargetMutation() {
  return useMutation({
    mutationFn: ({
      deploymentId,
      agentId,
      idempotencyKey,
    }: {
      deploymentId: string;
      agentId: string;
      idempotencyKey?: string;
    }) =>
      fleetConfigService.rollbackDeploymentTarget(
        deploymentId,
        agentId,
        idempotencyKey
      ),
    onSuccess: (_, { deploymentId, agentId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.detail(deploymentId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.deployments.all,
      });
      invalidateAgentAssignmentState(agentId);
    },
  });
}

export function useCreateFleetPolicyMutation() {
  return useMutation({
    mutationFn: (payload: FleetCreatePolicyRequest) =>
      fleetConfigService.createPolicy(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.policies.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useUpdateFleetPolicyMutation() {
  return useMutation({
    mutationFn: ({
      policyId,
      payload,
    }: {
      policyId: string;
      payload: FleetUpdatePolicyRequest;
    }) => fleetConfigService.updatePolicy(policyId, payload),
    onSuccess: (_, { policyId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.policies.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.policies.detail(policyId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
    onError: (error, { policyId }) => {
      if (isFleetConflictError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.fleetConfig.policies.detail(policyId),
        });
      }
    },
  });
}

export function useDeleteFleetPolicyMutation() {
  return useMutation({
    mutationFn: (policyId: string) => fleetConfigService.deletePolicy(policyId),
    onSuccess: (_, policyId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.policies.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
      queryClient.removeQueries({
        queryKey: queryKeys.fleetConfig.policies.detail(policyId),
      });
    },
  });
}
