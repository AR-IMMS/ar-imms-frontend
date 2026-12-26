import type {
  FleetDeploymentDetail,
  FleetDeploymentSummary,
  FleetDeploymentSummaryCounts,
  FleetDeploymentTarget,
} from '@/types/fleet-rollout';
import { FLEET_SKIP_REASON_LABEL } from './fleet-constants';

export interface FleetDeploymentCounts {
  total: number;
  queued: number;
  dispatched: number;
  skipped: number;
  pending: number;
  converged: number;
  error: number;
}

function readSummaryCount(
  summary: Partial<FleetDeploymentSummaryCounts> | undefined,
  key: keyof FleetDeploymentSummaryCounts
): number | null {
  if (!summary) {
    return null;
  }
  const val = summary[key];
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(0, Math.trunc(val));
  }
  return null;
}

/**
 * Normalizes aggregate rollout counters from BE V2 `summary`, falling back to
 * tallying `targets` when `summary` is omitted or partial.
 */
export function extractDeploymentCounts(
  summary?: Partial<FleetDeploymentSummaryCounts>,
  totalTargets?: number,
  targets?: readonly FleetDeploymentTarget[]
): FleetDeploymentCounts {
  let queued = readSummaryCount(summary, 'queued');
  let dispatched = readSummaryCount(summary, 'dispatched');
  let skipped = readSummaryCount(summary, 'skipped');
  let pending = readSummaryCount(summary, 'pending');
  let converged = readSummaryCount(summary, 'converged');
  let error = readSummaryCount(summary, 'error');

  if (targets && targets.length > 0) {
    const counted = {
      queued: 0,
      dispatched: 0,
      skipped: 0,
      pending: 0,
      converged: 0,
      error: 0,
    };
    for (const target of targets) {
      if (target.state === 'QUEUED') counted.queued += 1;
      else if (target.state === 'DISPATCHED') counted.dispatched += 1;
      else if (target.state === 'SKIPPED') counted.skipped += 1;

      if (target.assignment_state === 'PENDING') counted.pending += 1;
      else if (target.assignment_state === 'CONVERGED') counted.converged += 1;
      else if (target.assignment_state === 'ERROR') counted.error += 1;
    }
    queued ??= counted.queued;
    dispatched ??= counted.dispatched;
    skipped ??= counted.skipped;
    pending ??= counted.pending;
    converged ??= counted.converged;
    error ??= counted.error;
  }

  const resolvedQueued = queued ?? 0;
  const resolvedDispatched = dispatched ?? 0;
  const resolvedSkipped = skipped ?? 0;
  const resolvedPending = pending ?? 0;
  const resolvedConverged = converged ?? 0;
  const resolvedError = error ?? 0;

  const summedDelivery = resolvedQueued + resolvedDispatched + resolvedSkipped;
  const summaryTotal = readSummaryCount(summary, 'total');
  const total = Math.max(
    summaryTotal ?? totalTargets ?? targets?.length ?? 0,
    summedDelivery
  );

  return {
    total,
    queued: resolvedQueued,
    dispatched: resolvedDispatched,
    skipped: resolvedSkipped,
    pending: resolvedPending,
    converged: resolvedConverged,
    error: resolvedError,
  };
}

export function isDeploymentInProgress(status?: string | null): boolean {
  return status === 'IN_PROGRESS';
}

/**
 * Returns the trailing 8 characters of a deployment/revision ID so sequential
 * or prefix-shared UUIDs remain visually distinct in tables.
 */
export function formatShortDeploymentId(id: string): string {
  const trimmed = id.trim();
  if (trimmed.length <= 8) {
    return trimmed;
  }
  return trimmed.slice(-8);
}

export function canResumeDeployment(status?: string | null): boolean {
  return status === 'PAUSED';
}

export function canCancelDeployment(status?: string | null): boolean {
  return (
    status === 'SCHEDULED' || status === 'PAUSED' || status === 'IN_PROGRESS'
  );
}

/**
 * Converts backend 0-based `current_wave` to 1-based operator display (e.g. `1/2`).
 */
export function formatDeploymentWave(
  currentWave?: number | null,
  totalWaves?: number | null
): string | null {
  if (
    typeof totalWaves !== 'number' ||
    !Number.isFinite(totalWaves) ||
    totalWaves <= 0
  ) {
    return null;
  }
  const safeTotal = Math.trunc(totalWaves);
  const zeroBased =
    typeof currentWave === 'number' && Number.isFinite(currentWave)
      ? Math.max(0, Math.trunc(currentWave))
      : 0;
  const displayWave = Math.min(zeroBased + 1, safeTotal);
  return `${displayWave}/${safeTotal}`;
}

export function formatDeploymentStrategy(
  deployment: Pick<
    FleetDeploymentSummary,
    'strategy' | 'canary_percent' | 'current_wave' | 'total_waves'
  >
): string {
  const strategy = deployment.strategy ?? 'immediate';
  if (strategy === 'canary') {
    return typeof deployment.canary_percent === 'number' &&
      deployment.canary_percent > 0
      ? `Canary (${deployment.canary_percent}%)`
      : 'Canary';
  }
  if (strategy === 'rolling') {
    const wave = formatDeploymentWave(
      deployment.current_wave,
      deployment.total_waves
    );
    return wave ? `Rolling (Wave ${wave})` : 'Rolling';
  }
  return 'Immediate';
}

export interface RolloutProgressSegments {
  total: number;
  converged: number;
  error: number;
  skipped: number;
  inFlight: number;
  convergedPct: number;
  errorPct: number;
  skippedPct: number;
  inFlightPct: number;
}

/**
 * Computes percentage widths for the segmented rollout progress bar, clamping
 * overflow proportionally if individual counters ever exceed `total`.
 */
export function computeRolloutProgressSegments(
  counts: FleetDeploymentCounts
): RolloutProgressSegments {
  const total = Math.max(0, counts.total);
  const converged = Math.max(0, counts.converged);
  const error = Math.max(0, counts.error);
  const skipped = Math.max(0, counts.skipped);
  const inFlight = Math.max(0, counts.pending + counts.queued);

  if (total <= 0) {
    return {
      total: 0,
      converged,
      error,
      skipped,
      inFlight,
      convergedPct: 0,
      errorPct: 0,
      skippedPct: 0,
      inFlightPct: 0,
    };
  }

  const denominator = Math.max(total, converged + error + skipped + inFlight);
  return {
    total,
    converged,
    error,
    skipped,
    inFlight,
    convergedPct: (converged / denominator) * 100,
    errorPct: (error / denominator) * 100,
    skippedPct: (skipped / denominator) * 100,
    inFlightPct: (inFlight / denominator) * 100,
  };
}

export function canRollbackDeploymentTarget(
  target: FleetDeploymentTarget
): boolean {
  if (typeof target.can_rollback === 'boolean') {
    return target.can_rollback;
  }
  return Boolean(target.previous_revision_id) && target.state === 'DISPATCHED';
}

export function formatSkipReason(reason?: string | null): string {
  if (!reason) {
    return 'Skipped';
  }
  if (reason in FLEET_SKIP_REASON_LABEL) {
    return FLEET_SKIP_REASON_LABEL[reason];
  }
  return reason
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function toDeploymentSummaryRow(
  detail: FleetDeploymentDetail
): FleetDeploymentSummary {
  const counts = extractDeploymentCounts(
    detail.summary,
    detail.targets?.length,
    detail.targets
  );
  return {
    deployment_id: detail.deployment_id,
    config_id: detail.config_id,
    revision_id: detail.revision_id,
    revision_version: detail.revision_version,
    revision_hash: detail.revision_hash,
    force_override: detail.force_override,
    strategy: detail.strategy,
    canary_percent: detail.canary_percent,
    scheduled_at: detail.scheduled_at,
    current_wave: detail.current_wave,
    total_waves: detail.total_waves,
    auto_rollback: detail.auto_rollback,
    paused_reason: detail.paused_reason,
    total_targets: counts.total,
    status: detail.status,
    summary: detail.summary,
    created_by: detail.created_by,
    created_at: detail.created_at,
    updated_at: detail.updated_at,
  };
}

/**
 * Runs async tasks with a strict concurrency cap and cooperative abort handling.
 */
export async function runBoundedTasks<T>(
  items: readonly T[],
  concurrency: number,
  worker: (_item: T) => Promise<void>,
  signal: AbortSignal
): Promise<void> {
  if (items.length === 0 || signal.aborted) {
    return;
  }

  let cursor = 0;
  const limit = Math.max(1, Math.min(concurrency, items.length));

  async function next(): Promise<void> {
    while (!signal.aborted && cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index]);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => next()));
}
