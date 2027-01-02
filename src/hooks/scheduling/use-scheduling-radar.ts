'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { schedulingService } from '@/services/scheduling/scheduling-service';
import type { RequestScheduleProposalRequest } from '@/types/scheduling';

export function useActiveMaintenanceWindowsQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.scheduling.activeWindows(),
    queryFn: () => schedulingService.listActiveWindows(20),
    enabled,
    staleTime: 30_000,
    retry: 1,
  });
}

export function usePendingScheduleProposalsQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.scheduling.pendingProposals(),
    queryFn: () => schedulingService.listPendingProposals(20),
    enabled,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useScheduleProposalQuery(
  proposalId: string | null,
  enabled: boolean
) {
  return useQuery({
    queryKey: queryKeys.scheduling.proposal(proposalId ?? ''),
    queryFn: () => schedulingService.getProposal(proposalId!),
    enabled: enabled && Boolean(proposalId),
    refetchInterval: (query) =>
      query.state.data?.status === 'GENERATING' ? 2_000 : false,
  });
}

export function useRequestScheduleProposalMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: RequestScheduleProposalRequest;
      idempotencyKey?: string;
    }) => schedulingService.requestProposal(payload, idempotencyKey),
    onSuccess: (proposal) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.scheduling.pendingProposals(),
      });
      toast.success(
        `Schedule proposal ${proposal.proposal_id} requested (${proposal.status}).`
      );
    },
  });
}
