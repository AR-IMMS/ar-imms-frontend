import type {
  AlertStatus,
  ChecklistRisk,
  IncidentFeedbackLabel,
  IncidentSeverity,
  IncidentStatus,
  IncidentStreamConnectionState,
  LinkStatus,
  SignalClass,
} from '@/types/incident';

export const INCIDENT_ROUTES = {
  queue: '/incidents',
  detail: (incidentId: string) =>
    `/incidents/${encodeURIComponent(incidentId)}`,
  alerts: '/incidents/alerts',
  graph: '/incidents/graph',
  maintenance: '/maintenance',
  maintenanceActivity: (activityId: string) =>
    `/maintenance?activityId=${encodeURIComponent(activityId)}`,
  ticketDetail: (ticketId: number) => `/tickets/${ticketId}`,
} as const;

export const INCIDENT_PAGE_SIZE = 20;
export const INCIDENT_FALLBACK_POLL_MS = 15_000;
export const INCIDENT_SEARCH_DEBOUNCE_MS = 250;
export const INCIDENT_DRAFT_STORAGE_KEY = 'arimms.incident.ticket-draft.v1';

export type IncidentQueueBucket =
  'all' | 'candidates' | 'active' | 'verifying' | 'closed';

export const INCIDENT_QUEUE_BUCKET_OPTIONS: ReadonlyArray<{
  key: IncidentQueueBucket;
  label: string;
  statuses: readonly IncidentStatus[] | null;
}> = [
  { key: 'all', label: 'All Incidents', statuses: null },
  { key: 'candidates', label: 'Candidates', statuses: ['CANDIDATE'] },
  {
    key: 'active',
    label: 'In Progress',
    statuses: ['OPEN', 'INVESTIGATING', 'REMEDIATING'],
  },
  { key: 'verifying', label: 'Verifying', statuses: ['VERIFYING'] },
  {
    key: 'closed',
    label: 'Resolved & Closed',
    statuses: ['RESOLVED', 'CLOSED', 'DISMISSED'],
  },
];

export const INCIDENT_LIFECYCLE_STEPS: readonly IncidentStatus[] = [
  'CANDIDATE',
  'OPEN',
  'INVESTIGATING',
  'REMEDIATING',
  'VERIFYING',
  'RESOLVED',
  'CLOSED',
];

export const INCIDENT_STATUS_META: Record<
  IncidentStatus,
  { label: string; badgeClass: string; description: string }
> = {
  CANDIDATE: {
    label: 'Candidate',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
    description: 'Awaiting operator confirmation or dismissal (F3-BR-05).',
  },
  DISMISSED: {
    label: 'Dismissed',
    badgeClass: 'border-border bg-surface-2 text-muted-foreground',
    description: 'Dismissed by operator; retained for audit history.',
  },
  OPEN: {
    label: 'Open',
    badgeClass: 'border-primary/40 bg-primary/12 text-primary',
    description: 'Confirmed incident queued for read-only AI SRE dispatch.',
  },
  INVESTIGATING: {
    label: 'Investigating',
    badgeClass: 'border-primary/40 bg-primary/12 text-primary',
    description: 'Read-only AI SRE investigation & operator triage active.',
  },
  REMEDIATING: {
    label: 'Remediating',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
    description: 'Linked Ticket & Maintenance Activity in progress.',
  },
  VERIFYING: {
    label: 'Verifying',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
    description: 'Alerts cleared & telemetry fresh; awaiting human resolve.',
  },
  RESOLVED: {
    label: 'Resolved',
    badgeClass: 'border-neon-green/40 bg-neon-green/12 text-neon-green',
    description: 'Resolved by operator; ready for closure & learn write-back.',
  },
  CLOSED: {
    label: 'Closed',
    badgeClass: 'border-border bg-surface-2 text-muted-foreground',
    description: 'Closed and archived for historical evaluation.',
  },
};

export const INCIDENT_SEVERITY_META: Record<
  IncidentSeverity,
  { label: string; badgeClass: string; rank: number }
> = {
  CRITICAL: {
    label: 'Critical',
    badgeClass: 'border-critical/45 bg-critical/12 text-critical',
    rank: 4,
  },
  HIGH: {
    label: 'High',
    badgeClass: 'border-amber/45 bg-amber/12 text-amber',
    rank: 3,
  },
  MEDIUM: {
    label: 'Medium',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
    rank: 2,
  },
  LOW: {
    label: 'Low',
    badgeClass: 'border-border bg-surface-2 text-muted-foreground',
    rank: 1,
  },
};

export const SIGNAL_CLASS_META: Record<
  SignalClass,
  { label: string; badgeClass: string; caveat?: string }
> = {
  metric: {
    label: 'Metric',
    badgeClass: 'border-primary/35 bg-primary/10 text-primary',
  },
  log: {
    label: 'Log',
    badgeClass: 'border-border bg-surface-2 text-foreground',
  },
  trace: {
    label: 'Trace',
    badgeClass: 'border-border bg-surface-2 text-foreground',
  },
  availability: {
    label: 'Availability',
    badgeClass: 'border-amber/35 bg-amber/10 text-amber',
    caveat: 'Availability signal — cannot serve as sole root cause.',
  },
  anomaly: {
    label: 'Anomaly',
    badgeClass: 'border-critical/35 bg-critical/10 text-critical',
  },
};

export const LINK_STATUS_META: Record<
  LinkStatus,
  { label: string; badgeClass: string }
> = {
  LINKED: {
    label: 'Linked',
    badgeClass: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  },
  UNRESOLVED: {
    label: 'Unresolved',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
};

export const ALERT_STATUS_META: Record<
  AlertStatus,
  { label: string; badgeClass: string }
> = {
  firing: {
    label: 'Firing',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  },
};

export const CHECKLIST_RISK_META: Record<
  ChecklistRisk,
  { label: string; badgeClass: string }
> = {
  LOW: {
    label: 'Low Risk',
    badgeClass: 'border-neon-green/35 bg-neon-green/10 text-neon-green',
  },
  MEDIUM: {
    label: 'Medium Risk',
    badgeClass: 'border-amber/40 bg-amber/12 text-amber',
  },
  HIGH: {
    label: 'High Risk',
    badgeClass: 'border-critical/40 bg-critical/12 text-critical',
  },
};

export const SSE_STATE_META: Record<
  IncidentStreamConnectionState,
  { label: string; dotClass: string; pillClass: string }
> = {
  live: {
    label: 'Live SSE',
    dotClass: 'bg-neon-green',
    pillClass: 'border-neon-green/35 bg-surface-2 text-neon-green',
  },
  connecting: {
    label: 'Connecting SSE',
    dotClass: 'bg-primary',
    pillClass: 'border-primary/35 bg-surface-2 text-primary',
  },
  reconnecting: {
    label: 'Reconnecting SSE',
    dotClass: 'bg-amber',
    pillClass: 'border-amber/40 bg-surface-2 text-amber',
  },
  fallback: {
    label: 'Polling Fallback',
    dotClass: 'bg-amber',
    pillClass: 'border-amber/40 bg-surface-2 text-amber',
  },
  closed: {
    label: 'Stream Off',
    dotClass: 'bg-muted-foreground',
    pillClass: 'border-border bg-surface-2 text-muted-foreground',
  },
};

export const INCIDENT_FEEDBACK_LABEL_META: Record<
  IncidentFeedbackLabel,
  { label: string; description: string }
> = {
  accurate: {
    label: 'Accurate',
    description: 'RCA hypotheses and checklist matched the real incident.',
  },
  false_positive: {
    label: 'False Positive',
    description: 'Alert correlation did not represent a real fault.',
  },
  wrong_rca: {
    label: 'Wrong RCA',
    description: 'Root-cause asset or explanation was incorrect.',
  },
  unhelpful_checklist: {
    label: 'Unhelpful Checklist',
    description: 'Draft remediation steps missed or misdirected triage.',
  },
};

export interface AllowedIncidentActions {
  canConfirm: boolean;
  canDismiss: boolean;
  canOverrideSeverity: boolean;
  canPrepareTicketDraft: boolean;
  canResolve: boolean;
  canClose: boolean;
  canRetryInvestigation: boolean;
  canSubmitFeedback: boolean;
}

export function getAllowedIncidentActions(
  status: IncidentStatus,
  canManage: boolean
): AllowedIncidentActions {
  if (!canManage) {
    return {
      canConfirm: false,
      canDismiss: false,
      canOverrideSeverity: false,
      canPrepareTicketDraft: false,
      canResolve: false,
      canClose: false,
      canRetryInvestigation: false,
      canSubmitFeedback: false,
    };
  }

  return {
    canConfirm: status === 'CANDIDATE',
    canDismiss: status === 'CANDIDATE',
    canOverrideSeverity: status !== 'DISMISSED' && status !== 'CLOSED',
    canPrepareTicketDraft:
      status === 'OPEN' ||
      status === 'INVESTIGATING' ||
      status === 'REMEDIATING',
    canResolve:
      status === 'OPEN' ||
      status === 'INVESTIGATING' ||
      status === 'REMEDIATING' ||
      status === 'VERIFYING',
    canClose: status === 'RESOLVED',
    canRetryInvestigation: status === 'OPEN' || status === 'INVESTIGATING',
    canSubmitFeedback: status !== 'CANDIDATE' && status !== 'DISMISSED',
  };
}
