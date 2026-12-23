import type {
  AssetApiLifecycleState,
  AssetApiMaintenanceStateRequest,
  AssetApiMaintenanceStateResponse,
  AssetMaintenanceTargetState,
} from '@/types/assets';

export const MAINTENANCE_REASON_MAX_LENGTH = 1000;
export const MAINTENANCE_TICKET_ID_MAX_LENGTH = 128;

const LIFECYCLE_STATES = new Set<AssetApiLifecycleState>([
  'ACTIVE',
  'MAINTENANCE',
  'RETIRED',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getNextMaintenanceTargetState(
  currentState: AssetApiLifecycleState
): AssetMaintenanceTargetState | null {
  if (currentState === 'ACTIVE') return 'MAINTENANCE';
  if (currentState === 'MAINTENANCE') return 'ACTIVE';
  return null;
}

export function buildMaintenanceStatePayload(input: {
  currentState: AssetApiLifecycleState;
  reason: string;
  ticketId?: string;
}):
  | { payload: AssetApiMaintenanceStateRequest; error: null }
  | { payload: null; error: string } {
  const targetState = getNextMaintenanceTargetState(input.currentState);
  if (!targetState) {
    return {
      payload: null,
      error: 'Retired nodes cannot change maintenance state.',
    };
  }

  const trimmedReason = input.reason.trim();
  if (!trimmedReason) {
    return {
      payload: null,
      error: 'Please enter a reason for this state change.',
    };
  }
  if (trimmedReason.length > MAINTENANCE_REASON_MAX_LENGTH) {
    return {
      payload: null,
      error: `Reason must be ${MAINTENANCE_REASON_MAX_LENGTH} characters or fewer.`,
    };
  }

  const trimmedTicketId = input.ticketId?.trim() ?? '';
  if (trimmedTicketId.length > MAINTENANCE_TICKET_ID_MAX_LENGTH) {
    return {
      payload: null,
      error: `Ticket ID must be ${MAINTENANCE_TICKET_ID_MAX_LENGTH} characters or fewer.`,
    };
  }

  const payload: AssetApiMaintenanceStateRequest = {
    target_state: targetState,
    reason: trimmedReason,
    ...(trimmedTicketId ? { ticket_id: trimmedTicketId } : {}),
  };

  return { payload, error: null };
}

export function parseMaintenanceStateResponse(
  raw: unknown
): AssetApiMaintenanceStateResponse | null {
  const candidate =
    isRecord(raw) && 'data' in raw && isRecord(raw.data) ? raw.data : raw;
  if (!isRecord(candidate)) return null;

  const { id, name, lifecycle_state: lifecycleState, reason } = candidate;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof lifecycleState !== 'string' ||
    !LIFECYCLE_STATES.has(lifecycleState as AssetApiLifecycleState) ||
    typeof reason !== 'string'
  ) {
    return null;
  }

  const ticketId =
    typeof candidate.ticket_id === 'string' ? candidate.ticket_id : null;

  return {
    id,
    name,
    lifecycle_state: lifecycleState as AssetApiLifecycleState,
    reason,
    ticket_id: ticketId,
  };
}
