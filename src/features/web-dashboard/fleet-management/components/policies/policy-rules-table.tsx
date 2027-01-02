'use client';

import { ArrowUpRight, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { Switch } from '@/components/ui/switch';
import type {
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';
import { formatSelectorEntries } from '../../lib/fleet-policy-utils';
import {
  FleetEmptyState,
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';

interface PolicyRulesTableProps {
  items: FleetPolicySummaryItem[];
  selectedPolicyId: string | null;
  togglingId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  canManagePolicies: boolean;
  onRetry: () => void;
  onSelectPolicy: (_policyId: string) => void;
  onToggleEnabled: (_policy: FleetPolicyView, _enabled: boolean) => void;
  onEditPolicy: (_policy: FleetPolicyView) => void;
  onDeletePolicy: (_policy: FleetPolicyView) => void;
  onOpenRevision: (_revisionId: string) => void;
  onCreatePolicy: () => void;
}

export function PolicyRulesTable({
  items,
  selectedPolicyId,
  togglingId,
  isLoading,
  isError,
  error,
  isFetching,
  canManagePolicies,
  onRetry,
  onSelectPolicy,
  onToggleEnabled,
  onEditPolicy,
  onDeletePolicy,
  onOpenRevision,
  onCreatePolicy,
}: PolicyRulesTableProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-1">
      {isError ? (
        <FleetErrorState
          error={error}
          fallbackMessage="Unable to load Fleet policies. Check your permissions and try again."
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      ) : isLoading ? (
        <FleetTableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <FleetEmptyState
          icon={ShieldCheck}
          title="No Fleet policies match"
          description="Create an exact-match selector policy to converge agents automatically unless locked by MANUAL."
          action={
            canManagePolicies ? (
              <button
                type="button"
                onClick={onCreatePolicy}
                className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Create Policy
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="custom-scrollbar flex-1 min-h-0 overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface-2">
              <tr className="border-b border-border font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-16 px-3 py-2.5">
                  Active
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Policy
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Selector
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Target Revision
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Compliance
                </th>
                {canManagePolicies ? (
                  <th scope="col" className="w-20 px-3 py-2.5 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {items.map((item) => {
                const { policy } = item;
                const isSelected = selectedPolicyId === policy.policy_id;
                const entries = formatSelectorEntries(policy.selector);

                return (
                  <tr
                    key={policy.policy_id}
                    onClick={() => onSelectPolicy(policy.policy_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-surface-2'
                    }`}
                  >
                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Switch
                        checked={policy.enabled}
                        disabled={
                          !canManagePolicies || togglingId === policy.policy_id
                        }
                        aria-label={`Toggle policy ${policy.name}`}
                        onCheckedChange={(checked) =>
                          onToggleEnabled(policy, Boolean(checked))
                        }
                      />
                    </td>

                    <td className="px-3 py-2.5 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="block max-w-52 truncate font-semibold text-foreground">
                          {policy.name}
                        </span>
                        {typeof policy.priority === 'number' &&
                        policy.priority !== 0 ? (
                          <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-xs tabular-nums text-primary">
                            P{policy.priority}
                          </span>
                        ) : null}
                      </div>
                      <CopyableUserId value={policy.policy_id} size="xs" />
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {entries.map((pair) => (
                            <span
                              key={pair.key}
                              className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-foreground"
                            >
                              {pair.key}={pair.value}
                            </span>
                          ))}
                        </div>
                        {policy.selector_cel ? (
                          <code className="block max-w-64 truncate rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                            CEL: {policy.selector_cel}
                          </code>
                        ) : null}
                      </div>
                    </td>

                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center gap-1">
                        <CopyableUserId
                          value={policy.desired_revision_id}
                          size="xs"
                        />
                        <button
                          type="button"
                          title="Open revision in Configuration Library"
                          aria-label={`Open revision ${policy.desired_revision_id}`}
                          onClick={() =>
                            onOpenRevision(policy.desired_revision_id)
                          }
                          className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ArrowUpRight
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                        <span className="rounded border border-border bg-background px-1.5 py-0.5 text-foreground">
                          {item.matched_count} matched
                        </span>
                        {item.overridden_manual_count > 0 ? (
                          <span className="rounded border border-amber/35 bg-amber/10 px-1.5 py-0.5 text-amber">
                            {item.overridden_manual_count} manual
                          </span>
                        ) : null}
                        {item.overridden_warning_count > 0 ? (
                          <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-semibold text-amber">
                            {item.overridden_warning_count} overridden
                          </span>
                        ) : null}
                      </div>
                    </td>

                    {canManagePolicies ? (
                      <td
                        className="px-3 py-2.5 align-middle text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="Edit policy"
                            aria-label={`Edit policy ${policy.name}`}
                            onClick={() => onEditPolicy(policy)}
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            title="Delete policy"
                            aria-label={`Delete policy ${policy.name}`}
                            onClick={() => onDeletePolicy(policy)}
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
