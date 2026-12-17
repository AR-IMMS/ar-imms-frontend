'use client';

import { useId, useState } from 'react';
import { ArrowUpCircle, X } from 'lucide-react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgentRuntime } from '@/types/fleet-inventory';

interface AgentUpgradeModalProps {
  agentId: string;
  runtime?: FleetAgentRuntime;
  isPending: boolean;
  error: unknown;
  onCancel: () => void;
  onConfirm: (_targetVersion: string) => void;
}

export function AgentUpgradeModal({
  agentId,
  runtime,
  isPending,
  error,
  onCancel,
  onConfirm,
}: AgentUpgradeModalProps) {
  const titleId = useId();
  const [targetVersion, setTargetVersion] = useState('');
  const trimmedVersion = targetVersion.trim();
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : 'Failed to dispatch Collector binary upgrade.'
    : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-border bg-surface-1 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowUpCircle className="size-4 text-primary" aria-hidden="true" />
            <h3 id={titleId} className="text-sm font-semibold text-foreground">
              Upgrade Collector Binary (`ar-imms-otelcol`)
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close upgrade dialog"
            className="rounded p-1 text-muted-foreground hover:bg-surface-2 hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          Dispatches a SHA-256 verified binary upgrade for{' '}
          <span className="font-mono text-foreground">{agentId.slice(0, 8)}</span>{' '}
          via Mode B (`desired-package` + automatic rollback on health failure).
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded border border-border bg-surface-2 p-2.5 text-xs">
          <div>
            <span className="text-muted-foreground">Current Version: </span>
            <span className="font-mono text-foreground">
              {runtime?.service_version || 'unknown'}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Platform: </span>
            <span className="font-mono text-foreground">
              {runtime?.os || '—'}
            </span>
          </div>
        </div>

        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (trimmedVersion) {
              onConfirm(trimmedVersion);
            }
          }}
        >
          <div>
            <label
              htmlFor="upgrade-target-version"
              className="block text-xs font-medium text-foreground"
            >
              Target Version
            </label>
            <input
              id="upgrade-target-version"
              type="text"
              value={targetVersion}
              onChange={(e) => setTargetVersion(e.target.value)}
              placeholder="e.g. 0.4.0"
              maxLength={64}
              required
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {errorMessage ? (
            <p className="rounded border border-critical/40 bg-critical/10 px-2.5 py-2 text-xs text-critical">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isPending}
              className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || !trimmedVersion}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowUpCircle className="size-3.5" aria-hidden="true" />
              <span>{isPending ? 'Dispatching…' : 'Start Upgrade'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
