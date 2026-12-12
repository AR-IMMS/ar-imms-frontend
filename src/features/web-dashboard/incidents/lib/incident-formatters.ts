import { formatDistanceToNowStrict } from 'date-fns';

export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

export function formatUtcTimestamp(isoString?: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function shortDigest(value?: string | null, length = 12): string {
  if (!value) return '—';
  return value.length <= length ? value : value.slice(0, length);
}

export function formatStalenessSeconds(staleness?: number | null): string {
  if (staleness === undefined || staleness === null) return 'unknown';
  if (staleness < 60) return `${Math.round(staleness)}s`;
  const mins = Math.floor(staleness / 60);
  const secs = Math.round(staleness % 60);
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export function formatWallClockMs(ms?: number | null): string {
  if (ms === undefined || ms === null) return '0s';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatConfidencePercent(confidence: number): string {
  const clamped = Math.max(0, Math.min(1, confidence));
  return `${Math.round(clamped * 100)}%`;
}

export function parseAssetRefParts(assetRef: string): {
  prefix: string;
  identifier: string;
} {
  const idx = assetRef.indexOf(':');
  if (idx === -1) {
    return { prefix: 'asset', identifier: assetRef };
  }
  return {
    prefix: assetRef.slice(0, idx),
    identifier: assetRef.slice(idx + 1),
  };
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function toUtcIsoFromLocalDatetime(localValue: string): string | null {
  if (!localValue.trim()) return null;
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}
