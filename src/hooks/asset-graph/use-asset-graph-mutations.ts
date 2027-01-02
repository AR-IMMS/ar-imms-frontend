import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryClient } from '@/lib/react-query/query-client';
import { queryKeys } from '@/lib/react-query/query-keys';
import { assetGraphService } from '@/services/asset-graph/asset-graph-service';
import type { CreateAssetGraphRelationRequest } from '@/types/asset-graph';

export function useCreateAssetGraphRelationMutation() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateAssetGraphRelationRequest;
      idempotencyKey?: string;
    }) => assetGraphService.createRelation(payload, idempotencyKey),
    onSuccess: (edge) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.assetGraph.all });
      toast.success(
        `Relation ${edge.kind} declared (${edge.src_asset_ref} -> ${edge.dst_asset_ref}).`
      );
    },
  });
}

export function useDeleteAssetGraphRelationMutation() {
  return useMutation({
    mutationFn: (relationId: string) =>
      assetGraphService.deleteRelation(relationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.assetGraph.all });
      toast.success('Declared asset graph relation deleted.');
    },
  });
}
