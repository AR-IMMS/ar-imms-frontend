'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import { fleetConfigService } from '@/services/fleet-config/fleet-config-service';
import { fleetInventoryService } from '@/services/fleet-inventory/fleet-inventory-service';
import type {
  FleetAgentRuntime,
  FleetCompatibilityCheckResult,
} from '@/types/fleet-inventory';
import type { FleetAssignment } from '@/types/fleet-rollout';
import { FLEET_PREFLIGHT_CONCURRENCY } from '../../../lib/fleet-constants';
import { runBoundedTasks } from '../../../lib/fleet-deployment-utils';

export interface PreflightAgentEntry {
  agentId: string;
  status: 'pending' | 'done' | 'error';
  compatibility?: FleetCompatibilityCheckResult;
  runtime?: FleetAgentRuntime;
  assignment?: FleetAssignment | null;
  error?: string;
}

export interface PreflightStats {
  total: number;
  completed: number;
  readyOnline: number;
  alreadyCurrent: number;
  offlinePending: number;
  manualLocked: number;
  incompatible: number;
  checkErrors: number;
}

interface PreflightRunState {
  runKey: string;
  entries: Record<string, PreflightAgentEntry>;
}

async function inspectSingleAgent(
  agentId: string,
  revisionId: string
): Promise<PreflightAgentEntry> {
  const [compatRes, runtimeRes, assignRes] = await Promise.allSettled([
    fleetInventoryService.checkAgentCompatibility(agentId, {
      revision_id: revisionId,
    }),
    fleetInventoryService.getAgentRuntime(agentId),
    fleetRolloutServiceAssignment(agentId),
  ]);

  if (compatRes.status === 'rejected') {
    const err = compatRes.reason;
    return {
      agentId,
      status: 'error',
      error: isApiError(err) ? err.message : 'Compatibility pre-flight failed.',
    };
  }

  return {
    agentId,
    status: 'done',
    compatibility: compatRes.value.data,
    ...(runtimeRes.status === 'fulfilled'
      ? { runtime: runtimeRes.value.data }
      : {}),
    ...(assignRes.status === 'fulfilled'
      ? { assignment: assignRes.value?.data ?? null }
      : {}),
  };
}

async function fleetRolloutServiceAssignment(agentId: string) {
  return fleetConfigService.getAgentAssignment(agentId);
}

export function computePreflightStats(
  agentIds: readonly string[],
  entriesByAgent: Record<string, PreflightAgentEntry>,
  revisionId: string
): PreflightStats {
  let completed = 0;
  let readyOnline = 0;
  let alreadyCurrent = 0;
  let offlinePending = 0;
  let manualLocked = 0;
  let incompatible = 0;
  let checkErrors = 0;

  for (const agentId of agentIds) {
    const entry = entriesByAgent[agentId];
    if (!entry || entry.status === 'pending') {
      continue;
    }
    completed += 1;
    if (entry.status === 'error') {
      checkErrors += 1;
      continue;
    }
    if (entry.compatibility?.compatible === false) {
      incompatible += 1;
    } else if (entry.runtime && !entry.runtime.live) {
      offlinePending += 1;
    } else if (
      entry.compatibility?.compatible === true &&
      entry.runtime?.live === true
    ) {
      readyOnline += 1;
    }
    if (entry.assignment?.managed_by === 'MANUAL') {
      manualLocked += 1;
    }
    if (
      entry.assignment?.desired_revision_id === revisionId &&
      entry.assignment?.state === 'EFFECTIVE'
    ) {
      alreadyCurrent += 1;
    }
  }

  return {
    total: agentIds.length,
    completed,
    readyOnline,
    alreadyCurrent,
    offlinePending,
    manualLocked,
    incompatible,
    checkErrors,
  };
}

export function useDeploymentPreflight(
  revisionId: string,
  agentIds: readonly string[],
  enabled: boolean
) {
  const [runNonce, setRunNonce] = useState(0);
  const [runState, setRunState] = useState<PreflightRunState>({
    runKey: '',
    entries: {},
  });
  const activeRunRef = useRef<AbortController | null>(null);

  const runKey = `${runNonce}|${revisionId}|${agentIds.join(',')}`;

  const executeAgentCheck = useCallback(
    async (
      targetRunKey: string,
      targetAgentId: string,
      signal: AbortSignal
    ) => {
      const entry = await inspectSingleAgent(targetAgentId, revisionId);
      if (signal.aborted) {
        return;
      }
      setRunState((prev) => {
        const baseEntries = prev.runKey === targetRunKey ? prev.entries : {};
        return {
          runKey: targetRunKey,
          entries: {
            ...baseEntries,
            [targetAgentId]: entry,
          },
        };
      });
    },
    [revisionId]
  );

  useEffect(() => {
    if (!enabled || !revisionId || agentIds.length === 0) {
      return;
    }

    const controller = new AbortController();
    activeRunRef.current = controller;

    void runBoundedTasks(
      agentIds,
      FLEET_PREFLIGHT_CONCURRENCY,
      (agentId) => executeAgentCheck(runKey, agentId, controller.signal),
      controller.signal
    );

    return () => {
      controller.abort();
      if (activeRunRef.current === controller) {
        activeRunRef.current = null;
      }
    };
  }, [agentIds, enabled, executeAgentCheck, revisionId, runKey]);

  const entriesByAgent = useMemo(() => {
    const activeEntries = runState.runKey === runKey ? runState.entries : {};
    const mapped: Record<string, PreflightAgentEntry> = {};
    for (const agentId of agentIds) {
      mapped[agentId] = activeEntries[agentId] ?? {
        agentId,
        status: 'pending',
      };
    }
    return mapped;
  }, [agentIds, runKey, runState.entries, runState.runKey]);

  const isRunning = useMemo(
    () =>
      enabled &&
      Boolean(revisionId) &&
      agentIds.some((id) => entriesByAgent[id]?.status === 'pending'),
    [agentIds, enabled, entriesByAgent, revisionId]
  );

  const stats: PreflightStats = useMemo(
    () => computePreflightStats(agentIds, entriesByAgent, revisionId),
    [agentIds, entriesByAgent, revisionId]
  );

  const incompatibleIds = useMemo(
    () =>
      agentIds.filter(
        (id) =>
          entriesByAgent[id]?.status === 'done' &&
          entriesByAgent[id]?.compatibility?.compatible === false
      ),
    [agentIds, entriesByAgent]
  );

  const retryAgent = useCallback(
    (agentId: string) => {
      if (!revisionId) {
        return;
      }
      setRunState((prev) => {
        const baseEntries = prev.runKey === runKey ? prev.entries : {};
        return {
          runKey,
          entries: {
            ...baseEntries,
            [agentId]: { agentId, status: 'pending' },
          },
        };
      });
      const signal =
        activeRunRef.current?.signal ?? new AbortController().signal;
      void executeAgentCheck(runKey, agentId, signal);
    },
    [executeAgentCheck, revisionId, runKey]
  );

  const rerunAll = useCallback(() => {
    setRunNonce((prev) => prev + 1);
  }, []);

  return {
    entriesByAgent,
    isRunning,
    stats,
    incompatibleIds,
    retryAgent,
    rerunAll,
  };
}
