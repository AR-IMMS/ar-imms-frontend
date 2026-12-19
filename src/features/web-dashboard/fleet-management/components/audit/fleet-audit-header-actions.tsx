'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetOpsService } from '@/services/fleet-config/fleet-ops-service';
import type {
  FleetAuditExportFormat,
  FleetAuditHashChainVerificationResult,
  FleetAuditListParams,
} from '@/types/fleet-rollout';

interface FleetAuditHeaderActionsProps {
  filterParams: Omit<
    FleetAuditListParams,
    'cursor' | 'export' | 'verify_hash_chain'
  >;
  isFetching: boolean;
  onRefresh: () => void;
}

export function FleetAuditHeaderActions({
  filterParams,
  isFetching,
  onRefresh,
}: FleetAuditHeaderActionsProps) {
  const [verifying, setVerifying] = useState(false);
  const [exporting, setExporting] = useState<FleetAuditExportFormat | null>(
    null
  );
  const [verifyResult, setVerifyResult] =
    useState<FleetAuditHashChainVerificationResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleVerifyChain() {
    setActionError(null);
    setVerifying(true);
    try {
      const res = await fleetOpsService.verifyAuditHashChain(filterParams);
      setVerifyResult(res.data);
    } catch (error) {
      setVerifyResult(null);
      setActionError(
        isApiError(error) ? error.message : 'Unable to verify audit hash chain.'
      );
    } finally {
      setVerifying(false);
    }
  }

  async function handleExport(format: FleetAuditExportFormat) {
    setActionError(null);
    setExporting(format);
    try {
      const text = await fleetOpsService.exportAuditEvents(
        format,
        filterParams
      );
      const blob = new Blob([text], {
        type: format === 'ndjson' ? 'application/x-ndjson' : 'text/plain',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fleet-audit-events.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setActionError(
        isApiError(error)
          ? error.message
          : `Unable to export ${format.toUpperCase()} audit stream.`
      );
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleVerifyChain()}
          disabled={verifying}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
          <span>{verifying ? 'Verifying…' : 'Verify Chain'}</span>
        </button>

        {(['ndjson', 'cef'] as const).map((fmt) => (
          <button
            key={fmt}
            type="button"
            onClick={() => void handleExport(fmt)}
            disabled={exporting !== null}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <Download
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>
              {exporting === fmt
                ? `Exporting ${fmt.toUpperCase()}…`
                : `Export ${fmt.toUpperCase()}`}
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {verifyResult ? (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs ${
            verifyResult.valid
              ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
              : 'border-critical/40 bg-critical/10 text-critical'
          }`}
        >
          {verifyResult.valid ? (
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono tabular-nums">
            {verifyResult.valid
              ? `Hash chain valid · ${verifyResult.checked_count} events checked`
              : `Hash chain broken at seq ${verifyResult.broken_at_seq ?? '?'} (${verifyResult.broken_event_id ?? 'unknown'})`}
          </span>
          <button
            type="button"
            aria-label="Dismiss hash chain status"
            onClick={() => setVerifyResult(null)}
            className="ml-1 cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {actionError ? (
        <p role="alert" className="font-mono text-xs text-critical">
          {actionError}
        </p>
      ) : null}
    </div>
  );
}
