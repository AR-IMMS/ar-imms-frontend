'use client';

import { Clock, Layers } from 'lucide-react';
import { DetailSection } from '@/components/common/detail-section';
import type { FleetRolloutStrategy } from '@/types/fleet-rollout';
import { FLEET_ROLLOUT_STRATEGY_LABEL } from '../../lib/fleet-constants';

export interface DeploymentStrategyValues {
  strategy: FleetRolloutStrategy;
  canaryPercent: string;
  waveSize: string;
  failureThresholdPercent: string;
  autoRollback: boolean;
  scheduledAtLocal: string;
}

interface DeploymentStrategySectionProps {
  values: DeploymentStrategyValues;
  onChange: (_patch: Partial<DeploymentStrategyValues>) => void;
}

const STRATEGIES: readonly FleetRolloutStrategy[] = [
  'immediate',
  'canary',
  'rolling',
];

const INPUT_CLASS =
  'h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs tabular-nums text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function DeploymentStrategySection({
  values,
  onChange,
}: DeploymentStrategySectionProps) {
  const showProgressiveControls =
    values.strategy === 'canary' || values.strategy === 'rolling';

  return (
    <DetailSection
      title="Rollout Strategy & Schedule"
      icon={<Layers className="size-3.5 text-primary" strokeWidth={1.8} />}
    >
      <div className="space-y-3 p-3.5 text-xs">
        <div className="space-y-1.5">
          <span className="block font-medium text-muted-foreground">
            Delivery Strategy
          </span>
          <div
            role="radiogroup"
            aria-label="Deployment strategy"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {STRATEGIES.map((strategy) => {
              const selected = values.strategy === strategy;
              return (
                <button
                  key={strategy}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange({ strategy })}
                  className={`flex cursor-pointer flex-col items-start rounded-md border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border bg-background text-foreground hover:bg-surface-2'
                  }`}
                >
                  <span className="font-semibold">
                    {FLEET_ROLLOUT_STRATEGY_LABEL[strategy]}
                  </span>
                  <span className="text-muted-foreground">
                    {strategy === 'immediate'
                      ? 'Dispatch all targets at once'
                      : strategy === 'canary'
                        ? 'Validate subset before waves'
                        : 'Fixed batch wave progression'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {showProgressiveControls ? (
          <div className="grid grid-cols-1 gap-3 rounded-md border border-border bg-background p-3 sm:grid-cols-3">
            {values.strategy === 'canary' ? (
              <label className="space-y-1">
                <span className="block font-mono text-muted-foreground">
                  Canary Percent (1–50%)
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={values.canaryPercent}
                  onChange={(event) =>
                    onChange({ canaryPercent: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </label>
            ) : (
              <label className="space-y-1">
                <span className="block font-mono text-muted-foreground">
                  Wave Size (1–1000)
                </span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={values.waveSize}
                  onChange={(event) =>
                    onChange({ waveSize: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </label>
            )}

            <label className="space-y-1">
              <span className="block font-mono text-muted-foreground">
                Failure Threshold (0–100%)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={values.failureThresholdPercent}
                onChange={(event) =>
                  onChange({ failureThresholdPercent: event.target.value })
                }
                className={INPUT_CLASS}
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 self-end pb-1.5 text-foreground">
              <input
                type="checkbox"
                checked={values.autoRollback}
                onChange={(event) =>
                  onChange({ autoRollback: event.target.checked })
                }
                className="size-4 cursor-pointer accent-primary"
              />
              <span>Auto-rollback on breach</span>
            </label>
          </div>
        ) : null}

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            <span>Scheduled Start (optional UTC/local window)</span>
          </span>
          <input
            type="datetime-local"
            aria-label="Scheduled deployment window"
            value={values.scheduledAtLocal}
            onChange={(event) =>
              onChange({ scheduledAtLocal: event.target.value })
            }
            className={`${INPUT_CLASS} max-w-xs`}
          />
        </label>
      </div>
    </DetailSection>
  );
}
