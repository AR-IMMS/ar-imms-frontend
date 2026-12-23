import type { MaintenanceStep } from '@/types/maintenance';

/**
 * Splits comma-separated or array asset inputs, strips leading `asset:` ref
 * prefixes from War Room asset_refs, trims whitespace, and deduplicates.
 */
export function normalizeMaintenanceAssetIds(
  rawInputs: readonly string[]
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const entry of rawInputs) {
    for (const part of entry.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) {
        continue;
      }
      const normalized = trimmed.startsWith('asset:')
        ? trimmed.slice('asset:'.length).trim()
        : trimmed;
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        result.push(normalized);
      }
    }
  }

  return result;
}

/** Counts maintenance steps whose status is `COMPLETED`. */
export function countCompletedMaintenanceSteps(
  steps: readonly Pick<MaintenanceStep, 'status'>[]
): number {
  let count = 0;
  for (const step of steps) {
    if (step.status === 'COMPLETED') {
      count += 1;
    }
  }
  return count;
}
