'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Pencil, ShieldCheck, Trash2, X } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { useReleaseFleetManualLockMutation } from '@/hooks/fleet/use-fleet-rollout-mutations';
import { useFleetPolicyQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import { queryKeys } from '@/lib/react-query/query-keys';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import type {
  FleetPolicyDetail,
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';
import { useFleetAgentLookup } from '../../hooks/useFleetAgentLookup';
import { useFleetStore } from '../../hooks/useFleetStore';
import { FLEET_DEFAULT_STALE_TIME_MS } from '../../lib/fleet-constants';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import { PolicyInspectorAgents } from './policy-inspector-agents';
import { PolicyInspectorRuleSection } from './policy-inspector-rule-section';

interface PolicyInspectorPanelProps {
  policyId: string;
  allSummaryItems: FleetPolicySummaryItem[];
  canManagePolicies: boolean;
  canExecuteRollout: boolean;
  hasExternalModalOpen?: boolean;
  onClose: () => void;
  onSelectPolicy: (_policyId: string) => void;
  onEditPolicy: (_policy: FleetPolicyView) => void;
  onDeletePolicy: (_policy: FleetPolicyView) => void;
}

export function PolicyInspectorPanel({
  policyId,
  allSummaryItems,
  canManagePolicies,
  canExecuteRollout,
  hasExternalModalOpen = false,
  onClose,
  onSelectPolicy,
  onEditPolicy,
  onDeletePolicy,
}: PolicyInspectorPanelProps) {
  const router = useRouter();
  const headingId = useId();
  const setSelectedAgentId = useFleetStore((s) => s.setSelectedAgentId);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);
  const [releaseAgentId, setReleaseAgentId] = useState<string | null>(null);

  const policyQuery = useFleetPolicyQuery(policyId, true);
  const releaseMutation = useReleaseFleetManualLockMutation();

  useEffect(() => {
    if (releaseAgentId || hasExternalModalOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasExternalModalOpen, onClose, releaseAgentId]);

  const policy = policyQuery.data?.data;
  const referencedAgentIds = useMemo(
    () =>
      policy
        ? [
            ...policy.matched_agents,
            ...policy.conflict_agents,
            ...policy.overridden_manual_agents,
          ]
        : [],
    [policy]
  );
  const agentLookup = useFleetAgentLookup(referencedAgentIds, true);
  const conflictCandidateIds = useMemo(
    () =>
      policy && policy.conflict_agents.length > 0
        ? allSummaryItems
            .filter(
              (item) =>
                item.policy.enabled &&
                item.policy.policy_id !== policy.policy_id &&
                item.conflict_count > 0
            )
            .map((item) => item.policy.policy_id)
        : [],
    [allSummaryItems, policy]
  );

  const otherPolicyQueries = useQueries({
    queries: conflictCandidateIds.map((id) => ({
      queryKey: queryKeys.fleetConfig.policies.detail(id),
      queryFn: () => fleetConfigService.getPolicy(id),
      enabled: Boolean(policyId),
      staleTime: FLEET_DEFAULT_STALE_TIME_MS,
    })),
  });

  const otherPolicies: FleetPolicyDetail[] = useMemo(
    () =>
      otherPolicyQueries
        .map((q) => q.data?.data)
        .filter((item): item is FleetPolicyDetail => Boolean(item)),
    [otherPolicyQueries]
  );

  const releaseError = releaseMutation.isError
    ? isApiError(releaseMutation.error)
      ? releaseMutation.error.message
      : 'Unable to release MANUAL lock.'
    : undefined;

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/45 light:bg-slate-900/25"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-border bg-background shadow-xl max-w-[500px]"
      >
        <header className="shrink-0 space-y-2.5 border-b border-border bg-surface-1 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold uppercase text-primary">
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  Policy
                </span>
                {policy ? (
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-xs font-medium ${
                      policy.enabled
                        ? 'border-neon-green/35 bg-neon-green/10 text-neon-green'
                        : 'border-border bg-surface-2 text-muted-foreground'
                    }`}
                  >
                    {policy.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                ) : null}
              </div>

              <h2
                id={headingId}
                className="truncate text-base font-semibold text-foreground"
              >
                {policy?.name ?? `Policy ${policyId.slice(0, 8)}`}
              </h2>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">ID</span>
                <CopyableUserId value={policyId} />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {policy && canManagePolicies ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEditPolicy(policy)}
                    title="Edit policy"
                    aria-label="Edit selected policy"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePolicy(policy)}
                    title="Delete policy"
                    aria-label="Delete selected policy"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-muted-foreground transition-colors hover:border-critical/50 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close policy detail panel"
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {policyQuery.isError ? (
            <FleetErrorState
              error={policyQuery.error}
              onRetry={() => void policyQuery.refetch()}
              isRetrying={policyQuery.isFetching}
            />
          ) : !policy ? (
            <FleetTableSkeleton rows={5} />
          ) : (
            <>
              <PolicyInspectorRuleSection
                policy={policy}
                onOpenRevision={(revId) => {
                  onClose();
                  setSelectedRevisionId(revId);
                  router.push(FLEET_ROUTES.configurations);
                }}
              />

              <PolicyInspectorAgents
                policy={policy}
                otherPolicies={otherPolicies}
                agentLookup={agentLookup}
                canExecuteRollout={canExecuteRollout}
                onInspectAgent={(agentId) => {
                  onClose();
                  setSelectedAgentId(agentId);
                  router.push(FLEET_ROUTES.inventory);
                }}
                onSelectPolicy={onSelectPolicy}
                onRequestReleaseOverride={(agentId) => {
                  releaseMutation.reset();
                  setReleaseAgentId(agentId);
                }}
              />
            </>
          )}
        </div>
      </aside>

      {releaseAgentId ? (
        <FleetConfirmDialog
          title="Release Manual Ownership Lock?"
          description={`Releases MANUAL lock on agent ${releaseAgentId} so matching enabled policies can reconcile it immediately.`}
          confirmLabel="Release Override"
          tone="amber"
          errorMessage={releaseError}
          isPending={releaseMutation.isPending}
          onCancel={() => {
            releaseMutation.reset();
            setReleaseAgentId(null);
          }}
          onConfirm={() => {
            releaseMutation.mutate(releaseAgentId, {
              onSuccess: () => {
                setReleaseAgentId(null);
                void policyQuery.refetch();
              },
            });
          }}
        />
      ) : null}
    </>
  );
}
