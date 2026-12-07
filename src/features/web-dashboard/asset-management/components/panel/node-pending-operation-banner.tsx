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
    <div className="flex items-start justify-between gap-2.5 rounded border border-amber/40 bg-amber/10 p-3 text-xs font-mono text-amber">
      <div className="flex items-start gap-2 min-w-0">
        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <div className="font-bold uppercase tracking-wide text-[11px]">
            Pending Fleet Gate: {NODE_OPERATION_ACTION_LABEL[operation.action]}
          </div>
          <div className="text-[11px] text-amber/90 truncate">
            Stage: {NODE_OPERATION_STAGE_LABEL[operation.stage]}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenPendingOps}
        className="shrink-0 rounded border border-amber/50 bg-amber/15 px-2 py-1 text-[10px] font-bold uppercase hover:bg-amber/25 transition-colors"
      >
        Open Pending Ops
      </button>
    </div>
  );
}
