import { useMutation } from '@tanstack/react-query';
import { isFleetConflictError } from '@/features/web-dashboard/fleet-management/lib/fleet-utils';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type {
  FleetCompatibilityCheckRequest,
  FleetCreateInvitationRequest,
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
        queryKey: queryKeys.fleetInventory.invitations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.summary,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
  });
}

export function useCancelFleetInvitationMutation() {
  return useMutation({
    mutationFn: (invitationId: string) =>
      fleetInventoryService.cancelInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.invitations.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.summary,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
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

export function useUnlinkFleetAssetAssociationMutation() {
  return useMutation({
    mutationFn: (associationId: string) =>
      fleetInventoryService.unlinkAssetAssociation(associationId),
    onSuccess: (_, associationId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.assetAssociations.all,
      });
      queryClient.invalidateQueries({
        queryKey:
          queryKeys.fleetInventory.assetAssociations.detail(associationId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetInventory.agents.summary,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.asset.assets.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.fleetConfig.audit.all,
      });
    },
    onError: (error, associationId) => {
      if (isFleetConflictError(error)) {
        queryClient.invalidateQueries({
          queryKey:
            queryKeys.fleetInventory.assetAssociations.detail(associationId),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.fleetInventory.assetAssociations.all,
        });
      }
    },
  });
}
