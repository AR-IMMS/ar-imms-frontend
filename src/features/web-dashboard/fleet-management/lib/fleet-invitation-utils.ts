export type EffectiveInvitationStatus =
  | 'PENDING'
  | 'REDEEMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REVOKED'
  | 'UNKNOWN'
  | (string & {});

export interface InvitationLike {
  invitation_id: string;
  invitation_token?: string;
  node_id: string;
  target_agent_id?: string;
  status?: string;
  expires_at?: string;
}

const MAX_TIMEOUT_MS = 2_147_483_647;
const MIN_EXPIRY_TIMER_MS = 100;

function parseExpiryMs(expiresAt?: string): number | null {
  if (!expiresAt) {
    return null;
  }
  const parsed = Date.parse(expiresAt);
  return Number.isFinite(parsed) ? parsed : null;
}

export function resolveEffectiveInvitationStatus(
  invitation: Pick<InvitationLike, 'status' | 'expires_at'>,
  nowMs: number = Date.now()
): EffectiveInvitationStatus {
  const rawStatus = (invitation.status ?? 'PENDING').trim().toUpperCase();
  if (rawStatus === 'PENDING') {
    const expiresAtMs = parseExpiryMs(invitation.expires_at);
    if (expiresAtMs !== null && expiresAtMs <= nowMs) {
      return 'EXPIRED';
    }
  }
  return rawStatus;
}

export function isInvitationPending(
  invitation: Pick<InvitationLike, 'status' | 'expires_at'>,
  nowMs: number = Date.now()
): boolean {
  return resolveEffectiveInvitationStatus(invitation, nowMs) === 'PENDING';
}

export function getNextInvitationExpiryDelayMs(
  invitations: readonly Pick<InvitationLike, 'status' | 'expires_at'>[],
  nowMs: number = Date.now()
): number | null {
  let minDelta: number | null = null;

  for (const item of invitations) {
    const rawStatus = (item.status ?? 'PENDING').trim().toUpperCase();
    if (rawStatus !== 'PENDING') {
      continue;
    }
    const expiresAtMs = parseExpiryMs(item.expires_at);
    if (expiresAtMs === null || expiresAtMs <= nowMs) {
      continue;
    }
    const delta = expiresAtMs - nowMs;
    if (minDelta === null || delta < minDelta) {
      minDelta = delta;
    }
  }

  if (minDelta === null) {
    return null;
  }

  return Math.min(
    MAX_TIMEOUT_MS,
    Math.max(MIN_EXPIRY_TIMER_MS, minDelta + 100)
  );
}

export function filterInvitationsForAgent<
  T extends Pick<InvitationLike, 'node_id' | 'target_agent_id'>,
>(invitations: readonly T[], agentId: string, nodeId?: string | null): T[] {
  const normalizedAgentId = agentId.trim().toLowerCase();
  const normalizedNodeId = nodeId?.trim() || null;

  return invitations.filter((item) => {
    const targetId = item.target_agent_id?.trim().toLowerCase();
    if (targetId) {
      return targetId === normalizedAgentId;
    }
    return Boolean(normalizedNodeId && item.node_id === normalizedNodeId);
  });
}

export function filterInvitationsForNode<
  T extends Pick<InvitationLike, 'node_id'>,
>(invitations: readonly T[], nodeId: string): T[] {
  return invitations.filter((item) => item.node_id === nodeId);
}

export function findActivePendingInvitation<
  T extends Pick<InvitationLike, 'status' | 'expires_at'>,
>(invitations: readonly T[], nowMs: number = Date.now()): T | null {
  for (const item of invitations) {
    if (isInvitationPending(item, nowMs)) {
      return item;
    }
  }
  return null;
}

export function buildReEnrollCliCommand(
  os: 'linux' | 'windows',
  token: string
): string {
  const cleanToken = token.trim();
  if (os === 'windows') {
    return `$env:AR_IMMS_FLEET_INVITATION_TOKEN = "${cleanToken}"\nagentctl.exe enroll --re-enroll`;
  }
  return `export AR_IMMS_FLEET_INVITATION_TOKEN="${cleanToken}"\nsudo -E agentctl enroll --re-enroll`;
}
