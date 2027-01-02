'use client';

import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentTrustStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type {
  FleetComponentKind,
  FleetRevisionSource,
} from '@/types/fleet-config';
import type {
  FleetAssignmentState,
  FleetDeploymentStatus,
  FleetDeploymentTargetAssignmentState,
  FleetDeploymentTargetState,
} from '@/types/fleet-rollout';
import {
  FLEET_COMPONENT_KIND_STYLES,
  FLEET_REVISION_SOURCE_LABEL,
  FLEET_REVISION_SOURCE_STYLES,
} from '../../lib/fleet-composer-constants';
import {
  FLEET_ASSIGNMENT_STATE_LABEL,
  FLEET_COMPONENT_KIND_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_DEPLOYMENT_STATUS_LABEL,
  FLEET_DEPLOYMENT_TARGET_STATE_LABEL,
  FLEET_OPERATION_STATUS_LABEL,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_LABEL,
} from '../../lib/fleet-constants';
import {
  FLEET_ASSIGNMENT_STATE_STYLES,
  FLEET_CONNECTIVITY_STYLES,
  FLEET_DEPLOYMENT_STATUS_DOT_STYLES,
  FLEET_DEPLOYMENT_STATUS_STYLES,
  FLEET_DEPLOYMENT_TARGET_ASSIGNMENT_STATE_STYLES,
  FLEET_DEPLOYMENT_TARGET_STATE_STYLES,
  FLEET_OPERATION_STATUS_STYLES,
  FLEET_OS_STYLES,
  FLEET_TRUST_STATUS_STYLES,
} from '../../lib/fleet-ui-constants';

const BASE_BADGE_CLASS =
  'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap';

export function FleetTrustStatusBadge({
  trustStatus,
}: {
  trustStatus?: FleetAgentTrustStatus;
}) {
  if (!trustStatus) {
    return (
      <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
        Unknown
      </span>
    );
  }

  return (
    <span
      className={`${BASE_BADGE_CLASS} ${FLEET_TRUST_STATUS_STYLES[trustStatus]}`}
    >
      {FLEET_TRUST_STATUS_LABEL[trustStatus]}
    </span>
  );
}

export function FleetConnectivityBadge({
  connectivity = 'UNKNOWN',
}: {
  connectivity?: FleetAgentConnectivity;
}) {
  const styles = FLEET_CONNECTIVITY_STYLES[connectivity];

  return (
    <span className={`${BASE_BADGE_CLASS} ${styles.badge}`}>
      {/* <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${styles.dot}`}
      /> */}
      <span>{FLEET_CONNECTIVITY_LABEL[connectivity]}</span>
    </span>
  );
}

export function FleetOsBadge({ os }: { os?: FleetAgentOs | string }) {
  if (!os) {
    return (
      <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
        Unknown OS
      </span>
    );
  }

  const normalized = os.toLowerCase();
  const knownStyle =
    normalized === 'linux' || normalized === 'windows'
      ? FLEET_OS_STYLES[normalized]
      : 'border-border bg-surface-2 text-foreground';
  const label =
    normalized === 'linux' || normalized === 'windows'
      ? FLEET_OS_LABEL[normalized]
      : os;

  return <span className={`${BASE_BADGE_CLASS} ${knownStyle}`}>{label}</span>;
}

export function FleetAssignmentStateBadge({
  state,
}: {
  state: FleetAssignmentState;
}) {
  return (
    <span
      className={`${BASE_BADGE_CLASS} ${FLEET_ASSIGNMENT_STATE_STYLES[state]}`}
    >
      {FLEET_ASSIGNMENT_STATE_LABEL[state]}
    </span>
  );
}

export function FleetRevisionSourceBadge({
  source,
}: {
  source?: FleetRevisionSource;
}) {
  if (!source) {
    return (
      <span className="inline-flex items-center rounded-md border border-border bg-surface-2 px-2.5 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-muted-foreground">
        Unknown
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono text-xs font-medium whitespace-nowrap ${FLEET_REVISION_SOURCE_STYLES[source]}`}
    >
      {FLEET_REVISION_SOURCE_LABEL[source]}
    </span>
  );
}

export function FleetComponentKindBadge({
  kind,
}: {
  kind: FleetComponentKind;
}) {
  return (
    <span
      className={`${BASE_BADGE_CLASS} ${FLEET_COMPONENT_KIND_STYLES[kind]}`}
    >
      {FLEET_COMPONENT_KIND_LABEL[kind]}
    </span>
  );
}

export function FleetOperationStatusBadge({
  status,
}: {
  status: FleetOperationStatus;
}) {
  return (
    <span
      className={`${BASE_BADGE_CLASS} ${FLEET_OPERATION_STATUS_STYLES[status]}`}
    >
      {FLEET_OPERATION_STATUS_LABEL[status]}
    </span>
  );
}

export function FleetDeploymentStatusBadge({
  status,
}: {
  status?: FleetDeploymentStatus | (string & {});
}) {
  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground">
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-muted-foreground"
        />
        <span>Unknown</span>
      </span>
    );
  }

  const isKnown = status in FLEET_DEPLOYMENT_STATUS_STYLES;
  const styleClass = isKnown
    ? FLEET_DEPLOYMENT_STATUS_STYLES[status as FleetDeploymentStatus]
    : 'border-border bg-surface-2 text-muted-foreground';
  const dotClass = isKnown
    ? FLEET_DEPLOYMENT_STATUS_DOT_STYLES[status as FleetDeploymentStatus]
    : 'bg-muted-foreground';
  const label = isKnown
    ? FLEET_DEPLOYMENT_STATUS_LABEL[status as FleetDeploymentStatus]
    : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styleClass}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${dotClass} ${
          status === 'IN_PROGRESS' ? 'animate-pulse' : ''
        }`}
      />
      <span>{label}</span>
    </span>
  );
}

export function FleetDeploymentTargetStateBadge({
  state,
}: {
  state?: FleetDeploymentTargetState | (string & {});
}) {
  if (!state) {
    return (
      <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono uppercase text-xs text-muted-foreground">
        Unknown
      </span>
    );
  }

  const isKnown = state in FLEET_DEPLOYMENT_TARGET_STATE_STYLES;
  const styleClass = isKnown
    ? FLEET_DEPLOYMENT_TARGET_STATE_STYLES[state as FleetDeploymentTargetState]
    : 'border-border bg-surface-2 text-muted-foreground';
  const label = isKnown
    ? FLEET_DEPLOYMENT_TARGET_STATE_LABEL[state as FleetDeploymentTargetState]
    : state;

  return <span className={`${BASE_BADGE_CLASS} ${styleClass}`}>{label}</span>;
}

export function FleetDeploymentTargetAssignmentStateBadge({
  assignmentState,
}: {
  assignmentState?: FleetDeploymentTargetAssignmentState | (string & {}) | null;
}) {
  if (!assignmentState) {
    return null;
  }

  const isKnown =
    assignmentState in FLEET_DEPLOYMENT_TARGET_ASSIGNMENT_STATE_STYLES;
  const styleClass = isKnown
    ? FLEET_DEPLOYMENT_TARGET_ASSIGNMENT_STATE_STYLES[
        assignmentState as FleetDeploymentTargetAssignmentState
      ]
    : 'border-border bg-surface-2 text-muted-foreground';

  return (
    <span className={`${BASE_BADGE_CLASS} ${styleClass}`}>
      {assignmentState}
    </span>
  );
}
