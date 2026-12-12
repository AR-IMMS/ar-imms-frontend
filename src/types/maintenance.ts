export const MAINTENANCE_STATUSES = [
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'ABORTED',
] as const;

export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

export const MAINTENANCE_OUTCOMES = [
  'RESOLVED',
  'PARTIAL',
  'UNRESOLVED',
  'NO_ACTION_NEEDED',
] as const;

export type MaintenanceOutcome = (typeof MAINTENANCE_OUTCOMES)[number];

export const MAINTENANCE_STEP_STATUSES = [
  'PENDING',
  'DONE',
  'SKIPPED',
  'FAILED',
] as const;

export type MaintenanceStepStatus = (typeof MAINTENANCE_STEP_STATUSES)[number];

export const MAINTENANCE_STEP_RESULT_STATUSES = [
  'DONE',
  'SKIPPED',
  'FAILED',
] as const;

export type MaintenanceStepResultStatus =
  (typeof MAINTENANCE_STEP_RESULT_STATUSES)[number];

export interface MaintenanceChecklistStep {
  step_id: string;
  title: string;
  runbook_ref?: string | null;
  status: MaintenanceStepStatus;
  note?: string | null;
  evidence_refs?: string[];
}

export interface MaintenanceActivity {
  activity_id: string;
  ticket_id: number;
  incident_id?: string | null;
  title: string;
  status: MaintenanceStatus;
  outcome?: MaintenanceOutcome | null;
  runbook_ref?: string | null;
  asset_ids: string[];
  checklist: MaintenanceChecklistStep[];
  created_at: string;
  updated_at: string;
}

export interface ListMaintenanceActivitiesParams {
  cursor?: string | null;
  page_size?: number | null;
  ticket_id?: number | null;
  incident_id?: string | null;
  status?: MaintenanceStatus | null;
}

export interface CreateMaintenanceChecklistItemInput {
  step_id: string;
  title: string;
  runbook_ref?: string | null;
}

export interface CreateMaintenanceActivityRequest {
  ticket_id: number;
  incident_id?: string | null;
  title: string;
  runbook_ref?: string | null;
  asset_ids: string[];
  checklist: CreateMaintenanceChecklistItemInput[];
}

export interface RecordMaintenanceStepRequest {
  status: MaintenanceStepResultStatus;
  note?: string;
  evidence_refs?: string[];
}

export interface CompleteMaintenanceActivityRequest {
  outcome: MaintenanceOutcome;
  summary: string;
  evidence_refs?: string[];
}

export interface AbortMaintenanceActivityRequest {
  reason: string;
}

export interface CancelMaintenanceActivityRequest {
  reason: string;
}
