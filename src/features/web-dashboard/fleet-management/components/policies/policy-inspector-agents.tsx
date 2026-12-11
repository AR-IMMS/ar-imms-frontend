'use client';

import { useState } from 'react';
import { ArrowUpRight, LockOpen, ShieldAlert, Users } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAgent } from '@/types/fleet-inventory';
import type { FleetPolicyDetail } from '@/types/fleet-rollout';
import { findCompetingPoliciesForAgent } from '../../lib/fleet-policy-utils';

type InspectorTab = 'conflicts' | 'overrides' | 'matched';

interface PolicyInspectorAgentsProps {
  policy: FleetPolicyDetail;
  otherPolicies: FleetPolicyDetail[];
  agentLookup: Map<string, FleetAgent>;
  canExecuteRollout: boolean;
  onInspectAgent: (_agentId: string) => void;
  onSelectPolicy: (_policyId: string) => void;
  onRequestReleaseOverride: (_agentId: string) => void;
}

export function PolicyInspectorAgents({
  policy,
  otherPolicies,
  agentLookup,
  canExecuteRollout,
  onInspectAgent,
  onSelectPolicy,
  onRequestReleaseOverride,
}: PolicyInspectorAgentsProps) {
  const [tabSelection, setTabSelection] = useState<{
    policyId: string;
    tab: InspectorTab;
  } | null>(null);

  const defaultTab: InspectorTab =
    policy.conflict_agents.length > 0
      ? 'conflicts'
      : policy.overridden_manual_agents.length > 0
        ? 'overrides'
        : 'matched';

  const activeTab =
    tabSelection?.policyId === policy.policy_id ? tabSelection.tab : defaultTab;

  const conflictSet = new Set(policy.conflict_agents);
  const overrideSet = new Set(policy.overridden_manual_agents);

  const listIds =
    activeTab === 'conflicts'
      ? policy.conflict_agents
      : activeTab === 'overrides'
        ? policy.overridden_manual_agents
        : policy.matched_agents;

  const tabs: ReadonlyArray<{
    id: InspectorTab;
    label: string;
    count: number;
  }> = [
    {
      id: 'conflicts',
      label: 'Conflicts',
      count: policy.conflict_agents.length,
    },
    {
      id: 'overrides',
      label: 'Overrides',
      count: policy.overridden_manual_agents.length,
    },
    {
      id: 'matched',
      label: 'Matched',
      count: policy.matched_agents.length,
    },
  ];

  return (
    <DetailSection
      title="Targeted Agents"
      rightSlot={
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {policy.matched_agents.length}
        </span>
      }
      icon={<Users className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <div className="space-y-3 p-3.5 text-xs">
        <div
          role="tablist"
          aria-label="Policy agent breakdown"
          className="flex flex-wrap gap-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setTabSelection({ policyId: policy.policy_id, tab: tab.id })
                }
                className={`h-7 cursor-pointer rounded border px-2.5 font-mono font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {listIds.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
            No agents in this category.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-background">
            {listIds.map((agentId) => {
              const nodeName = agentLookup.get(agentId)?.node?.name;
              const isConflict = conflictSet.has(agentId);
              const isOverridden = overrideSet.has(agentId);
              const competing =
                activeTab === 'conflicts'
                  ? findCompetingPoliciesForAgent(
                      agentId,
                      policy,
                      otherPolicies
                    )
                  : [];

              return (
                <div key={agentId} className="space-y-2 px-3 py-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono font-semibold text-foreground">
                          {nodeName ?? `Agent ${agentId.slice(0, 8)}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectAgent(agentId)}
                          title="Inspect agent in Fleet Inventory"
                          aria-label={`Inspect agent ${agentId}`}
                          className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ArrowUpRight
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                      <CopyableUserId value={agentId} size="xs" />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isConflict ? (
                        <span className="rounded border border-critical/40 bg-critical/10 px-1.5 py-0.5 font-mono text-critical">
                          CONFLICT
                        </span>
                      ) : null}
                      {isOverridden ? (
                        <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                          MANUAL
                        </span>
                      ) : null}
                      {!isConflict && !isOverridden ? (
                        <span className="rounded border border-neon-green/35 bg-neon-green/10 px-1.5 py-0.5 font-mono text-neon-green">
                          POLICY
                        </span>
                      ) : null}
                      {activeTab === 'overrides' && canExecuteRollout ? (
                        <button
                          type="button"
                          onClick={() => onRequestReleaseOverride(agentId)}
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-amber/40 bg-amber/10 px-2 font-medium text-amber transition-colors hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <LockOpen className="size-3" aria-hidden="true" />
                          <span>Release Override</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {activeTab === 'conflicts' ? (
                    <div className="rounded border border-critical/30 bg-critical/10 px-2.5 py-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-critical">
                        <ShieldAlert
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Competing policies (different revision):</span>
                      </div>
                      {competing.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {competing.map((other) => (
                            <button
                              key={other.policy_id}
                              type="button"
                              onClick={() => onSelectPolicy(other.policy_id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-critical/40 bg-background px-2 py-0.5 font-mono text-foreground hover:border-primary/50"
                            >
                              <span>{other.name}</span>
                              <span className="text-muted-foreground">
                                ({other.desired_revision_id.slice(0, 8)})
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-0.5 text-muted-foreground">
                          Another enabled policy targets this agent with a
                          different revision.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DetailSection>
  );
}
