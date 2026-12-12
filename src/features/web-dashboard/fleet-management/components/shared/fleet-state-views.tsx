'use client';

import type { ReactNode } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  ServerCrash,
  type LucideIcon,
} from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { isFleetUnavailableError } from '../../lib/fleet-utils';

export function FleetTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="space-y-2.5 p-4"
      aria-busy="true"
      aria-label="Loading Fleet data"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-14 animate-pulse rounded-md border border-border bg-surface-2"
        />
      ))}
    </div>
  );
}

export function FleetEmptyState({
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

export function FleetErrorState({
  error,
  title,
  fallbackMessage = 'Unable to load Fleet data. Check your connection and try again.',
  onRetry,
  isRetrying = false,
}: {
  error: unknown;
  title?: string;
  fallbackMessage?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}) {
  const unavailable = isFleetUnavailableError(error);
  const apiError = isApiError(error) ? error : null;
  const resolvedTitle =
    title ??
    (unavailable
      ? 'Fleet upstream service unavailable (503)'
      : 'Unable to load Fleet data');
  const resolvedDetail = unavailable
    ? apiError?.message ||
      'The Fleet control plane is temporarily unreachable. Please retry shortly.'
    : apiError?.message || fallbackMessage;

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
          <ServerCrash
            className="size-5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        ) : (
          <AlertTriangle
            className="size-5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="max-w-lg space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground text-balance">
          {resolvedTitle}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
          {resolvedDetail}
        </p>
      </div>

      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>{isRetrying ? 'Retrying…' : 'Retry'}</span>
        </button>
      ) : null}
    </div>
  );
}
