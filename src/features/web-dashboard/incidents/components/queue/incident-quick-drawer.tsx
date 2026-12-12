'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useIncidentDetailQuery } from '@/hooks/incidents/use-incident-queries';
import type { IncidentSummary } from '@/types/incident';
import {
  getAllowedIncidentActions,
  INCIDENT_ROUTES,
} from '../../lib/incident-constants';
import {
  IncidentSeverityBadge,
  IncidentStatusBadge,
  RecoveryObservedBadge,
} from '../shared/incident-badges';
import {
  IncidentErrorState,
  IncidentTableSkeleton,
} from '../shared/incident-state-views';
import { IncidentQuickDrawerBody } from './incident-quick-drawer-body';

export type QuickDrawerModalRequest =
  | { type: 'confirm'; incident: IncidentSummary }
  | { type: 'dismiss'; incident: IncidentSummary }
  | { type: 'severity'; incident: IncidentSummary }
  | { type: 'resolve'; incident: IncidentSummary }
  | { type: 'close'; incident: IncidentSummary };

export function IncidentQuickDrawer({
  incidentId,
  canManageIncidents,
  hasExternalModalOpen,
  onClose,
  onOpenModal,
}: {
  incidentId: string;
  canManageIncidents: boolean;
  hasExternalModalOpen: boolean;
  onClose: () => void;
  onOpenModal: (_req: QuickDrawerModalRequest) => void;
}) {
  const detailQuery = useIncidentDetailQuery(incidentId, Boolean(incidentId));
  const detail = detailQuery.data;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !hasExternalModalOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasExternalModalOpen, onClose]);

  const actions = detail
    ? getAllowedIncidentActions(detail.status, canManageIncidents)
    : null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 light:bg-slate-900/25"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Incident quick triage drawer"
        className="relative z-10 flex h-full w-full max-w-[600px] flex-col border-l border-border bg-background shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-surface-1 px-5 py-4">
          <div className="min-w-0 space-y-1.5">
            <CopyableUserId value={incidentId} size="xs" />
            <h2 className="text-base font-semibold text-foreground text-balance">
              {detail?.title ?? 'Loading incident…'}
            </h2>
            {detail ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <IncidentSeverityBadge
                  severity={detail.severity}
                  derivedSeverity={detail.derived_severity}
                />
                <IncidentStatusBadge status={detail.status} />
                <RecoveryObservedBadge observed={detail.recovery_observed} />
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={INCIDENT_ROUTES.detail(incidentId)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Open War Room</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close triage drawer"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {detail && actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface-2/60 px-5 py-2.5">
            {actions.canConfirm ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'confirm', incident: detail })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Confirm & Dispatch AI SRE
              </button>
            ) : null}
            {actions.canDismiss ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'dismiss', incident: detail })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-critical/40 bg-critical/10 px-3 text-xs font-medium text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Dismiss
              </button>
            ) : null}
            {actions.canResolve ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'resolve', incident: detail })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Resolve Incident
              </button>
            ) : null}
            {actions.canClose ? (
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'close', incident: detail })}
                className="inline-flex h-8 cursor-pointer items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Close Incident
              </button>
            ) : null}
            {actions.canOverrideSeverity ? (
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: 'severity', incident: detail })
                }
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Override Severity
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          {detailQuery.isError ? (
            <IncidentErrorState
              error={detailQuery.error}
              fallbackMessage="Could not load incident details."
              onRetry={() => void detailQuery.refetch()}
              isRetrying={detailQuery.isFetching}
            />
          ) : detailQuery.isLoading || !detail ? (
            <IncidentTableSkeleton rows={4} />
          ) : (
            <IncidentQuickDrawerBody detail={detail} />
          )}
        </div>
      </aside>
    </div>
  );
}
