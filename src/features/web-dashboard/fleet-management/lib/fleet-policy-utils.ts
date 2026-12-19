import type { FleetAgentRuntime } from '@/types/fleet-inventory';
import type {
  FleetPolicySelector,
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';

export interface PolicyDraftOverlapWarning {
  agentId: string;
  competingPolicy: FleetPolicyView;
  draftWins: boolean;
}

export interface PolicyDraftPreviewResult {
  matchedAgentIds: string[];
  overlapWarnings: PolicyDraftOverlapWarning[];
  competingPolicies: FleetPolicyView[];
  keySuggestions: string[];
  valueSuggestionsByKey: Record<string, string[]>;
}

/**
 * Compares two policies using BE deterministic 4-level precedence:
 * 1) Higher explicit priority wins (`priority ?? 0`)
 * 2) Higher selector key count wins
 * 3) More recent updated_at wins
 * 4) Lexicographically smaller policy_id wins
 * Returns < 0 if `a` outranks `b`.
 */
export function comparePolicyPrecedence(
  a: Pick<
    FleetPolicyView,
    'policy_id' | 'priority' | 'selector' | 'updated_at'
  >,
  b: Pick<FleetPolicyView, 'policy_id' | 'priority' | 'selector' | 'updated_at'>
): number {
  const aPriority = a.priority ?? 0;
  const bPriority = b.priority ?? 0;
  if (aPriority !== bPriority) {
    return bPriority - aPriority;
  }
  const aKeys = Object.keys(a.selector).length;
  const bKeys = Object.keys(b.selector).length;
  if (aKeys !== bKeys) {
    return bKeys - aKeys;
  }
  const aTime = a.updated_at ? Date.parse(a.updated_at) : 0;
  const bTime = b.updated_at ? Date.parse(b.updated_at) : 0;
  if (aTime !== bTime && !Number.isNaN(aTime) && !Number.isNaN(bTime)) {
    return bTime - aTime;
  }
  return a.policy_id.localeCompare(b.policy_id);
}

export function formatSelectorEntries(
  selector: FleetPolicySelector | undefined
): Array<{ key: string; value: string }> {
  if (!selector) {
    return [];
  }
  return Object.entries(selector).map(([key, value]) => ({ key, value }));
}

export function doesAgentRuntimeMatchSelector(
  runtime: FleetAgentRuntime | undefined,
  selector: FleetPolicySelector
): boolean {
  const entries = Object.entries(selector);
  if (!runtime || entries.length === 0) {
    return false;
  }

  for (const [key, expected] of entries) {
    const cleanKey = key.trim();
    const cleanVal = expected.trim();
    if (!cleanKey || !cleanVal) {
      return false;
    }

    if (cleanKey === 'os') {
      if ((runtime.os ?? '') !== cleanVal) {
        return false;
      }
      continue;
    }

    if (cleanKey === 'env') {
      if ((runtime.env ?? '') !== cleanVal) {
        return false;
      }
      continue;
    }

    if (runtime.host_tags?.[cleanKey] !== cleanVal) {
      return false;
    }
  }

  return true;
}

export function evaluatePolicyDraftPreview(
  draftSelector: FleetPolicySelector,
  draftRevisionId: string,
  editingPolicyId: string | undefined,
  draftEnabled: boolean,
  runtimes: readonly FleetAgentRuntime[],
  existingPolicies: readonly FleetPolicySummaryItem[],
  draftPriority = 0
): PolicyDraftPreviewResult {
  const keySet = new Set<string>(['os', 'env']);
  const valueSets: Record<string, Set<string>> = {
    os: new Set(['linux', 'windows']),
    env: new Set(),
  };

  for (const rt of runtimes) {
    if (rt.os) valueSets.os.add(rt.os);
    if (rt.env) valueSets.env.add(rt.env);
    for (const [tagKey, tagVal] of Object.entries(rt.host_tags ?? {})) {
      keySet.add(tagKey);
      if (!valueSets[tagKey]) {
        valueSets[tagKey] = new Set();
      }
      if (tagVal) {
        valueSets[tagKey].add(tagVal);
      }
    }
  }

  const matchedAgentIds = runtimes
    .filter((rt) => doesAgentRuntimeMatchSelector(rt, draftSelector))
    .map((rt) => rt.agent_id);
  const matchedSet = new Set(matchedAgentIds);

  const competingPolicies: FleetPolicyView[] = [];
  const overlapWarnings: PolicyDraftOverlapWarning[] = [];

  if (draftEnabled && matchedAgentIds.length > 0) {
    const draftCandidate: Pick<
      FleetPolicyView,
      'policy_id' | 'priority' | 'selector' | 'updated_at'
    > = {
      policy_id: editingPolicyId ?? '\uffff',
      priority: draftPriority,
      selector: draftSelector,
      updated_at: new Date().toISOString(),
    };

    for (const item of existingPolicies) {
      const { policy } = item;
      if (
        !policy.enabled ||
        policy.policy_id === editingPolicyId ||
        policy.desired_revision_id === draftRevisionId
      ) {
        continue;
      }

      const draftWins = comparePolicyPrecedence(draftCandidate, policy) < 0;
      let hasOverlap = false;
      for (const rt of runtimes) {
        if (
          matchedSet.has(rt.agent_id) &&
          doesAgentRuntimeMatchSelector(rt, policy.selector)
        ) {
          overlapWarnings.push({
            agentId: rt.agent_id,
            competingPolicy: policy,
            draftWins,
          });
          hasOverlap = true;
        }
      }
      if (hasOverlap) {
        competingPolicies.push(policy);
      }
    }
  }

  const valueSuggestionsByKey: Record<string, string[]> = {};
  for (const [key, set] of Object.entries(valueSets)) {
    valueSuggestionsByKey[key] = Array.from(set).sort();
  }

  return {
    matchedAgentIds,
    overlapWarnings,
    competingPolicies,
    keySuggestions: Array.from(keySet),
    valueSuggestionsByKey,
  };
}
