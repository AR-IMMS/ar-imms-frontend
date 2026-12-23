import type {
  MaintenanceOutcome,
  MaintenanceStatus,
  MaintenanceStepStatus,
} from '@/types/maintenance';
import type {
  EdgeEvidence,
  GraphEdgeKind,
  GraphNodeKind,
} from '@/types/asset-graph';
import type {
  InvestigationReportStatus,
  InvestigationRunStatus,
} from '@/types/incident';

export const INVESTIGATION_REPORT_STATUS_META: Record<
  InvestigationReportStatus,
  { label: string; badgeClass: string }
> = {
  ok: {
    label: 'OK',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
  },
  degraded: {
    label: 'Degraded',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  abstain: {
    label: 'Abstain',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
};

export const INVESTIGATION_RUN_STATUS_META: Record<
  InvestigationRunStatus,
  { label: string; badgeClass: string }
> = {
  REQUESTED: {
    label: 'Requested',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
  },
  RUNNING: {
    label: 'Running',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
  },
  FAILED: {
    label: 'Failed',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
  TIMED_OUT: {
    label: 'Timed Out',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
};

export const MAINTENANCE_STATUS_META: Record<
  MaintenanceStatus,
  { label: string; badgeClass: string }
> = {
  PLANNED: {
    label: 'Planned',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'border-border bg-surface-2 text-muted-foreground',
  },
  ABORTED: {
    label: 'Aborted',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
};

export const MAINTENANCE_OUTCOME_META: Record<
  MaintenanceOutcome,
  { label: string; badgeClass: string }
> = {
  RESOLVED_CONFIRMED: {
    label: 'Resolved (Confirmed)',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
  },
  PARTIAL: {
    label: 'Partial',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  UNRESOLVED: {
    label: 'Unresolved',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
  INSPECTION_ONLY: {
    label: 'Inspection Only',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
  },
  NO_ACTION: {
    label: 'No Action',
    badgeClass: 'border-border bg-surface-2 text-foreground',
  },
};

export const MAINTENANCE_STEP_STATUS_META: Record<
  MaintenanceStepStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'Pending',
    badgeClass: 'border-border bg-surface-2 text-muted-foreground',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
  },
  SKIPPED: {
    label: 'Skipped',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  FAILED: {
    label: 'Failed',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
};

export const GRAPH_NODE_KIND_META: Record<
  GraphNodeKind,
  { label: string; strokeVar: string; badgeClass: string }
> = {
  SITE: {
    label: 'Site',
    strokeVar: 'var(--entity-site)',
    badgeClass: 'border-border bg-surface-2 text-entity-site',
  },
  ROOM: {
    label: 'Room',
    strokeVar: 'var(--entity-room)',
    badgeClass: 'border-primary/35 bg-primary/10 text-entity-room',
  },
  RACK: {
    label: 'Rack',
    strokeVar: 'var(--entity-rack)',
    badgeClass: 'border-border bg-surface-2 text-entity-rack',
  },
  NODE: {
    label: 'Node',
    strokeVar: 'var(--entity-node)',
    badgeClass: 'border-primary/35 bg-primary/10 text-entity-node',
  },
  PDU: {
    label: 'PDU',
    strokeVar: 'var(--amber)',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  COOLING: {
    label: 'Cooling',
    strokeVar: 'var(--cyan)',
    badgeClass: 'border-primary/35 bg-primary/10 text-primary',
  },
  WORKLOAD: {
    label: 'Workload',
    strokeVar: 'var(--neon-green)',
    badgeClass: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  },
};

export const GRAPH_EDGE_KIND_LABEL: Record<GraphEdgeKind, string> = {
  contains: 'Contains',
  runs_on: 'Runs on',
  depends_on: 'Depends on',
  powered_by: 'Powered by',
  cooled_by: 'Cooled by',
};

export const GRAPH_EDGE_EVIDENCE_LABEL: Record<EdgeEvidence, string> = {
  declared: 'Declared',
  observed: 'Observed',
};
