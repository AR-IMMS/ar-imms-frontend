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
import { evaluatePolicyDraftPreview } from '../../lib/fleet-policy-utils';
import { FleetOsBadge } from '../shared/fleet-status-badge';

const SAMPLE_PREVIEW_LIMIT = 10;

interface PolicyPreviewPaneProps {
  selector: FleetPolicySelector;
  selectorCel?: string;
  desiredRevisionId: string;
  editingPolicyId?: string;
  enabled: boolean;
  existingPolicies: FleetPolicySummaryItem[];
  onSuggestionsChange?: (
    _keys: string[],
    _valuesByKey: Record<string, string[]>
  ) => void;
}

export function PolicyPreviewPane({
  selector,
  selectorCel,
  desiredRevisionId,
  editingPolicyId,
  enabled,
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
        existingPolicies
      ),
    [
      desiredRevisionId,
      editingPolicyId,
      enabled,
      existingPolicies,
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

  const conflictSet = new Set(preview.conflictAgentIds);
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
              label="Conflicts"
              value={String(preview.conflictAgentIds.length)}
              tone={
                preview.conflictAgentIds.length > 0
                  ? 'text-critical'
                  : undefined
              }
            />
            <Stat
              label="Competing"
              value={String(preview.competingPolicies.length)}
              tone={
                preview.competingPolicies.length > 0 ? 'text-amber' : undefined
              }
            />
          </div>

          {preview.competingPolicies.length > 0 ? (
            <div
              role="alert"
              className="space-y-1.5 rounded-md border border-amber/40 bg-amber/10 p-3 text-amber"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Conflict detected with {preview.competingPolicies.length}{' '}
                  active{' '}
                  {preview.competingPolicies.length === 1
                    ? 'policy'
                    : 'policies'}
                </span>
              </div>
              <p className="text-foreground">
                Matched agents overlapping{' '}
                <span className="font-mono">
                  {preview.competingPolicies.map((p) => p.name).join(', ')}
                </span>{' '}
                will fail safely to{' '}
                <span className="font-mono font-semibold">CONFLICT</span> until
                selectors or enabled states are resolved. You can still save to
                inspect conflicts.
              </p>
            </div>
          ) : null}

          {selectorCel ? (
            <div className="rounded-md border border-border bg-background p-4 text-center text-muted-foreground">
              CEL expression{' '}
              <span className="font-mono text-foreground">{selectorCel}</span>{' '}
              is validated and evaluated server-side against live agents when
              saved.
            </div>
          ) : Object.keys(selector).length === 0 ? (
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
                const hasConflict = conflictSet.has(agentId);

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
                      {hasConflict ? (
                        <span className="rounded border border-critical/40 bg-critical/10 px-1.5 py-0.5 font-mono text-critical">
                          Conflict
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
