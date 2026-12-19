'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Eye } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import Stat from '@/components/common/stat';
import { useFleetAgentListQuery } from '@/hooks/fleet/use-fleet-inventory-queries';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type { FleetAgent, FleetAgentRuntime } from '@/types/fleet-inventory';
import type {
  FleetPolicySelector,
  FleetPolicySummaryItem,
} from '@/types/fleet-rollout';
import {
  FLEET_POLICY_RUNTIME_PREVIEW_LIMIT,
  FLEET_PREFLIGHT_CONCURRENCY,
} from '../../lib/fleet-constants';
import { runBoundedTasks } from '../../lib/fleet-deployment-utils';
import {
  evaluatePolicyDraftPreview,
  type PolicyDraftOverlapWarning,
} from '../../lib/fleet-policy-utils';
import { FleetOsBadge } from '../shared/fleet-status-badge';

const SAMPLE_PREVIEW_LIMIT = 10;

interface PolicyPreviewPaneProps {
  selector: FleetPolicySelector;
  desiredRevisionId: string;
  editingPolicyId?: string;
  enabled: boolean;
  priority?: number;
  selectorCel?: string;
  existingPolicies: FleetPolicySummaryItem[];
  onSuggestionsChange?: (
    _keys: string[],
    _valuesByKey: Record<string, string[]>
  ) => void;
}

export function PolicyPreviewPane({
  selector,
  desiredRevisionId,
  editingPolicyId,
  enabled,
  priority = 0,
  selectorCel,
  existingPolicies,
  onSuggestionsChange,
}: PolicyPreviewPaneProps) {
  const [runtimeMap, setRuntimeMap] = useState<
    Record<string, FleetAgentRuntime>
  >({});
  const [loadedCount, setLoadedCount] = useState(0);

  const agentsQuery = useFleetAgentListQuery({
    limit: FLEET_POLICY_RUNTIME_PREVIEW_LIMIT,
    trust_status: 'ACTIVE',
  });

  const activeAgents: FleetAgent[] = useMemo(
    () => agentsQuery.data?.data ?? [],
    [agentsQuery.data?.data]
  );
  const hasMoreAgents = Boolean(agentsQuery.data?.pagination.next_cursor);
  const hasCelPreviewNote = Boolean(
    selectorCel && selectorCel.trim().length > 0
  );

  useEffect(() => {
    if (activeAgents.length === 0) {
      return;
    }
    const controller = new AbortController();
    const ids = activeAgents.map((agent) => agent.agent_id);

    void runBoundedTasks(
      ids,
      FLEET_PREFLIGHT_CONCURRENCY,
      async (agentId) => {
        try {
          const res = await fleetInventoryService.getAgentRuntime(agentId);
          if (!controller.signal.aborted) {
            setRuntimeMap((prev) => ({ ...prev, [agentId]: res.data }));
          }
        } catch {
          // Offline or unavailable runtime is simply skipped in client preview.
        } finally {
          if (!controller.signal.aborted) {
            setLoadedCount((prev) => prev + 1);
          }
        }
      },
      controller.signal
    );

    return () => controller.abort();
  }, [activeAgents]);

  const runtimes = useMemo(() => Object.values(runtimeMap), [runtimeMap]);
  const preview = useMemo(
    () =>
      evaluatePolicyDraftPreview(
        selector,
        desiredRevisionId,
        editingPolicyId,
        enabled,
        runtimes,
        existingPolicies,
        priority
      ),
    [
      desiredRevisionId,
      editingPolicyId,
      enabled,
      existingPolicies,
      priority,
      runtimes,
      selector,
    ]
  );

  const agentById = useMemo(() => {
    const map = new Map<string, FleetAgent>();
    for (const agent of activeAgents) {
      map.set(agent.agent_id, agent);
    }
    return map;
  }, [activeAgents]);

  useEffect(() => {
    onSuggestionsChange?.(
      preview.keySuggestions,
      preview.valueSuggestionsByKey
    );
  }, [
    onSuggestionsChange,
    preview.keySuggestions,
    preview.valueSuggestionsByKey,
  ]);

  const overlapByAgent = useMemo(() => {
    const map = new Map<string, PolicyDraftOverlapWarning>();
    for (const warning of preview.overlapWarnings) {
      if (!map.has(warning.agentId) || !warning.draftWins) {
        map.set(warning.agentId, warning);
      }
    }
    return map;
  }, [preview.overlapWarnings]);
  const overlapAgentCount = overlapByAgent.size;
  const sampleMatched = preview.matchedAgentIds.slice(0, SAMPLE_PREVIEW_LIMIT);
  const isScanning =
    agentsQuery.isLoading ||
    (activeAgents.length > 0 && loadedCount < activeAgents.length);

  return (
    <div className="space-y-3.5 text-xs">
      <DetailSection
        title="Live Fleet Match Preview"
        icon={<Eye className="size-3.5 text-primary" strokeWidth={1.8} />}
        rightSlot={
          isScanning ? (
            <span className="font-mono text-muted-foreground">Sampling…</span>
          ) : (
            <span className="font-mono tabular-nums text-muted-foreground">
              {runtimes.length}/{activeAgents.length} live
              {hasMoreAgents
                ? ` (top ${FLEET_POLICY_RUNTIME_PREVIEW_LIMIT})`
                : ''}
            </span>
          )
        }
      >
        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-3 gap-2">
            <Stat
              label="Matched"
              value={String(preview.matchedAgentIds.length)}
              tone={
                preview.matchedAgentIds.length > 0
                  ? 'text-neon-green'
                  : undefined
              }
            />
            <Stat
              label="Overlap"
              value={String(overlapAgentCount)}
              tone={overlapAgentCount > 0 ? 'text-amber' : undefined}
            />
            <Stat
              label="Competing"
              value={String(preview.competingPolicies.length)}
              tone={
                preview.competingPolicies.length > 0 ? 'text-amber' : undefined
              }
            />
          </div>

          {hasCelPreviewNote ? (
            <p className="rounded border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-primary">
              Client preview evaluates exact key-value rows; server applies the
              CEL predicate during policy reconciliation.
            </p>
          ) : null}

          {preview.competingPolicies.length > 0 ? (
            <div
              role="alert"
              className="space-y-1.5 rounded-md border border-amber/40 bg-amber/10 p-3 text-amber"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Selector overlap with {preview.competingPolicies.length}{' '}
                  active{' '}
                  {preview.competingPolicies.length === 1
                    ? 'policy'
                    : 'policies'}
                </span>
              </div>
              <p className="text-foreground">
                Matched agents also match{' '}
                <span className="font-mono">
                  {preview.competingPolicies.map((p) => p.name).join(', ')}
                </span>
                . Tie-breaking resolves deterministically by selector key count,
                then most recent <span className="font-mono">updated_at</span>,
                then <span className="font-mono">policy_id</span>.
              </p>
            </div>
          ) : null}

          {Object.keys(selector).length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
              Add at least one selector key=value pair to preview matching
              agents.
            </div>
          ) : sampleMatched.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
              No sampled online agents match this exact selector yet.
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-background">
              {sampleMatched.map((agentId) => {
                const rt = runtimeMap[agentId];
                const nodeName = agentById.get(agentId)?.node?.name;
                const overlap = overlapByAgent.get(agentId);

                return (
                  <div
                    key={agentId}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono font-medium text-foreground">
                        {nodeName ?? `Agent ${agentId.slice(0, 8)}`}
                      </div>
                      <div className="font-mono text-muted-foreground">
                        {agentId.slice(0, 13)}…
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rt?.os ? <FleetOsBadge os={rt.os} /> : null}
                      {rt?.env ? (
                        <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-muted-foreground">
                          {rt.env}
                        </span>
                      ) : null}
                      {overlap ? (
                        <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 font-mono text-amber">
                          {overlap.draftWins
                            ? 'Takes Precedence'
                            : 'Overridden'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DetailSection>
    </div>
  );
}
