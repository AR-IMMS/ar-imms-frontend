import { isApiError } from '@/lib/utils/parseProblemResponse';
import type { ApiError } from '@/types/api';
import type { FleetOperationStatus } from '@/types/fleet-inventory';
import type {
  FleetAssignment,
  FleetAssignmentState,
} from '@/types/fleet-rollout';
import {
  FLEET_ERROR_CODES,
  FLEET_IN_PROGRESS_ASSIGNMENT_STATES,
  FLEET_TERMINAL_OPERATION_STATUSES,
} from './fleet-constants';

const OPERATION_LOCATION_PATTERN = /\/api\/v1\/fleet\/operations\/([^/?#]+)/;

/** Generates a caller Idempotency-Key for mutating Fleet operations. */
export function createFleetIdempotencyKey(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  return `flt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isFleetConflictError(error: unknown): error is ApiError {
  return isApiError(error) && error.status === 409;
}

export function isSecretLiteralRejectedError(error: unknown): boolean {
  return (
    isFleetConflictError(error) &&
    error.code === FLEET_ERROR_CODES.SECRET_LITERAL_REJECTED
  );
}

export function isOwnedByManualError(error: unknown): boolean {
  return (
    isFleetConflictError(error) &&
    error.code === FLEET_ERROR_CODES.OWNED_BY_MANUAL
  );
}

export function isRestartCooldownError(error: unknown): boolean {
  return (
    isFleetConflictError(error) &&
    error.code === FLEET_ERROR_CODES.RESTART_COOLDOWN
  );
}

export function isFallbackRawYamlError(error: unknown): boolean {
  return (
    isFleetConflictError(error) &&
    error.code === FLEET_ERROR_CODES.FALLBACK_RAW_YAML
  );
}

export function isFleetFeatureNotImplementedError(error: unknown): boolean {
  return isApiError(error) && error.status === 501;
}

export function isFleetUnavailableError(error: unknown): boolean {
  return (
    isApiError(error) &&
    error.status === 503 &&
    error.code === FLEET_ERROR_CODES.FLEET_UNAVAILABLE
  );
}

export function isTerminalFleetOperationStatus(
  status?: FleetOperationStatus | null
): boolean {
  if (!status) {
    return false;
  }

  return FLEET_TERMINAL_OPERATION_STATUSES.includes(status);
}

export function isFleetAssignmentInProgress(
  state?: FleetAssignmentState | null
): boolean {
  if (!state) {
    return false;
  }

  return FLEET_IN_PROGRESS_ASSIGNMENT_STATES.includes(state);
}

/**
 * Checks Fleet config convergence per BE contract:
 * `reported_hash` reflects the desired config revision hash, whereas `effective_hash`
 * reflects the Supervisor-merged local runtime config and intentionally differs.
 */
export function isFleetAssignmentConverged(
  assignment?: FleetAssignment | null
): boolean {
  if (!assignment || assignment.state !== 'EFFECTIVE') {
    return false;
  }

  return (
    Boolean(assignment.reported_hash) &&
    assignment.reported_hash === assignment.desired_hash
  );
}

export function extractOperationIdFromLocation(
  headers?: Headers | null
): string | null {
  const location = headers?.get('location')?.trim();
  if (!location) {
    return null;
  }

  const matched = OPERATION_LOCATION_PATTERN.exec(location);
  if (!matched?.[1]) {
    return null;
  }

  try {
    return decodeURIComponent(matched[1]);
  } catch {
    return matched[1];
  }
}
