'use client';

import { Check, ChevronLeft, ChevronRight, Rocket } from 'lucide-react';
import ModalLayout from '@/components/layout/modal-layout';
import type { FleetDeploymentSummary } from '@/types/fleet-rollout';
import { DeploymentStepConfirm } from './deployment-step-confirm';
import { DeploymentStepPreflight } from './deployment-step-preflight';
import { DeploymentStepRevision } from './deployment-step-revision';
import { DeploymentStepTargets } from './deployment-step-targets';
import {
  useDeploymentWizard,
  type WizardStep,
} from './hooks/use-deployment-wizard';

export type { WizardStep };

const STEPS: ReadonlyArray<{ id: WizardStep; label: string }> = [
  { id: 1, label: 'Revision' },
  { id: 2, label: 'Targets' },
  { id: 3, label: 'Pre-Flight' },
  { id: 4, label: 'Confirm' },
];

interface NewDeploymentWizardModalProps {
  initialStep?: WizardStep;
  initialRevisionId?: string;
  initialAgentIds?: string[];
  onClose: () => void;
  onCreated: (_summary: FleetDeploymentSummary) => void;
}

export function NewDeploymentWizardModal({
  initialStep = 1,
  initialRevisionId = '',
  initialAgentIds = [],
  onClose,
  onCreated,
}: NewDeploymentWizardModalProps) {
  const wizard = useDeploymentWizard({
    initialStep,
    initialRevisionId,
    initialAgentIds,
    onCreated,
  });

  return (
    <ModalLayout
      title="New Bulk Deployment"
      maxWidth="max-w-5xl"
      isPending={wizard.isPending}
      onClose={onClose}
    >
      <div className="border-b border-border bg-background px-6 py-3">
        <ol className="flex flex-wrap items-center justify-evenly gap-2 text-xs">
          {STEPS.map((item, index) => {
            const isActive = wizard.step === item.id;
            const isCompleted = wizard.step > item.id;
            const canJumpBack = isCompleted && !wizard.isPending;

            return (
              <li key={item.id} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canJumpBack}
                  onClick={() => {
                    if (canJumpBack) {
                      wizard.setStep(item.id);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono font-medium transition-colors ${
                    isActive
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : isCompleted
                        ? 'cursor-pointer border-neon-green/35 bg-neon-green/10 text-neon-green hover:bg-neon-green/15'
                        : 'border-border bg-surface-1 text-muted-foreground'
                  }`}
                >
                  <span className="tabular-nums">
                    {isCompleted ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      item.id
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
                {index < STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="hidden h-px w-4 bg-border sm:inline-block"
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-6">
        {wizard.step === 1 ? (
          <DeploymentStepRevision
            selectedRevisionId={wizard.revisionId}
            onSelectRevision={wizard.selectRevision}
          />
        ) : wizard.step === 2 ? (
          <DeploymentStepTargets
            selectedAgentIds={wizard.selectedAgentIds}
            onChangeSelectedIds={wizard.changeSelectedIds}
          />
        ) : wizard.step === 3 ? (
          <DeploymentStepPreflight
            revisionId={wizard.revisionId}
            agentIds={wizard.selectedAgentIds}
            agentLookup={wizard.agentLookup}
            entriesByAgent={wizard.preflight.entriesByAgent}
            stats={wizard.preflight.stats}
            isRunning={wizard.preflight.isRunning}
            excludedIds={wizard.excludedSet}
            forceOverride={wizard.forceOverride}
            onToggleInclude={wizard.toggleInclude}
            onToggleForceOverride={wizard.setForceOverride}
            onRetryAgent={wizard.preflight.retryAgent}
            onRerunAll={wizard.preflight.rerunAll}
          />
        ) : (
          <DeploymentStepConfirm
            revision={wizard.revision}
            revisionId={wizard.revisionId}
            includedIds={wizard.includedAgentIds}
            excludedCount={wizard.excludedSet.size}
            includedManualCount={wizard.includedManualCount}
            stats={wizard.includedStats}
            forceOverride={wizard.forceOverride}
            confirmPhrase={wizard.confirmPhrase}
            onChangeConfirmPhrase={wizard.setConfirmPhrase}
            strategy={wizard.strategy}
            onChangeStrategy={wizard.setStrategy}
            canaryPercent={wizard.canaryPercent}
            onChangeCanaryPercent={wizard.setCanaryPercent}
            waveSize={wizard.waveSize}
            onChangeWaveSize={wizard.setWaveSize}
            failureThresholdPercent={wizard.failureThresholdPercent}
            onChangeFailureThresholdPercent={wizard.setFailureThresholdPercent}
            autoRollback={wizard.autoRollback}
            onChangeAutoRollback={wizard.setAutoRollback}
            scheduledAt={wizard.scheduledAt}
            onChangeScheduledAt={wizard.setScheduledAt}
            errorMessage={wizard.errorMessage}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-1 px-6 py-4">
        <div>
          {wizard.step > 1 ? (
            <button
              type="button"
              disabled={wizard.isPending}
              onClick={() => wizard.setStep((prev) => (prev - 1) as WizardStep)}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={wizard.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-1 px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Cancel
          </button>

          {wizard.step < 4 ? (
            <button
              type="button"
              disabled={!wizard.canProceed}
              onClick={() => wizard.setStep((prev) => (prev + 1) as WizardStep)}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!wizard.canProceed || wizard.isPending}
              onClick={wizard.submit}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Rocket className="size-3.5" aria-hidden="true" />
              <span>{wizard.isPending ? 'Starting…' : 'Start Deployment'}</span>
            </button>
          )}
        </div>
      </div>
    </ModalLayout>
  );
}
