import type {
  FleetDeploymentDetail,
  FleetDeploymentSummary,
  FleetDeploymentTarget,
} from '@/types/fleet-rollout';
import { FLEET_SKIP_REASON_LABEL } from './fleet-constants';

export interface FleetDeploymentCounts {
  total: number;
  effective: number;
  inProgress: number;
  pendingOffline: number;
  failed: number;
  skipped: number;
}

function readSummaryCount(
  summary: Record<string, number> | undefined,
  keys: readonly string[]
): number | null {
  if (!summary) {
    return null;
  }
  for (const key of keys) {
    const val = summary[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Math.max(0, Math.trunc(val));
    }
  }
  return null;
}

/**
 * Normalizes aggregate rollout counters from BE `summary`, falling back to
 * tallying `targets` when `summary` is omitted or partial.
 */
export function extractDeploymentCounts(
  summary?: Record<string, number>,
  totalTargets?: number,
  targets?: readonly FleetDeploymentTarget[]
): FleetDeploymentCounts {
  let effective = readSummaryCount(summary, ['effective', 'EFFECTIVE']);
  let inProgress = readSummaryCount(summary, ['in_progress', 'IN_PROGRESS']);
  let pendingOffline = readSummaryCount(summary, [
    'pending_offline',
    'PENDING_OFFLINE',
  ]);
  let failed = readSummaryCount(summary, ['failed', 'FAILED']);
  let skipped = readSummaryCount(summary, ['skipped', 'SKIPPED']);

  if (targets && targets.length > 0) {
    const counted = {
      effective: 0,
      inProgress: 0,
      pendingOffline: 0,
      failed: 0,
      skipped: 0,
    };
    for (const target of targets) {
      if (target.state === 'EFFECTIVE') counted.effective += 1;
      else if (target.state === 'IN_PROGRESS') counted.inProgress += 1;
      else if (target.state === 'PENDING_OFFLINE') counted.pendingOffline += 1;
      else if (target.state === 'FAILED') counted.failed += 1;
      else if (target.state === 'SKIPPED') counted.skipped += 1;
    }
    effective ??= counted.effective;
    inProgress ??= counted.inProgress;
    pendingOffline ??= counted.pendingOffline;
    failed ??= counted.failed;
    skipped ??= counted.skipped;
  }

  const resolvedEffective = effective ?? 0;
  const resolvedInProgress = inProgress ?? 0;
  const resolvedPendingOffline = pendingOffline ?? 0;
  const resolvedFailed = failed ?? 0;
  const resolvedSkipped = skipped ?? 0;

  const summed =
    resolvedEffective +
    resolvedInProgress +
    resolvedPendingOffline +
    resolvedFailed +
    resolvedSkipped;
  const summaryTotal = readSummaryCount(summary, ['total', 'TOTAL']);
  const total = Math.max(
    summaryTotal ?? totalTargets ?? targets?.length ?? 0,
    summed
  );

  return {
    total,
    effective: resolvedEffective,
    inProgress: resolvedInProgress,
    pendingOffline: resolvedPendingOffline,
    failed: resolvedFailed,
    skipped: resolvedSkipped,
  };
}

export function isDeploymentInProgress(status?: string | null): boolean {
  return status === 'IN_PROGRESS';
}

export function canRollbackDeploymentTarget(
  target: FleetDeploymentTarget
): boolean {
  return (
    Boolean(target.previous_revision_id) &&
    (target.state === 'EFFECTIVE' || target.state === 'FAILED')
  );
}

export function formatSkipReason(reason?: string): string {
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
  return {
    deployment_id: detail.deployment_id,
    revision_id: detail.revision_id,
    revision_hash: detail.revision_hash,
    force_override: detail.force_override,
    total_targets: detail.targets.length,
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
