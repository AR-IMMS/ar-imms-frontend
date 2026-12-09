import { useMemo } from 'react';
import {
  selectActivePendingNodeOps,
  useNodeLifecycleOperationsQuery,
} from '@/hooks/asset/use-asset-queries';
import type { AssetApiNodeLifecycleOperation } from '@/types/assets';
import {
  NODE_LIFECYCLE_OPS_LIMIT,
  NODE_LIFECYCLE_OPS_POLL_MS,
} from '../lib/constant';

export function useActivePendingOps(
  enabled = true,
  options?: { refetchOnMount?: boolean | 'always' }
) {
  const query = useNodeLifecycleOperationsQuery(
    { limit: NODE_LIFECYCLE_OPS_LIMIT },
    enabled,
    {
      refetchInterval: (data) =>
        selectActivePendingNodeOps(data?.data).length > 0
          ? NODE_LIFECYCLE_OPS_POLL_MS
          : false,
      refetchOnMount: options?.refetchOnMount,
    }
  );

  const items = query.data?.data;
  const activeOps = useMemo(() => selectActivePendingNodeOps(items), [items]);
  const hasMore = Boolean(query.data?.pagination.next_cursor);

  const { pendingOpByNodeId, pendingNodeIds } = useMemo(() => {
    const byNode = new Map<string, AssetApiNodeLifecycleOperation>();
    const ids = new Set<string>();
    for (const op of activeOps) {
      ids.add(op.node_id);
      if (!byNode.has(op.node_id)) {
        byNode.set(op.node_id, op);
      }
    }
    return { pendingOpByNodeId: byNode, pendingNodeIds: ids };
  }, [activeOps]);

  return {
    query,
    activeOps,
    pendingCount: activeOps.length,
    hasMore,
    pendingOpByNodeId,
    pendingNodeIds,
  };
}

export function useNodeActivePendingOp(nodeId: string, enabled = true) {
  const normalizedId = nodeId.trim();
  const query = useNodeLifecycleOperationsQuery(
    { node_id: normalizedId, limit: 10 },
    Boolean(enabled && normalizedId),
    {
      refetchOnMount: 'always',
      refetchInterval: (data) =>
        selectActivePendingNodeOps(data?.data).length > 0
          ? NODE_LIFECYCLE_OPS_POLL_MS
          : false,
    }
  );

  const pendingOp = useMemo(
    () => selectActivePendingNodeOps(query.data?.data)[0] ?? null,
    [query.data]
  );

  return { pendingOp, query };
}
