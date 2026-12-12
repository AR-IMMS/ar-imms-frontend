import { isApiError } from '@/lib/utils/parseProblemResponse';
import { formatFleetTimestamp } from './fleet-ui-constants';
import { isFleetConflictError } from './fleet-utils';

export type DiagnosticsLogLevel = 'ALL' | 'ERROR' | 'WARN';

const ERROR_LOG_PATTERN = /\b(error|err|fatal|panic)\b/i;
const WARN_LOG_PATTERN = /\b(warn|warning)\b/i;

export function unixNanoToIso(unixNano?: number): string | null {
  if (
    typeof unixNano !== 'number' ||
    !Number.isFinite(unixNano) ||
    unixNano <= 0
  ) {
    return null;
  }
  const millis = Math.floor(unixNano / 1_000_000);
  const date = new Date(millis);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

export function formatUnixNanoTimestamp(unixNano?: number): string {
  const iso = unixNanoToIso(unixNano);
  return formatFleetTimestamp(iso);
}

export function formatCollectorUptime(
  startTimeUnixNano?: number,
  referenceIso?: string
): string {
  if (
    typeof startTimeUnixNano !== 'number' ||
    !Number.isFinite(startTimeUnixNano) ||
    startTimeUnixNano <= 0
  ) {
    return '—';
  }

  const startMs = Math.floor(startTimeUnixNano / 1_000_000);
  const refMs = referenceIso ? Date.parse(referenceIso) : Date.now();
  const safeRefMs = Number.isNaN(refMs) ? Date.now() : refMs;
  const elapsedSec = Math.max(0, Math.floor((safeRefMs - startMs) / 1_000));

  if (elapsedSec < 60) {
    return '< 1m';
  }

  const days = Math.floor(elapsedSec / 86_400);
  const hours = Math.floor((elapsedSec % 86_400) / 3_600);
  const minutes = Math.floor((elapsedSec % 3_600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function getDiagnosticsConflictMessage(error: unknown): string | null {
  if (!isFleetConflictError(error)) {
    return null;
  }
  if (isApiError(error) && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return 'Agent does not support live diagnostics or is currently offline.';
}

export function filterDiagnosticLogs(
  lines: readonly string[],
  options: {
    search: string;
    component: string;
    level: DiagnosticsLogLevel;
  }
): string[] {
  const searchTerm = options.search.trim().toLowerCase();
  const componentTerm = options.component.trim().toLowerCase();

  return lines.filter((line) => {
    if (options.level === 'ERROR' && !ERROR_LOG_PATTERN.test(line)) {
      return false;
    }
    if (options.level === 'WARN' && !WARN_LOG_PATTERN.test(line)) {
      return false;
    }
    if (componentTerm && !line.toLowerCase().includes(componentTerm)) {
      return false;
    }
    if (searchTerm && !line.toLowerCase().includes(searchTerm)) {
      return false;
    }
    return true;
  });
}
