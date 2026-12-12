'use client';

import type { ReactNode } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  ServerCrash,
  type LucideIcon,
} from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';

export function IncidentTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="space-y-2.5 p-4"
      aria-busy="true"
      aria-label="Loading data"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 animate-pulse rounded-md border border-border bg-surface-2"
        />
      ))}
    </div>
  );
}

export function IncidentEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <div className="grid size-10 place-items-center rounded-md border border-border bg-surface-2 text-muted-foreground">
        <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-sm font-semibold text-foreground text-balance">
          {title}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function IncidentErrorState({
  error,
  fallbackMessage,
  onRetry,
  isRetrying = false,
}: {
  error: unknown;
  fallbackMessage: string;
  onRetry: () => void;
  isRetrying?: boolean;
}) {
  const apiError = isApiError(error) ? error : null;
  const unavailable = apiError?.status === 503;
  const resolvedDetail = apiError?.message?.trim() || fallbackMessage;

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <div
        className={`grid size-10 place-items-center rounded-md border ${
          unavailable
            ? 'border-amber/40 bg-amber/10 text-amber'
            : 'border-critical/40 bg-critical/10 text-critical'
        }`}
      >
        {unavailable ? (
          <ServerCrash className="size-5" strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <AlertTriangle
            className="size-5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-sm font-semibold text-foreground text-balance">
          {unavailable
            ? 'Incident workflow service temporarily unavailable'
            : 'Unable to load records'}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
          {resolvedDetail}
        </p>
      </div>
      <button
        type="button"
        disabled={isRetrying}
        onClick={onRetry}
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <RefreshCw
          className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{isRetrying ? 'Retrying…' : 'Retry'}</span>
      </button>
    </div>
  );
}

export function IncidentCursorPagination({
  pageIndex,
  itemCount,
  hasPrevious,
  nextCursor,
  isLoading,
  isFetching,
  isError,
  onPrevious,
  onNext,
}: {
  pageIndex: number;
  itemCount: number;
  hasPrevious: boolean;
  nextCursor: string | null | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs tabular-nums text-muted-foreground">
        Page {pageIndex} · {itemCount} {itemCount === 1 ? 'item' : 'items'}{' '}
        shown
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasPrevious || isLoading || isFetching}
          onClick={onPrevious}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={isLoading || isFetching || isError || !nextCursor}
          onClick={onNext}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
