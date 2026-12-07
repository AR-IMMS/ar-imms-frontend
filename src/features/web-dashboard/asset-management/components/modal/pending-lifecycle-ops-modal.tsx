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
      <div className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Operations interrupted during Fleet gate transitions can be retried
            safely using the same operation ID.
          </p>
          <button
            type="button"
            disabled={opsQuery.isFetching}
            onClick={() => opsQuery.refetch()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 font-mono text-xs text-cyan-ice hover:border-cyan/40 transition disabled:opacity-40"
          >
            <RefreshCw
              className={`size-3.5 ${opsQuery.isFetching ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>

        {opsQuery.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-20 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
            <div className="h-20 rounded-lg bg-white/5 light:bg-black/5 animate-pulse" />
          </div>
        ) : opsQuery.isError ? (
          <div className="rounded-lg border border-critical/30 bg-critical/5 p-4 text-xs text-critical">
            Could not load pending operations. Try refreshing.
          </div>
        ) : items.length === 0 ? (
          <div className="panel flex flex-col items-center justify-center gap-2 p-8 text-center">
            <CheckCircle2 className="size-7 text-neon-green" />
            <div className="font-mono text-xs font-semibold text-foreground">
              No pending node lifecycle operations
            </div>
            <p className="text-xs text-muted-foreground">
              All node unmap and retirement transitions are synchronized.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((op) => {
              const isRowRetrying =
                retryMutation.isPending && retryingId === op.operation_id;
              return (
                <li
                  key={op.operation_id}
                  className="panel p-3.5 space-y-2 font-mono text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[10px] font-bold text-amber">
                        {NODE_OPERATION_ACTION_LABEL[op.action]}
                      </span>
                      <span className="rounded border border-cyan/25 bg-cyan/5 px-1.5 py-0.5 text-[10px] text-cyan-ice">
                        {NODE_OPERATION_STAGE_LABEL[op.stage]}
                      </span>
                      {op.error_code && (
                        <span className="rounded border border-critical/30 bg-critical/10 px-1.5 py-0.5 text-[10px] text-critical">
                          {op.error_code}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={retryMutation.isPending}
                      onClick={() => handleRetry(op.operation_id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan px-3 py-1.5 text-[11px] font-semibold text-primary-foreground hover:brightness-110 transition disabled:opacity-40"
                    >
                      <RefreshCw
                        className={`size-3 ${isRowRetrying ? 'animate-spin' : ''}`}
                      />
                      {isRowRetrying ? 'Retrying...' : 'Retry'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <span>OP:</span>
                      <CopyableUserId value={op.operation_id} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>NODE:</span>
                      <CopyableUserId value={op.node_id} />
                    </div>
                  </div>

                  <div className="text-[10px] tabular-nums text-muted-foreground/80">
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
