'use client';

import { RefreshCw } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { formatToExactDateTime } from '@/lib/utils/formatTime';
import type { AssetApiNodeLifecycleOperation } from '@/types/assets';
import {
  NODE_OPERATION_ACTION_LABEL,
  NODE_OPERATION_STAGE_LABEL,
} from '../../lib/constant';

interface PendingOpsRowProps {
  op: AssetApiNodeLifecycleOperation;
  isDisabled: boolean;
  isRetrying: boolean;
  onRetry: (_operationId: string) => void;
}

export function PendingOpsRow({
  op,
  isDisabled,
  isRetrying,
  onRetry,
}: PendingOpsRowProps) {
  return (
    <li className="space-y-2 p-3.5 font-mono text-xs">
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
          disabled={isDisabled}
          onClick={() => onRetry(op.operation_id)}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <RefreshCw
            className={`size-3 ${isRetrying ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {isRetrying ? 'Retrying…' : 'Retry'}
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
}
