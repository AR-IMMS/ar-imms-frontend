'use client';

import { AlertTriangle } from 'lucide-react';
import type { AssetApiNodeLifecycleOperation } from '@/types/assets';
import {
  NODE_OPERATION_ACTION_LABEL,
  NODE_OPERATION_STAGE_LABEL,
} from '../../lib/constant';

interface NodePendingOperationBannerProps {
  operation: AssetApiNodeLifecycleOperation;
  onOpenPendingOps: () => void;
}

export function NodePendingOperationBanner({
  operation,
  onOpenPendingOps,
}: NodePendingOperationBannerProps) {
  return (
    <div
      role="status"
      className="flex items-start justify-between gap-2.5 rounded-md border border-amber/40 bg-amber/10 p-3 text-xs text-amber"
    >
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <div className="font-semibold">
            Pending Fleet Gate: {NODE_OPERATION_ACTION_LABEL[operation.action]}
          </div>
          <div className="truncate text-xs opacity-90">
            Stage: {NODE_OPERATION_STAGE_LABEL[operation.stage]}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenPendingOps}
        className="shrink-0 cursor-pointer rounded-md border border-amber/50 bg-surface-1 px-2.5 py-1 text-xs font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Open Pending Ops
      </button>
    </div>
  );
}
