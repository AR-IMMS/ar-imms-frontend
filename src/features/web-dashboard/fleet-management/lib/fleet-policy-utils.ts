import type { FleetAgentRuntime } from '@/types/fleet-inventory';
import type {
  FleetPolicyDetail,
  FleetPolicySelector,
  FleetPolicySummaryItem,
  FleetPolicyView,
} from '@/types/fleet-rollout';

export interface PolicyDraftPreviewResult {
  matchedAgentIds: string[];
  conflictAgentIds: string[];
  competingPolicies: FleetPolicyView[];
  keySuggestions: string[];
  valueSuggestionsByKey: Record<string, string[]>;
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
  existingPolicies: readonly FleetPolicySummaryItem[]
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
  const conflictAgentSet = new Set<string>();

  if (draftEnabled && matchedAgentIds.length > 0) {
    for (const item of existingPolicies) {
      const { policy } = item;
      if (
        !policy.enabled ||
        policy.policy_id === editingPolicyId ||
        policy.desired_revision_id === draftRevisionId
      ) {
        continue;
      }

      let hasOverlap = false;
      for (const rt of runtimes) {
        if (
          matchedSet.has(rt.agent_id) &&
          doesAgentRuntimeMatchSelector(rt, policy.selector)
        ) {
          conflictAgentSet.add(rt.agent_id);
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
    conflictAgentIds: Array.from(conflictAgentSet),
    competingPolicies,
    keySuggestions: Array.from(keySet),
    valueSuggestionsByKey,
  };
}

export function findCompetingPoliciesForAgent(
  agentId: string,
  currentPolicy: FleetPolicyDetail,
  otherPolicies: readonly FleetPolicyDetail[]
): FleetPolicyDetail[] {
  return otherPolicies.filter(
    (other) =>
      other.enabled &&
      other.policy_id !== currentPolicy.policy_id &&
      other.desired_revision_id !== currentPolicy.desired_revision_id &&
      (other.matched_agents.includes(agentId) ||
        other.conflict_agents.includes(agentId))
  );
}
