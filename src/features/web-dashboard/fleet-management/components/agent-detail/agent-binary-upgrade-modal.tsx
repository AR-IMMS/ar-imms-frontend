'use client';

import { useId, useState } from 'react';
import { AlertTriangle, ArrowUpCircle } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetAgentRuntime } from '@/types/fleet-inventory';

interface AgentBinaryUpgradeModalProps {
  runtime?: FleetAgentRuntime;
  isPending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (_targetVersion: string) => void;
}

export function AgentBinaryUpgradeModal({
  runtime,
  isPending,
  error,
  onClose,
  onConfirm,
}: AgentBinaryUpgradeModalProps) {
  const versionInputId = useId();
  const [targetVersion, setTargetVersion] = useState('');

  const trimmed = targetVersion.trim();
  const canSubmit = trimmed.length > 0 && trimmed.length <= 64 && !isPending;
  const errorMessage = error
    ? isApiError(error)
      ? error.message
      : 'Unable to queue binary upgrade.'
    : null;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    onConfirm(trimmed);
  }

  return (
    <ModalLayout
      title="Upgrade Collector Binary (Mode B)"
      maxWidth="max-w-lg"
      isPending={isPending}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5 text-xs">
        <div className="rounded-md border border-border bg-surface-1 p-3">
          <div className="grid grid-cols-3 gap-2 font-mono">
            <div>
              <span className="block text-muted-foreground">Package</span>
              <span className="font-semibold text-foreground">
                ar-imms-otelcol
              </span>
            </div>
            <div>
              <span className="block text-muted-foreground">Current</span>
              <span className="tabular-nums text-foreground">
                {runtime?.service_version ? `v${runtime.service_version}` : '—'}
              </span>
            </div>
            <div>
              <span className="block text-muted-foreground">OS / Env</span>
              <span className="text-foreground">
                {runtime?.os ?? '—'}
                {runtime?.env ? ` · ${runtime.env}` : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={versionInputId}
            className="block font-medium text-foreground"
          >
            Target Version
          </label>
          <input
            id={versionInputId}
            type="text"
            maxLength={64}
            required
            autoFocus
            value={targetVersion}
            onChange={(event) => setTargetVersion(event.target.value)}
            placeholder="e.g. 0.115.0"
            className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex items-start gap-2 rounded-md border border-amber/35 bg-amber/10 p-3 text-amber">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Agent downloads the pinned pre-signed{' '}
            <code className="font-mono">ar-imms-otelcol</code> artifact,
            verifies its SHA-256 checksum, swaps binaries atomically (180s
            verify window, 120s cooldown), and rolls back automatically if
            startup fails.
          </p>
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-critical"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 font-medium text-foreground transition-colors hover:bg-surface-2 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowUpCircle className="size-3.5" aria-hidden="true" />
            <span>{isPending ? 'Queueing…' : 'Start Upgrade'}</span>
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
