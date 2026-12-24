import type { NormalizedAuditActor } from './fleet-audit-utils';

export type FleetAuditActionTone =
  'info' | 'success' | 'warning' | 'danger' | 'neutral';

export interface FleetAuditActionMeta {
  readonly label: string;
  readonly tone: FleetAuditActionTone;
}

export const FLEET_AUDIT_ACTION_TONE_STYLES: Readonly<
  Record<FleetAuditActionTone, string>
> = {
  info: 'border-primary/30 bg-primary/10 text-primary',
  success: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  warning: 'border-amber/35 bg-amber/10 text-amber',
  danger: 'border-critical/35 bg-critical/10 text-critical',
  neutral: 'border-border bg-surface-2 text-muted-foreground',
};

export const FLEET_AUDIT_ACTION_LABELS: Readonly<
  Record<string, FleetAuditActionMeta>
> = {
  // Agent Lifecycle / Enrollment
  'agent_management.fleet_invitation.created': {
    label: 'Enrollment invited',
    tone: 'info',
  },
  'agent_management.fleet_invitation.cancelled': {
    label: 'Invitation cancelled',
    tone: 'neutral',
  },
  'agent_management.fleet_enrollment.synchronized': {
    label: 'Agent enrolled',
    tone: 'success',
  },
  'agent_management.fleet_binding.revoked': {
    label: 'Agent revoked',
    tone: 'danger',
  },
  'fleet.enrollment.completed': {
    label: 'Agent enrolled',
    tone: 'success',
  },
  'fleet.agent.revoked': {
    label: 'Agent revoked',
    tone: 'danger',
  },
  'fleet.agent.hardware_updated': {
    label: 'Hardware synced',
    tone: 'neutral',
  },

  // Configurations & Revisions
  'fleet.configuration.created': {
    label: 'Config created',
    tone: 'info',
  },
  'fleet.configuration.updated': {
    label: 'Config updated',
    tone: 'info',
  },
  'fleet.revision.created': {
    label: 'Revision created',
    tone: 'info',
  },
  'fleet.revision.composed': {
    label: 'Revision composed',
    tone: 'info',
  },

  // Assignments
  'fleet.assignment.updated': {
    label: 'Config assigned',
    tone: 'info',
  },
  'fleet.assignment.rolled_back': {
    label: 'Config rolled back',
    tone: 'warning',
  },
  'fleet.assignment.manual_released': {
    label: 'Manual lock released',
    tone: 'neutral',
  },
  'fleet.assignment.manual_lock_released': {
    label: 'Manual lock released',
    tone: 'neutral',
  },

  // Deployments / Rollouts
  'fleet.deployment.created': {
    label: 'Rollout started',
    tone: 'info',
  },
  'fleet.deployment.scheduled_started': {
    label: 'Scheduled rollout started',
    tone: 'info',
  },
  'fleet.deployment.wave_advanced': {
    label: 'Rollout wave advanced',
    tone: 'info',
  },
  'fleet.deployment.paused': {
    label: 'Rollout paused',
    tone: 'warning',
  },
  'fleet.deployment.resumed': {
    label: 'Rollout resumed',
    tone: 'info',
  },
  'fleet.deployment.cancelled': {
    label: 'Rollout cancelled',
    tone: 'neutral',
  },
  'fleet.deployment.auto_rolled_back': {
    label: 'Auto-rolled back',
    tone: 'danger',
  },
  'fleet.deployment.target_rolled_back': {
    label: 'Target rolled back',
    tone: 'warning',
  },

  // Policies
  'fleet.policy.created': {
    label: 'Policy created',
    tone: 'info',
  },
  'fleet.policy.updated': {
    label: 'Policy updated',
    tone: 'info',
  },
  'fleet.policy.deleted': {
    label: 'Policy deleted',
    tone: 'danger',
  },

  // Operations, Diagnostics & Security
  'fleet.collector.restart_requested': {
    label: 'Restart requested',
    tone: 'warning',
  },
  'fleet.collector.restarted': {
    label: 'Collector restarted',
    tone: 'warning',
  },
  'fleet.binary_upgrade.requested': {
    label: 'Upgrade requested',
    tone: 'info',
  },
  'fleet.binary_upgrade.completed': {
    label: 'Upgrade completed',
    tone: 'success',
  },
  'fleet.binary_upgrade.failed': {
    label: 'Upgrade failed',
    tone: 'danger',
  },
  'fleet.drift.healed': {
    label: 'Drift auto-healed',
    tone: 'success',
  },
  'fleet.otlp.credential_rotated': {
    label: 'Credentials rotated',
    tone: 'warning',
  },
  'fleet.snapshot.captured': {
    label: 'Telemetry snapshot',
    tone: 'neutral',
  },
  'fleet.preview.executed': {
    label: 'Processor preview',
    tone: 'neutral',
  },
};

const AUDIT_ACTION_PREFIX_PATTERN = /^(?:agent_management|fleet)\./i;
const AUDIT_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function humanizeAuditAction(action: string): string {
  const trimmed = action.trim();
  if (!trimmed) {
    return 'Activity event';
  }

  const stripped = trimmed.replace(AUDIT_ACTION_PREFIX_PATTERN, '');
  const normalized = stripped
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!normalized) {
    return 'Activity event';
  }

  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function getFleetAuditActionMeta(
  action?: string | null
): FleetAuditActionMeta {
  const key = action?.trim() ?? '';
  if (
    key &&
    Object.prototype.hasOwnProperty.call(FLEET_AUDIT_ACTION_LABELS, key)
  ) {
    return FLEET_AUDIT_ACTION_LABELS[key];
  }
  return {
    label: humanizeAuditAction(key),
    tone: 'neutral',
  };
}

export function formatFleetAuditActor(
  actor: NormalizedAuditActor,
  resolvedUsername?: string | null
): string {
  const id = actor.id.trim();

  if (actor.kind === 'user') {
    const username = resolvedUsername?.trim();
    if (username) {
      return username;
    }
    if (id && !AUDIT_UUID_PATTERN.test(id)) {
      return id;
    }
    return 'User';
  }

  if (actor.kind === 'service') {
    return id ? `service · ${id}` : 'service';
  }

  if (!id || id.toLowerCase() === 'system' || id.toLowerCase() === 'unknown') {
    return 'system';
  }
  return `system · ${id}`;
}
