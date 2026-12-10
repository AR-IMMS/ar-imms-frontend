import { useMutation } from '@tanstack/react-query';
import { isFleetConflictError } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type {
  FleetCompatibilityCheckRequest,
  FleetCreateAssetAssociationRequest,
  FleetCreateInvitationRequest,
  FleetUnlinkAgentRequest,
} from '@/types/fleet-inventory';

export function useCreateFleetInvitationMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: FleetCreateInvitationRequest;
      idempotencyKey?: string;
    }) => fleetInventoryService.createInvitation(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useUnlinkFleetAgentMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      payload,
      idempotencyKey,
    }: {
      agentId: string;
      payload?: FleetUnlinkAgentRequest;
      idempotencyKey?: string;
    }) => fleetInventoryService.unlinkAgent(agentId, payload, idempotencyKey),
    onSuccess: (_, { agentId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.detail(agentId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.runtime(agentId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
    onError: (error, { agentId }) => {
      if (isFleetConflictError(error)) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.fleetInventory.agents.detail(agentId),
        });
      }
    },
  });
}

export function useCheckFleetCompatibilityMutation() {
  return useMutation({
    mutationFn: ({
      agentId,
      payload,
    }: {
      agentId: string;
      payload: FleetCompatibilityCheckRequest;
    }) => fleetInventoryService.checkAgentCompatibility(agentId, payload),
  });
}

export function useCreateFleetAssetAssociationMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: FleetCreateAssetAssociationRequest;
      idempotencyKey?: string;
    }) => fleetInventoryService.createAssetAssociation(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.assetAssociations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.all,
      });
    },
  });
}

export function useDeleteFleetAssetAssociationMutation() {
  return useMutation({
    mutationFn: (associationId: string) =>
      fleetInventoryService.deleteAssetAssociation(associationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.assetAssociations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.all,
      });
    },
  });
}
