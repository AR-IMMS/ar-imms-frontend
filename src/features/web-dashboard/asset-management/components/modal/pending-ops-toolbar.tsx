'use client';

import { RefreshCw, Search, X } from 'lucide-react';
import type {
  ActiveNodeLifecycleOperationStage,
  NodeLifecycleAction,
} from '@/types/assets';
import {
  ACTIVE_NODE_OPERATION_STAGES,
  NODE_OPERATION_ACTION_LABEL,
  NODE_OPERATION_ACTIONS,
  NODE_OPERATION_STAGE_LABEL,
} from '../../lib/constant';

export type PendingOpsActionFilter = 'ALL' | NodeLifecycleAction;
export type PendingOpsStageFilter = 'ALL' | ActiveNodeLifecycleOperationStage;

interface PendingOpsToolbarProps {
  nodeIdInput: string;
  actionFilter: PendingOpsActionFilter;
  stageFilter: PendingOpsStageFilter;
  visibleCount: number;
  pageNumber: number;
  isFetching: boolean;
  onNodeIdChange: (_value: string) => void;
  onActionChange: (_value: PendingOpsActionFilter) => void;
  onStageChange: (_value: PendingOpsStageFilter) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
}

export function PendingOpsToolbar({
  nodeIdInput,
  actionFilter,
  stageFilter,
  visibleCount,
  pageNumber,
  isFetching,
  onNodeIdChange,
  onActionChange,
  onStageChange,
  onResetFilters,
  onRefresh,
}: PendingOpsToolbarProps) {
  const hasFilters =
    nodeIdInput.trim().length > 0 ||
    actionFilter !== 'ALL' ||
    stageFilter !== 'ALL';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs tabular-nums text-muted-foreground">
          Showing {visibleCount} operation{visibleCount === 1 ? '' : 's'} · Page{' '}
          {pageNumber}
        </p>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-border bg-surface-1 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear filters
            </button>
          )}
          <button
            type="button"
            disabled={isFetching}
            onClick={onRefresh}
            className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface-1 px-3 py-1.5 font-mono text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            value={nodeIdInput}
            onChange={(e) => onNodeIdChange(e.target.value)}
            aria-label="Filter pending ops by Node ID"
            placeholder="Filter by exact Node ID…"
            className="h-9 w-full rounded-lg border border-border bg-background pr-8 pl-8 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {nodeIdInput && (
            <button
              type="button"
              onClick={() => onNodeIdChange('')}
              aria-label="Clear Node ID filter"
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          value={stageFilter}
          onChange={(e) =>
            onStageChange(e.target.value as PendingOpsStageFilter)
          }
          aria-label="Filter by stage"
          className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:col-span-3"
        >
          <option value="ALL">All stages</option>
          {ACTIVE_NODE_OPERATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {NODE_OPERATION_STAGE_LABEL[stage]}
            </option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={(e) =>
            onActionChange(e.target.value as PendingOpsActionFilter)
          }
          aria-label="Filter by action"
          className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:col-span-3"
        >
          <option value="ALL">All actions</option>
          {NODE_OPERATION_ACTIONS.map((action) => (
            <option key={action} value={action}>
              {NODE_OPERATION_ACTION_LABEL[action]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
