'use client';

import { useState } from 'react';
import { ArrowUpRight, LockOpen, ShieldAlert, Users } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetAgent } from '@/types/fleet-inventory';
import type {
  FleetPolicyDetail,
  FleetPolicyOverrideWarning,
} from '@/types/fleet-rollout';

type InspectorTab = 'overridden' | 'overrides' | 'matched';

interface PolicyInspectorAgentsProps {
  policy: FleetPolicyDetail;
  agentLookup: Map<string, FleetAgent>;
  canExecuteRollout: boolean;
  onInspectAgent: (_agentId: string) => void;
  onSelectPolicy: (_policyId: string) => void;
  onRequestReleaseOverride: (_agentId: string) => void;
}

export function PolicyInspectorAgents({
  policy,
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

  const warningsByAgent = new Map<string, FleetPolicyOverrideWarning>();
  for (const warning of policy.overridden_warnings) {
    warningsByAgent.set(warning.agent_id, warning);
  }
  const overriddenAgentIds = policy.overridden_warnings.map((w) => w.agent_id);

  const defaultTab: InspectorTab =
    overriddenAgentIds.length > 0
      ? 'overridden'
      : policy.overridden_manual_agents.length > 0
        ? 'overrides'
        : 'matched';

  const activeTab =
    tabSelection?.policyId === policy.policy_id ? tabSelection.tab : defaultTab;

  const overrideSet = new Set(policy.overridden_manual_agents);

  const listIds =
    activeTab === 'overridden'
      ? overriddenAgentIds
      : activeTab === 'overrides'
        ? policy.overridden_manual_agents
        : policy.matched_agents;

  const tabs: ReadonlyArray<{
    id: InspectorTab;
    label: string;
    count: number;
  }> = [
    {
      id: 'overridden',
      label: 'Overridden',
      count: overriddenAgentIds.length,
    },
    {
      id: 'overrides',
      label: 'Manual Locks',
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
              const warning = warningsByAgent.get(agentId);
              const isManualOverride = overrideSet.has(agentId);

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
                      {warning ? (
                        <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                          OVERRIDDEN
                        </span>
                      ) : null}
                      {isManualOverride ? (
                        <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                          MANUAL
                        </span>
                      ) : null}
                      {!warning && !isManualOverride ? (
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

                  {activeTab === 'overridden' && warning ? (
                    <div className="rounded border border-amber/30 bg-amber/10 px-2.5 py-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-amber">
                        <ShieldAlert
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Outranked by winning policy:</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectPolicy(warning.winning_policy_id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-amber/40 bg-background px-2 py-0.5 font-mono text-foreground hover:border-primary/50"
                        >
                          <span>{warning.winning_policy_name}</span>
                          <span className="text-muted-foreground">
                            ({warning.winning_policy_id.slice(0, 8)})
                          </span>
                        </button>
                      </div>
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
