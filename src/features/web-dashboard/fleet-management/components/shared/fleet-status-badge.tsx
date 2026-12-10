'use client';

import type {
  FleetAgentConnectivity,
  FleetAgentOs,
  FleetAgentTrustStatus,
  FleetOperationStatus,
} from '@/types/fleet-inventory';
import type { FleetAssignmentState } from '@/types/fleet-rollout';
import {
  FLEET_ASSIGNMENT_STATE_LABEL,
  FLEET_CONNECTIVITY_LABEL,
  FLEET_OPERATION_STATUS_LABEL,
  FLEET_OS_LABEL,
  FLEET_TRUST_STATUS_LABEL,
} from '../../lib/fleet-constants';
import {
  FLEET_ASSIGNMENT_STATE_STYLES,
  FLEET_CONNECTIVITY_STYLES,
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
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${styles.dot}`}
      />
      <span>{FLEET_CONNECTIVITY_LABEL[connectivity]}</span>
    </span>
  );
}

export function FleetOsBadge({ os }: { os?: FleetAgentOs }) {
  if (!os) {
    return (
      <span className="inline-flex items-center rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted-foreground">
        Unknown OS
      </span>
    );
  }

  return (
    <span className={`${BASE_BADGE_CLASS} ${FLEET_OS_STYLES[os]}`}>
      {FLEET_OS_LABEL[os]}
    </span>
  );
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
