'use client';

import { RefreshCw, Wrench } from 'lucide-react';

export function MaintenanceUnavailableNotice({
  onRetry,
  isRetrying = false,
}: {
  onRetry?: () => void;
  isRetrying?: boolean;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-amber/35 bg-surface-1 p-8 text-center"
    >
      <div className="grid size-10 place-items-center rounded-md border border-amber/35 bg-amber/10 text-amber">
        <Wrench className="size-5" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="max-w-lg space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground text-balance">
          Maintenance Activities API Pending Backend (ISSUE-B3-05)
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
          The <span className="font-mono">/api/v1/maintenance-activities*</span>{' '}
          endpoints are specified in{' '}
          <span className="font-mono">monitoring-incident-v1.openapi.yaml</span>{' '}
          and scheduled for Batch 3. Incident triage, AI SRE investigation, Live
          Alerts, and Asset Graph remain fully operational.
        </p>
      </div>
      {onRetry ? (
        <button
          type="button"
          disabled={isRetrying}
          onClick={onRetry}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRetrying ? 'Checking…' : 'Retry Connection'}</span>
        </button>
      ) : null}
    </div>
  );
}
