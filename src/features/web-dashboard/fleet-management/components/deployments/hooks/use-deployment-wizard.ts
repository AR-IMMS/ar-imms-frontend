'use client';

import { useMemo, useRef, useState } from 'react';
import { useFleetRevisionQuery } from '@/hooks/fleet/use-fleet-config-queries';
import { useCreateFleetDeploymentMutation } from '@/hooks/fleet/use-fleet-rollout-mutations';
import { isApiError } from '@/lib/utils/parseProblemResponse';
import type {
  FleetCreateDeploymentRequest,
  FleetDeploymentSummary,
  FleetRolloutStrategy,
} from '@/types/fleet-rollout';
import { useFleetAgentLookup } from '../../../hooks/useFleetAgentLookup';
import { FLEET_DEPLOYMENT_MAX_TARGETS } from '../../../lib/fleet-constants';
import { createFleetIdempotencyKey } from '../../../lib/fleet-utils';
import {
  computePreflightStats,
  useDeploymentPreflight,
} from './use-deployment-preflight';

export type WizardStep = 1 | 2 | 3 | 4;

interface UseDeploymentWizardParams {
  initialStep: WizardStep;
  initialRevisionId: string;
  initialAgentIds: string[];
  onCreated: (_summary: FleetDeploymentSummary) => void;
}

export function useDeploymentWizard({
  initialStep,
  initialRevisionId,
  initialAgentIds,
  onCreated,
}: UseDeploymentWizardParams) {
  const [step, setStep] = useState<WizardStep>(initialStep);
  const [revisionId, setRevisionId] = useState(initialRevisionId);
  const [selectedAgentIds, setSelectedAgentIds] =
    useState<string[]>(initialAgentIds);
  const [userOverrides, setUserOverrides] = useState<Record<string, boolean>>(
    {}
  );
  const [forceOverride, setForceOverride] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [strategy, setStrategy] = useState<FleetRolloutStrategy>('immediate');
  const [canaryPercent, setCanaryPercent] = useState(20);
  const [waveSize, setWaveSize] = useState(5);
  const [failureThresholdPercent, setFailureThresholdPercent] = useState(20);
  const [autoRollback, setAutoRollback] = useState(true);
  const [scheduledAt, setScheduledAt] = useState('');
  const idempotencyRef = useRef<{ signature: string; key: string } | null>(
    null
  );

  const createDeployment = useCreateFleetDeploymentMutation();
  const revisionQuery = useFleetRevisionQuery(revisionId, Boolean(revisionId));
  const agentLookup = useFleetAgentLookup(selectedAgentIds, step >= 3);

  const preflight = useDeploymentPreflight(
    revisionId,
    selectedAgentIds,
    step >= 3
  );

  const incompatibleSet = useMemo(
    () => new Set(preflight.incompatibleIds),
    [preflight.incompatibleIds]
  );

  const excludedSet = useMemo(() => {
    const next = new Set<string>();
    for (const id of selectedAgentIds) {
      const included =
        id in userOverrides ? userOverrides[id] : !incompatibleSet.has(id);
      if (!included) {
        next.add(id);
      }
    }
    return next;
  }, [incompatibleSet, selectedAgentIds, userOverrides]);

  const includedAgentIds = useMemo(
    () => selectedAgentIds.filter((id) => !excludedSet.has(id)),
    [excludedSet, selectedAgentIds]
  );

  const includedStats = useMemo(
    () =>
      computePreflightStats(
        includedAgentIds,
        preflight.entriesByAgent,
        revisionId
      ),
    [includedAgentIds, preflight.entriesByAgent, revisionId]
  );

  const includedManualCount = useMemo(
    () =>
      includedAgentIds.filter(
        (id) =>
          preflight.entriesByAgent[id]?.assignment?.managed_by === 'MANUAL'
      ).length,
    [includedAgentIds, preflight.entriesByAgent]
  );

  const requiresTypedConfirm = forceOverride && includedManualCount > 0;
  const canProceed =
    (step === 1 && Boolean(revisionId)) ||
    (step === 2 &&
      selectedAgentIds.length > 0 &&
      selectedAgentIds.length <= FLEET_DEPLOYMENT_MAX_TARGETS) ||
    (step === 3 && !preflight.isRunning && includedAgentIds.length > 0) ||
    (step === 4 &&
      includedAgentIds.length > 0 &&
      (!requiresTypedConfirm || confirmPhrase.trim() === 'OVERRIDE'));

  function selectRevision(nextId: string) {
    setRevisionId(nextId);
    setUserOverrides({});
    setConfirmPhrase('');
    createDeployment.reset();
  }

  function changeSelectedIds(nextIds: string[]) {
    setSelectedAgentIds(nextIds);
    setUserOverrides({});
    setConfirmPhrase('');
    createDeployment.reset();
  }

  function toggleInclude(agentId: string) {
    const currentlyIncluded = !excludedSet.has(agentId);
    setUserOverrides((prev) => ({
      ...prev,
      [agentId]: !currentlyIncluded,
    }));
    setConfirmPhrase('');
    createDeployment.reset();
  }

  function submit() {
    if (!canProceed || createDeployment.isPending) {
      return;
    }

    const payload: FleetCreateDeploymentRequest = {
      revision_id: revisionId,
      target_agent_ids: includedAgentIds,
      ...(forceOverride ? { force_override: true } : {}),
      ...(strategy !== 'immediate' ? { strategy } : {}),
      ...(strategy === 'canary' ? { canary_percent: canaryPercent } : {}),
      ...(strategy === 'rolling' ? { wave_size: waveSize } : {}),
      ...(strategy !== 'immediate'
        ? {
            failure_threshold_percent: failureThresholdPercent,
            auto_rollback: autoRollback,
          }
        : {}),
      ...(scheduledAt
        ? { scheduled_at: new Date(scheduledAt).toISOString() }
        : {}),
    };
    const signature = JSON.stringify(payload);
    if (
      !idempotencyRef.current ||
      idempotencyRef.current.signature !== signature
    ) {
      idempotencyRef.current = {
        signature,
        key: createFleetIdempotencyKey(),
      };
    }

    createDeployment.mutate(
      { payload, idempotencyKey: idempotencyRef.current.key },
      { onSuccess: (res) => onCreated(res.data) }
    );
  }

  const errorMessage = createDeployment.isError
    ? isApiError(createDeployment.error)
      ? createDeployment.error.message
      : 'Failed to start bulk deployment.'
    : null;

  return {
    step,
    setStep,
    revisionId,
    revision: revisionQuery.data?.data,
    selectedAgentIds,
    agentLookup,
    preflight,
    includedStats,
    excludedSet,
    includedAgentIds,
    includedManualCount,
    forceOverride,
    setForceOverride: (next: boolean) => {
      setForceOverride(next);
      setConfirmPhrase('');
    },
    confirmPhrase,
    setConfirmPhrase,
    strategy,
    setStrategy,
    canaryPercent,
    setCanaryPercent,
    waveSize,
    setWaveSize,
    failureThresholdPercent,
    setFailureThresholdPercent,
    autoRollback,
    setAutoRollback,
    scheduledAt,
    setScheduledAt,
    canProceed,
    isPending: createDeployment.isPending,
    errorMessage,
    selectRevision,
    changeSelectedIds,
    toggleInclude,
    submit,
  };
}
