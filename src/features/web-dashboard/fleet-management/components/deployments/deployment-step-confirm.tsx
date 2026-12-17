'use client';

import { useId } from 'react';
import { AlertTriangle, FileCode2, ShieldCheck } from 'lucide-react';
import CopyableUserId from '@/components/common/copyable-user-id';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetRevision } from '@/types/fleet-config';
import type { FleetRolloutStrategy } from '@/types/fleet-rollout';
import type { PreflightStats } from './hooks/use-deployment-preflight';

interface DeploymentStepConfirmProps {
  revision: FleetRevision | undefined;
  revisionId: string;
  includedIds: string[];
  excludedCount: number;
  includedManualCount: number;
  stats: PreflightStats;
  forceOverride: boolean;
  confirmPhrase: string;
  onChangeConfirmPhrase: (_next: string) => void;
  strategy: FleetRolloutStrategy;
  onChangeStrategy: (_next: FleetRolloutStrategy) => void;
  canaryPercent: number;
  onChangeCanaryPercent: (_next: number) => void;
  waveSize: number;
  onChangeWaveSize: (_next: number) => void;
  failureThresholdPercent: number;
  onChangeFailureThresholdPercent: (_next: number) => void;
  autoRollback: boolean;
  onChangeAutoRollback: (_next: boolean) => void;
  scheduledAt: string;
  onChangeScheduledAt: (_next: string) => void;
  errorMessage: string | null;
}

export function DeploymentStepConfirm({
  revision,
  revisionId,
  includedIds,
  excludedCount,
  includedManualCount,
  stats,
  forceOverride,
  confirmPhrase,
  onChangeConfirmPhrase,
  strategy,
  onChangeStrategy,
  canaryPercent,
  onChangeCanaryPercent,
  waveSize,
  onChangeWaveSize,
  failureThresholdPercent,
  onChangeFailureThresholdPercent,
  autoRollback,
  onChangeAutoRollback,
  scheduledAt,
  onChangeScheduledAt,
  errorMessage,
}: DeploymentStepConfirmProps) {
  const inputId = useId();
  const requiresTypedConfirm = forceOverride && includedManualCount > 0;

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DetailSection
          title="Target Revision"
          icon={
            <FileCode2 className="size-3.5 text-primary" strokeWidth={1.8} />
          }
        >
          <dl className="divide-y divide-border">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Revision ID</dt>
              <dd>
                <CopyableUserId value={revisionId} size="xs" />
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">SHA-256</dt>
              <dd className="font-mono text-foreground">
                {revision?.sha256 ? `${revision.sha256.slice(0, 16)}…` : '—'}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Source</dt>
              <dd className="font-mono text-foreground">
                {revision?.source ?? '—'}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Required Components</dt>
              <dd className="font-mono tabular-nums text-foreground">
                {revision?.required_components.length ?? 0}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Description</dt>
              <dd className="max-w-60 truncate text-foreground">
                {revision?.description || '—'}
              </dd>
            </div>
          </dl>
        </DetailSection>

        <DetailSection
          title="Rollout Breakdown"
          count={includedIds.length}
          icon={
            <ShieldCheck className="size-3.5 text-primary" strokeWidth={1.8} />
          }
        >
          <dl className="divide-y divide-border">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Included Targets</dt>
              <dd className="font-mono font-semibold tabular-nums text-foreground">
                {includedIds.length}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Ready Online</dt>
              <dd className="font-mono tabular-nums text-neon-green">
                {stats.readyOnline}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">
                Offline (Pending on Reconnect)
              </dt>
              <dd className="font-mono tabular-nums text-foreground">
                {stats.offlinePending}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">
                {forceOverride
                  ? 'MANUAL Locks Overridden'
                  : 'MANUAL Locks (Will Skip)'}
              </dt>
              <dd
                className={`font-mono tabular-nums ${
                  includedManualCount > 0 ? 'text-amber' : 'text-foreground'
                }`}
              >
                {includedManualCount}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2">
              <dt className="text-muted-foreground">Excluded in Pre-Flight</dt>
              <dd className="font-mono tabular-nums text-muted-foreground">
                {excludedCount}
              </dd>
            </div>
          </dl>
        </DetailSection>
      </div>

      <DetailSection
        title="Rollout Strategy & Maintenance Window"
        icon={
          <ShieldCheck className="size-3.5 text-primary" strokeWidth={1.8} />
        }
      >
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="block text-muted-foreground">Strategy</span>
            <select
              value={strategy}
              onChange={(event) =>
                onChangeStrategy(event.target.value as FleetRolloutStrategy)
              }
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground"
            >
              <option value="immediate">Immediate (All Targets)</option>
              <option value="canary">Canary + Remaining Fleet</option>
              <option value="rolling">Rolling Waves</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-muted-foreground">
              Maintenance Window (Optional)
            </span>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(event) => onChangeScheduledAt(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground"
            />
          </label>

          {strategy === 'canary' ? (
            <label className="space-y-1">
              <span className="block text-muted-foreground">
                Canary Size (1–50%)
              </span>
              <input
                type="number"
                min={1}
                max={50}
                value={canaryPercent}
                onChange={(event) =>
                  onChangeCanaryPercent(Number(event.target.value) || 20)
                }
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground"
              />
            </label>
          ) : null}

          {strategy === 'rolling' ? (
            <label className="space-y-1">
              <span className="block text-muted-foreground">
                Wave Batch Size (Agents)
              </span>
              <input
                type="number"
                min={1}
                max={1000}
                value={waveSize}
                onChange={(event) =>
                  onChangeWaveSize(Number(event.target.value) || 1)
                }
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground"
              />
            </label>
          ) : null}

          {strategy !== 'immediate' ? (
            <>
              <label className="space-y-1">
                <span className="block text-muted-foreground">
                  Failure Threshold Guard (%)
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={failureThresholdPercent}
                  onChange={(event) =>
                    onChangeFailureThresholdPercent(
                      Number(event.target.value) || 20
                    )
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground"
                />
              </label>

              <label className="flex items-center gap-2 self-end pb-2">
                <input
                  type="checkbox"
                  checked={autoRollback}
                  onChange={(event) =>
                    onChangeAutoRollback(event.target.checked)
                  }
                  className="size-4 accent-primary"
                />
                <span className="text-foreground">
                  Auto-rollback wave failures
                </span>
              </label>
            </>
          ) : null}
        </div>
      </DetailSection>

      {requiresTypedConfirm ? (
        <div className="space-y-2.5 rounded-lg border border-critical/40 bg-critical/10 p-4">
          <div className="flex items-start gap-2 text-critical">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="font-semibold">
                Force Override Confirmation Required
              </div>
              <p className="text-foreground">
                {includedManualCount}{' '}
                {includedManualCount === 1
                  ? 'included agent holds'
                  : 'included agents hold'}{' '}
                a <span className="font-mono">MANUAL</span> ownership lock and
                will be overwritten with{' '}
                <span className="font-mono">force_override: true</span>.
              </p>
            </div>
          </div>
          <div className="space-y-1">
            <label
              htmlFor={inputId}
              className="block font-medium text-foreground"
            >
              Type <span className="font-mono font-semibold">OVERRIDE</span> to
              confirm
            </label>
            <input
              id={inputId}
              type="text"
              value={confirmPhrase}
              onChange={(event) => onChangeConfirmPhrase(event.target.value)}
              placeholder="OVERRIDE"
              className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-critical/40 bg-critical/10 px-3 py-2 text-critical"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
