'use client';

import { CheckCircle2, Layers, Server, ShieldAlert } from 'lucide-react';
import { Tooltip } from '@/components/common/tooltip';
import {
  resolveAssetDisplayName,
  type AssetNameMap,
} from '../../lib/incident-asset-display';
import type {
  AlertStatus,
  ChecklistRisk,
  IncidentSeverity,
  IncidentStatus,
  IncidentStreamConnectionState,
  InvestigationReportStatus,
  InvestigationRunStatus,
  LinkStatus,
  SignalClass,
} from '@/types/incident';
import type {
  MaintenanceOutcome,
  MaintenanceStatus,
  MaintenanceStepStatus,
} from '@/types/maintenance';
import type { GraphNodeKind } from '@/types/asset-graph';
import {
  ALERT_STATUS_META,
  CHECKLIST_RISK_META,
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  LINK_STATUS_META,
  SIGNAL_CLASS_META,
  SSE_STATE_META,
} from '../../lib/incident-constants';
import {
  GRAPH_NODE_KIND_META,
  INVESTIGATION_REPORT_STATUS_META,
  INVESTIGATION_RUN_STATUS_META,
  MAINTENANCE_OUTCOME_META,
  MAINTENANCE_STATUS_META,
  MAINTENANCE_STEP_STATUS_META,
} from '../../lib/incident-domain-constants';

const BASE_CHIP =
  'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap';

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  const meta = INCIDENT_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function IncidentSeverityBadge({
  severity,
  derivedSeverity,
}: {
  severity: IncidentSeverity;
  derivedSeverity?: IncidentSeverity;
}) {
  const meta = INCIDENT_SEVERITY_META[severity];
  const isOverridden = Boolean(derivedSeverity && derivedSeverity !== severity);

  const badge = (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>
      <span>{meta.label}</span>
      {isOverridden ? (
        <span className="border-l border-current/30 pl-1.5 text-xs opacity-85">
          OVR
        </span>
      ) : null}
    </span>
  );

  if (!isOverridden || !derivedSeverity) {
    return badge;
  }

  return (
    <Tooltip
      enabled
      content={`Overridden by operator. Derived alert severity: ${INCIDENT_SEVERITY_META[derivedSeverity].label}.`}
    >
      {badge}
    </Tooltip>
  );
}

export function RecoveryObservedBadge({ observed }: { observed: boolean }) {
  if (!observed) {
    return null;
  }
  return (
    <span
      className={`${BASE_CHIP} border-neon-green/40 bg-neon-green/12 text-neon-green`}
    >
      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
      <span>Recovery Observed</span>
    </span>
  );
}

export function SignalClassBadge({
  signalClass,
}: {
  signalClass: SignalClass;
}) {
  const meta = SIGNAL_CLASS_META[signalClass];
  const chip = (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
  if (!meta.caveat) {
    return chip;
  }
  return (
    <Tooltip enabled content={meta.caveat}>
      {chip}
    </Tooltip>
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const meta = ALERT_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function LinkStatusBadge({ linkStatus }: { linkStatus: LinkStatus }) {
  const meta = LINK_STATUS_META[linkStatus];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>
      {linkStatus === 'UNRESOLVED' ? (
        <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{meta.label}</span>
    </span>
  );
}

export function ChecklistRiskBadge({ risk }: { risk: ChecklistRisk }) {
  const meta = CHECKLIST_RISK_META[risk];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function MaintenanceStatusBadge({
  status,
}: {
  status: MaintenanceStatus;
}) {
  const meta = MAINTENANCE_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function MaintenanceOutcomeBadge({
  outcome,
}: {
  outcome?: MaintenanceOutcome | null;
}) {
  if (!outcome) {
    return <span className="font-mono text-xs text-muted-foreground">—</span>;
  }
  const meta = MAINTENANCE_OUTCOME_META[outcome];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function MaintenanceStepStatusBadge({
  status,
}: {
  status: MaintenanceStepStatus;
}) {
  const meta = MAINTENANCE_STEP_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function GraphNodeKindBadge({ kind }: { kind: GraphNodeKind }) {
  const meta = GRAPH_NODE_KIND_META[kind];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function InvestigationReportStatusBadge({
  status,
}: {
  status: InvestigationReportStatus;
}) {
  const meta = INVESTIGATION_REPORT_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function InvestigationRunStatusBadge({
  status,
}: {
  status: InvestigationRunStatus;
}) {
  const meta = INVESTIGATION_RUN_STATUS_META[status];
  return (
    <span className={`${BASE_CHIP} ${meta.badgeClass}`}>{meta.label}</span>
  );
}

export function SseStatusPill({
  state,
}: {
  state: IncidentStreamConnectionState;
}) {
  const meta = SSE_STATE_META[state];
  return (
    <span className={`${BASE_CHIP} ${meta.pillClass}`}>
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${meta.dotClass}`}
      />
      <span>{meta.label}</span>
    </span>
  );
}

export function IncidentAssetPill({
  assetRef,
  assetNameMap = {},
  fallbackHost,
  extraCount = 0,
  emptyLabel = 'Unassigned',
  className = '',
}: {
  assetRef: string | null | undefined;
  assetNameMap?: AssetNameMap;
  fallbackHost?: string | null;
  extraCount?: number;
  emptyLabel?: string;
  className?: string;
}) {
  const resolved = resolveAssetDisplayName(assetRef, assetNameMap);
  const host = fallbackHost?.trim() || null;

  let pill: React.ReactNode;
  if (resolved.rawRef) {
    const tooltipText = resolved.isResolved
      ? `${resolved.label} (${resolved.rawRef})`
      : `Unresolved asset ref: ${resolved.rawRef}`;
    pill = (
      <span
        title={tooltipText}
        className={`inline-flex max-w-[280px] min-w-0 items-center gap-1 rounded border border-entity-node/35 bg-entity-node/10 px-1.5 py-0.5 font-mono text-xs font-medium leading-4 text-entity-node ${className}`}
      >
        <Server className="size-3 shrink-0" aria-hidden="true" />
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
          {resolved.label}
        </span>
      </span>
    );
  } else if (host) {
    pill = (
      <span
        title={`Unlinked alert target: ${host} (not mapped to an inventory asset)`}
        className={`inline-flex max-w-[280px] min-w-0 items-center gap-1 rounded border border-dashed border-amber/40 bg-amber/8 px-1.5 py-0.5 font-mono text-xs font-medium leading-4 text-amber ${className}`}
      >
        <Server className="size-3 shrink-0" aria-hidden="true" />
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
          {host}
        </span>
      </span>
    );
  } else {
    pill = (
      <span className={`font-mono text-xs text-muted-foreground ${className}`}>
        {emptyLabel}
      </span>
    );
  }

  if (extraCount <= 0) {
    return pill;
  }

  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1">
      {pill}
      <span className="inline-flex shrink-0 items-center rounded border border-entity-node/30 bg-entity-node/10 px-1.5 py-0.5 font-mono text-xs font-medium leading-4 tabular-nums text-entity-node">
        +{extraCount}
      </span>
    </span>
  );
}

export function IncidentRackPill({
  rackId,
}: {
  rackId: string | null | undefined;
}) {
  const value = rackId?.trim();
  if (!value) {
    return null;
  }
  return (
    <span
      title={`Rack ${value}`}
      className="inline-flex max-w-[160px] min-w-0 items-center gap-1 rounded border border-entity-rack/35 bg-entity-rack/10 px-1.5 py-0.5 font-mono text-xs font-medium leading-4 text-entity-rack"
    >
      <Layers className="size-3 shrink-0" aria-hidden="true" />
      <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
        {value}
      </span>
    </span>
  );
}
