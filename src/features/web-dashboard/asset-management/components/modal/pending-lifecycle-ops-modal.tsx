'use client';

import { useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import CopyableUserId from '@/components/common/copyable-user-id';
import ModalLayout from '@/components/layout/modal-layout';
import { useRetryNodeLifecycleOperationMutation } from '@/hooks/asset/use-asset-mutations';
import { useNodeLifecycleOperationsQuery } from '@/hooks/asset/use-asset-queries';
import { formatToExactDateTime } from '@/lib/utils/formatTime';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  NODE_LIFECYCLE_OPS_LIMIT,
  NODE_OPERATION_ACTION_LABEL,
  NODE_OPERATION_STAGE_LABEL,
} from '../../lib/constant';

export default function PendingLifecycleOpsModal() {
  const isOpen = useAssetStore((s) => s.pendingLifecycleOpsOpen);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const opsQuery = useNodeLifecycleOperationsQuery(
    NODE_LIFECYCLE_OPS_LIMIT,
    isOpen
  );
  const retryMutation = useRetryNodeLifecycleOperationMutation();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const items = opsQuery.data?.data.items ?? [];

  const handleClose = () => {
    if (retryMutation.isPending) return;
    setPendingLifecycleOpsOpen(false);
  };

  const handleRetry = (operationId: string) => {
    setRetryingId(operationId);
    retryMutation.mutate(operationId, {
      onSuccess: (res) => {
        toast.success(
          `Operation status: ${NODE_OPERATION_STAGE_LABEL[res.data.stage]}.`
        );
      },
      onSettled: () => {
        setRetryingId(null);
      },
    });
  };

  return (
    <ModalLayout
      onClose={handleClose}
      eyebrow="FLEET LIFECYCLE RECOVERY"
      title="Pending node lifecycle operations"
      isPending={retryMutation.isPending}
      maxWidth="max-w-2xl"
    >
      <div className="custom-scrollbar max-h-[75vh] space-y-4 overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Operations interrupted during Fleet gate transitions can be retried
            safely using the same operation ID.
          </p>
          <button
            type="button"
            disabled={opsQuery.isFetching}
            onClick={() => opsQuery.refetch()}
            className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-1 px-3 py-1.5 font-mono text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <RefreshCw
              className={`size-3.5 ${opsQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>

        {opsQuery.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-20 animate-pulse rounded-lg bg-surface-2" />
            <div className="h-20 animate-pulse rounded-lg bg-surface-2" />
          </div>
        ) : opsQuery.isError ? (
          <div className="rounded-lg border border-critical/30 bg-critical/10 p-4 text-xs text-critical">
            Could not load pending operations. Try refreshing.
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-1 p-8 text-center">
            <CheckCircle2
              className="size-7 text-neon-green"
              aria-hidden="true"
            />
            <div className="font-mono text-xs font-semibold text-foreground">
              No pending node lifecycle operations
            </div>
            <p className="text-xs text-muted-foreground">
              All node unmap and retirement transitions are synchronized.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface-1">
            {items.map((op) => {
              const isRowRetrying =
                retryMutation.isPending && retryingId === op.operation_id;
              return (
                <li
                  key={op.operation_id}
                  className="space-y-2 p-3.5 font-mono text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-amber/30 bg-amber/10 px-2 py-0.5 text-xs font-semibold text-amber">
                        {NODE_OPERATION_ACTION_LABEL[op.action]}
                      </span>
                      <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 text-xs text-primary">
                        {NODE_OPERATION_STAGE_LABEL[op.stage]}
                      </span>
                      {op.error_code && (
                        <span className="rounded border border-critical/30 bg-critical/10 px-2 py-0.5 text-xs text-critical">
                          {op.error_code}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={retryMutation.isPending}
                      onClick={() => handleRetry(op.operation_id)}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                    >
                      <RefreshCw
                        className={`size-3 ${isRowRetrying ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      {isRowRetrying ? 'Retrying…' : 'Retry'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                    <div className="flex items-center gap-1.5">
                      <span>OP:</span>
                      <CopyableUserId value={op.operation_id} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>NODE:</span>
                      <CopyableUserId value={op.node_id} />
                    </div>
                  </div>

                  <div className="text-xs tabular-nums text-muted-foreground">
                    Updated: {formatToExactDateTime(op.updated_at)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ModalLayout>
  );
}
