'use client';

import Link from 'next/link';
import { AlertCircle, Loader2 } from 'lucide-react';

interface MonitoringLoadingStateProps {
  message: string;
}

/** Shared Blueprint CAD loading state for Monitoring routes. */
export function MonitoringLoadingState({ message }: MonitoringLoadingStateProps) {
  return (
    <div className="flex flex-1 items-center justify-center bg-background p-6">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-1 px-4 py-3">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span className="font-mono text-xs text-muted-foreground">{message}</span>
      </div>
    </div>
  );
}

interface MonitoringErrorStateProps {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}

/** Shared Blueprint CAD unavailable/not-found state for Monitoring routes. */
export function MonitoringErrorState({
  title,
  description,
  backHref,
  backLabel,
}: MonitoringErrorStateProps) {
  return (
    <div className="flex flex-1 items-center justify-center bg-background p-6">
      <div className="max-w-md space-y-3 rounded-lg border border-border bg-surface-1 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <AlertCircle className="size-4 text-warning" aria-hidden="true" />
          <span>{title}</span>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
        <Link
          href={backHref}
          className="inline-flex h-8 items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {backLabel}
        </Link>
      </div>
    </div>
  );
}
