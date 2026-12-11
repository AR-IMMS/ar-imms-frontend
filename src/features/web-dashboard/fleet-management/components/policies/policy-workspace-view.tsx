'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { FleetPolicyView } from '@/types/fleet-rollout';
import { useFleetStore } from '../../hooks/useFleetStore';
import { FLEET_ROUTES } from '../../lib/fleet-ui-constants';
import { FleetConfirmDialog } from '../shared/fleet-confirm-dialog';
import { FleetCursorPagination } from '../shared/fleet-cursor-pagination';
import { usePolicyWorkspace } from './hooks/use-policy-workspace';
import { PolicyFormModal } from './policy-form-modal';
import { PolicyInspectorPanel } from './policy-inspector-panel';
import { PolicyRulesTable } from './policy-rules-table';
import { PolicyWorkspaceFilters } from './policy-workspace-filters';

export default function PolicyWorkspaceView() {
  const router = useRouter();
  const { canReadFleet, canManagePolicies, canExecuteRollout } =
    useFleetPermissions();

  const selectedPolicyId = useFleetStore((s) => s.selectedPolicyId);
  const setSelectedPolicyId = useFleetStore((s) => s.setSelectedPolicyId);
  const setSelectedRevisionId = useFleetStore((s) => s.setSelectedRevisionId);

  const [formTarget, setFormTarget] = useState<
    { mode: 'create' } | { mode: 'edit'; policy: FleetPolicyView } | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<FleetPolicyView | null>(
    null
  );

  const workspace = usePolicyWorkspace(canReadFleet);

  const deleteError = workspace.deleteMutation.isError
    ? isApiError(workspace.deleteMutation.error)
      ? workspace.deleteMutation.error.message
      : 'Failed to delete policy.'
    : undefined;

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-5 py-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground text-balance">
          Fleet Policies
        </h1>

        {canManagePolicies ? (
          <button
            type="button"
            onClick={() => setFormTarget({ mode: 'create' })}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Create Policy</span>
          </button>
        ) : null}
      </header>

      <div className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-hidden p-5">
        {!canReadFleet ? (
          <p
            role="alert"
            className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
          >
            You do not have permission to view Fleet Policies.
          </p>
        ) : (
          <>
            {workspace.conflictedPolicyCount > 0 ? (
              <div
                role="alert"
                className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-critical/40 bg-critical/10 px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 text-critical">
                  <AlertTriangle
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-semibold">
                    Policy Conflict Detected:
                  </span>
                  <span className="text-foreground">
                    {workspace.conflictedPolicyCount}{' '}
                    {workspace.conflictedPolicyCount === 1
                      ? 'policy has'
                      : 'policies have'}{' '}
                    overlapping selectors ({workspace.totalConflictCount}{' '}
                    conflicted agent assignments failing safely to CONFLICT).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    workspace.setConflictsOnly(!workspace.conflictsOnly)
                  }
                  className="inline-flex h-8 cursor-pointer items-center rounded-md border border-critical/40 bg-surface-1 px-3 font-semibold text-critical transition-colors hover:bg-critical/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {workspace.conflictsOnly
                    ? 'Show All Policies'
                    : 'Isolate Conflicted'}
                </button>
              </div>
            ) : null}

            <PolicyWorkspaceFilters
              searchValue={workspace.searchValue}
              enabledFilter={workspace.enabledFilter}
              conflictsOnly={workspace.conflictsOnly}
              onSearchChange={workspace.setSearchValue}
              onEnabledFilterChange={(next) => {
                setSelectedPolicyId(null);
                workspace.setEnabledFilter(next);
                workspace.pagination.reset();
              }}
              onConflictsOnlyChange={workspace.setConflictsOnly}
            />

            {workspace.toggleError ? (
              <p
                role="alert"
                className="shrink-0 rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-xs text-critical"
              >
                {workspace.toggleError}
              </p>
            ) : null}

            <div className="flex flex-1 min-h-0 flex-col">
              <PolicyRulesTable
                items={workspace.visibleItems}
                selectedPolicyId={selectedPolicyId}
                togglingId={workspace.togglingId}
                isLoading={workspace.isLoading}
                isError={workspace.isError}
                error={workspace.error}
                isFetching={workspace.isFetching}
                canManagePolicies={canManagePolicies}
                onRetry={workspace.retry}
                onSelectPolicy={(id) =>
                  setSelectedPolicyId(selectedPolicyId === id ? null : id)
                }
                onToggleEnabled={workspace.handleToggleEnabled}
                onEditPolicy={(policy) =>
                  setFormTarget({ mode: 'edit', policy })
                }
                onDeletePolicy={(policy) => {
                  workspace.deleteMutation.reset();
                  setDeleteTarget(policy);
                }}
                onOpenRevision={(revId) => {
                  setSelectedRevisionId(revId);
                  router.push(FLEET_ROUTES.configurations);
                }}
                onCreatePolicy={() => setFormTarget({ mode: 'create' })}
              />
            </div>

            <div className="shrink-0">
              <FleetCursorPagination
                pageIndex={workspace.pagination.pageIndex}
                itemCount={workspace.visibleItems.length}
                hasPrevious={workspace.pagination.hasPrevious}
                nextCursor={workspace.pagination.nextCursor}
                canQuery={canReadFleet}
                isLoading={workspace.isLoading}
                isFetching={workspace.pagination.isFetching}
                isError={workspace.pagination.isError}
                onPrevious={() => {
                  setSelectedPolicyId(null);
                  workspace.pagination.goToPrevious();
                }}
                onNext={() => {
                  setSelectedPolicyId(null);
                  workspace.pagination.goToNext(
                    workspace.pagination.nextCursor
                  );
                }}
              />
            </div>
          </>
        )}
      </div>

      {selectedPolicyId && canReadFleet ? (
        <PolicyInspectorPanel
          key={selectedPolicyId}
          policyId={selectedPolicyId}
          allSummaryItems={workspace.allPolicies}
          canManagePolicies={canManagePolicies}
          canExecuteRollout={canExecuteRollout}
          hasExternalModalOpen={Boolean(formTarget || deleteTarget)}
          onClose={() => setSelectedPolicyId(null)}
          onSelectPolicy={(id) => setSelectedPolicyId(id)}
          onEditPolicy={(policy) => setFormTarget({ mode: 'edit', policy })}
          onDeletePolicy={(policy) => {
            workspace.deleteMutation.reset();
            setDeleteTarget(policy);
          }}
        />
      ) : null}

      {formTarget && canManagePolicies ? (
        <PolicyFormModal
          editingPolicy={formTarget.mode === 'edit' ? formTarget.policy : null}
          existingPolicies={workspace.allPolicies}
          onClose={() => setFormTarget(null)}
          onSaved={(savedId) => {
            setFormTarget(null);
            setSelectedPolicyId(savedId);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <FleetConfirmDialog
          title="Delete Policy?"
          description={`Deletes policy "${deleteTarget.name}". Currently running Collector configurations on agents remain untouched until superseded, and conflicted agents will re-evaluate remaining policies.`}
          confirmLabel="Delete Policy"
          tone="danger"
          errorMessage={deleteError}
          isPending={workspace.deleteMutation.isPending}
          onCancel={() => {
            workspace.deleteMutation.reset();
            setDeleteTarget(null);
          }}
          onConfirm={() => {
            workspace.deleteMutation.mutate(deleteTarget.policy_id, {
              onSuccess: () => {
                if (selectedPolicyId === deleteTarget.policy_id) {
                  setSelectedPolicyId(null);
                }
                setDeleteTarget(null);
              },
            });
          }}
        />
      ) : null}
    </div>
  );
}
