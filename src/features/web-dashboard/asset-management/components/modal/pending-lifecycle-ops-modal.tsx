'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import ModalLayout from '@/components/layout/modal-layout';
import { useRetryNodeLifecycleOperationMutation } from '@/hooks/asset/use-asset-mutations';
import {
  selectActivePendingNodeOps,
  useNodeLifecycleOperationsQuery,
} from '@/hooks/asset/use-asset-queries';
import { useAssetStore } from '../../hooks/useAssetStore';
import {
  NODE_LIFECYCLE_OPS_POLL_MS,
  NODE_OPERATION_STAGE_LABEL,
  PENDING_OPS_PAGE_SIZES,
} from '../../lib/constant';
import { PendingOpsRow } from './pending-ops-row';
import {
  type PendingOpsActionFilter,
  type PendingOpsStageFilter,
  PendingOpsToolbar,
} from './pending-ops-toolbar';

export default function PendingLifecycleOpsModal() {
  const isOpen = useAssetStore((s) => s.pendingLifecycleOpsOpen);
  const setPendingLifecycleOpsOpen = useAssetStore(
    (s) => s.setPendingLifecycleOpsOpen
  );

  const retryMutation = useRetryNodeLifecycleOperationMutation();
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [nodeIdInput, setNodeIdInput] = useState('');
  const [debouncedNodeId, setDebouncedNodeId] = useState('');
  const [stageFilter, setStageFilter] = useState<PendingOpsStageFilter>('ALL');
  const [actionFilter, setActionFilter] =
    useState<PendingOpsActionFilter>('ALL');
  const [pageSize, setPageSize] = useState<number>(PENDING_OPS_PAGE_SIZES[0]);
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([
    undefined,
  ]);
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = nodeIdInput.trim();
      setDebouncedNodeId(next);
      setCursorStack([undefined]);
      setPageIndex(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [nodeIdInput]);

  const currentCursor = cursorStack[pageIndex];
  const opsQuery = useNodeLifecycleOperationsQuery(
    {
      limit: pageSize,
      ...(currentCursor ? { cursor: currentCursor } : {}),
      ...(debouncedNodeId ? { node_id: debouncedNodeId } : {}),
      ...(stageFilter !== 'ALL' ? { stage: stageFilter } : {}),
    },
    isOpen,
    {
      refetchOnMount: 'always',
      refetchInterval: (data) =>
        selectActivePendingNodeOps(data?.data).length > 0
          ? NODE_LIFECYCLE_OPS_POLL_MS
          : false,
    }
  );

  const activeOps = useMemo(
    () => selectActivePendingNodeOps(opsQuery.data?.data),
    [opsQuery.data]
  );

  const visibleOps = useMemo(
    () =>
      actionFilter === 'ALL'
        ? activeOps
        : activeOps.filter((op) => op.action === actionFilter),
    [activeOps, actionFilter]
  );

  if (!isOpen) return null;

  const nextCursor = opsQuery.data?.pagination.next_cursor ?? null;
  const hasFilters =
    debouncedNodeId.length > 0 ||
    stageFilter !== 'ALL' ||
    actionFilter !== 'ALL';

  const handleClose = () => {
    if (retryMutation.isPending) return;
    setPendingLifecycleOpsOpen(false);
  };

  const resetPagination = () => {
    setCursorStack([undefined]);
    setPageIndex(0);
  };

  const handleResetFilters = () => {
    setNodeIdInput('');
    setDebouncedNodeId('');
    setStageFilter('ALL');
    setActionFilter('ALL');
    resetPagination();
  };

  const handleNextPage = () => {
    if (!nextCursor || opsQuery.isFetching) return;
    setCursorStack((prev) => {
      const next = prev.slice(0, pageIndex + 1);
      next[pageIndex + 1] = nextCursor;
      return next;
    });
    setPageIndex((i) => i + 1);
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
        <p className="text-xs text-muted-foreground">
          Operations interrupted during Fleet gate transitions can be retried
          safely using the same operation ID.
        </p>

        <PendingOpsToolbar
          nodeIdInput={nodeIdInput}
          actionFilter={actionFilter}
          stageFilter={stageFilter}
          visibleCount={visibleOps.length}
          pageNumber={pageIndex + 1}
          isFetching={opsQuery.isFetching}
          onNodeIdChange={setNodeIdInput}
          onActionChange={(val) => setActionFilter(val)}
          onStageChange={(val) => {
            setStageFilter(val);
            resetPagination();
          }}
          onResetFilters={handleResetFilters}
          onRefresh={() => void opsQuery.refetch()}
        />

        {opsQuery.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-20 animate-pulse rounded-lg bg-surface-2" />
            <div className="h-20 animate-pulse rounded-lg bg-surface-2" />
          </div>
        ) : opsQuery.isError ? (
          <div className="rounded-lg border border-critical/30 bg-critical/10 p-4 text-xs text-critical">
            Could not load pending operations. Try refreshing.
          </div>
        ) : visibleOps.length === 0 ? (
          hasFilters ? (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-lg border border-border bg-surface-1 p-8 text-center">
              <SearchX
                className="size-7 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="font-mono text-xs font-semibold text-foreground">
                No matching pending operations
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-1 p-8 text-center">
              <CheckCircle2
                className="size-7 text-neon-green"
                aria-hidden="true"
              />
              <div className="font-mono text-xs font-semibold text-foreground">
                No pending node lifecycle operations
              </div>
              <p className="text-xs text-muted-foreground">
                All node lifecycle transitions are synchronized.
              </p>
            </div>
          )
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface-1">
            {visibleOps.map((op) => (
              <PendingOpsRow
                key={op.operation_id}
                op={op}
                isDisabled={retryMutation.isPending}
                isRetrying={
                  retryMutation.isPending && retryingId === op.operation_id
                }
                onRetry={handleRetry}
              />
            ))}
          </ul>
        )}

        {!opsQuery.isLoading && !opsQuery.isError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
            <select
              aria-label="Items per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                resetPagination();
              }}
              className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {PENDING_OPS_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 font-mono tabular-nums">
              <button
                type="button"
                disabled={pageIndex === 0 || opsQuery.isFetching}
                onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                className="min-h-8 cursor-pointer rounded border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span>Page {pageIndex + 1}</span>
              <button
                type="button"
                disabled={!nextCursor || opsQuery.isFetching}
                onClick={handleNextPage}
                className="min-h-8 cursor-pointer rounded border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
