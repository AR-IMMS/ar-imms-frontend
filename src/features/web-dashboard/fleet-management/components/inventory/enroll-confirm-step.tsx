'use client';

import CopyableUserId from '@/components/common/copyable-user-id';

interface EnrollConfirmStepProps {
  mode: 'ordinary' | 'targeted';
  nodeName: string;
  nodeId: string;
  placementLabel: string;
  targetAgentId?: string;
  isPending: boolean;
  errorMessage: string | null;
  confirmDisabledReason?: string | null;
  onViewActivePending?: () => void;
  backLabel: string;
  confirmLabel: string;
  onBack: () => void;
  onConfirm: () => void;
}

export function EnrollConfirmStep({
  mode,
  nodeName,
  nodeId,
  placementLabel,
  targetAgentId,
  isPending,
  errorMessage,
  confirmDisabledReason,
  onViewActivePending,
  backLabel,
  confirmLabel,
  onBack,
  onConfirm,
}: EnrollConfirmStepProps) {
  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-muted-foreground">
        {mode === 'targeted'
          ? 'Review the eligible node and pinned agent below before generating a single-use re-enrollment token.'
          : 'Review the selected node below before generating a single-use enrollment token.'}
      </p>

      <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">Target Node</dt>
          <dd className="font-semibold text-foreground">{nodeName}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">Node ID</dt>
          <dd>
            <CopyableUserId value={nodeId} />
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">Placement</dt>
          <dd className="font-mono tabular-nums text-foreground">
            {placementLabel}
          </dd>
        </div>
        {targetAgentId ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Pinned Agent ID</dt>
            <dd>
              <CopyableUserId value={targetAgentId} />
            </dd>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">Invitation Scope</dt>
          <dd className="text-right font-medium text-foreground">
            {mode === 'targeted'
              ? 'Targeted Re-enroll (restricted to this revoked agent)'
              : 'Ordinary (fresh enroll or same-node re-enroll)'}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">Token TTL</dt>
          <dd className="font-mono tabular-nums text-foreground">
            10 minutes · single-use
          </dd>
        </div>
      </dl>

      {confirmDisabledReason ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-xs text-amber"
        >
          <span>{confirmDisabledReason}</span>
          {onViewActivePending ? (
            <button
              type="button"
              onClick={onViewActivePending}
              className="shrink-0 cursor-pointer rounded border border-amber/40 bg-surface-1 px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View active pending token
            </button>
          ) : null}
        </div>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={onBack}
          disabled={isPending}
          className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          {backLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isPending || Boolean(confirmDisabledReason)}
          className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Generating…' : confirmLabel}
        </button>
      </div>
    </div>
  );
}
